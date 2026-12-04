import { getSample, hasSample, type PlannerMode as Mode } from './samples';
import { coordinateDraftSave, type DraftVersion } from './draft-versions';

type Edition = 'personal' | 'sample';
type Card = { title: string; body: string; notes: string; minutes: number; image: string; caption: string };
type Draft = { title: string; name: string; date: string; materials: string; cards: Card[] };
const backupFormat = 'bai-giang-hay:soan-bai';
type DraftBackup = { format: typeof backupFormat; version: 1; lesson: string; mode: Mode; edition: Edition; draft: Draft };

const maxSlides = 12;
const teacherStages = ['Khởi động', 'Hình thành kiến thức', 'Luyện tập', 'Vận dụng'];
const studentStages = ['Câu hỏi mở đầu', 'Cách tìm câu trả lời', 'Kết quả và giải thích', 'Câu hỏi vận dụng'];
const stagesInMinutes = [5, 20, 12, 8];

function calendarDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value) return date;
}

function validDraft(value: unknown): value is Draft {
  if (!value || typeof value !== 'object') return false;
  const draft = value as Draft;
  return [draft.title, draft.name, draft.date, draft.materials].every((field) => typeof field === 'string')
    && Array.isArray(draft.cards) && draft.cards.length >= 1 && draft.cards.length <= maxSlides
    && draft.cards.every((card) => card && [card.title, card.body, card.notes, card.image, card.caption].every((field) => typeof field === 'string')
      && Number.isFinite(card.minutes) && (!card.image || /^data:image\/(?:webp|png);base64,/.test(card.image)));
}

function validBackup(value: unknown): value is DraftBackup {
  if (!value || typeof value !== 'object') return false;
  const backup = value as Partial<DraftBackup>;
  return backup.format === backupFormat && backup.version === 1 && typeof backup.lesson === 'string'
    && (backup.mode === 'student' || backup.mode === 'teacher')
    && (backup.edition === 'personal' || backup.edition === 'sample') && validDraft(backup.draft);
}

function imageFromFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Không đọc được tệp ảnh.'));
    };
    image.onload = () => {
      try {
        const scale = Math.min(1, 1040 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Trình duyệt này không xử lí được ảnh.');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const source = canvas.toDataURL('image/webp', 0.75);
        if (source.length > 425_000) throw new Error('Ảnh còn quá lớn. Hãy dùng ảnh nhỏ hơn.');
        resolve(source);
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    image.src = url;
  });
}

for (const planner of document.querySelectorAll<HTMLElement>('[data-planner]')) {
  const find = <T extends Element = HTMLElement>(name: string, root: ParentNode = planner) =>
    root.querySelector<T>(`[data-${name}]`)!;

  const lesson = find<HTMLSelectElement>('lesson');
  const modes = [...planner.querySelectorAll<HTMLInputElement>('input[name="mode"]')];
  const preview = find('preview');
  const nav = find('card-nav');
  const addSlide = find<HTMLButtonElement>('add');
  const removeSlide = find<HTMLButtonElement>('remove');
  const moveEarlier = find<HTMLButtonElement>('move-earlier');
  const moveLater = find<HTMLButtonElement>('move-later');
  const imageInput = find<HTMLInputElement>('image-input');
  const fileStatus = find('file-status');
  const saveStatus = find('save-status');
  const dateStatus = find('date-status');
  const backupInput = find<HTMLInputElement>('open-draft');
  const backupStatus = find('backup-status');
  const template = find<HTMLTemplateElement>('card-template');
  const presentation = find<HTMLDialogElement>('presentation');
  const presentationSlide = find('presentation-slide');
  const previous = find<HTMLButtonElement>('previous');
  const next = find<HTMLButtonElement>('next');
  const printArea = find('print-area');
  const printButton = find<HTMLButtonElement>('print');
  const storagePrefix = 'bai-giang-hay:soan-bai:v1:';
  const dateFormat = new Intl.DateTimeFormat('vi-VN', { timeZone: 'UTC' });

  const fields = {
    name: find<HTMLInputElement>('name'),
    date: find<HTMLInputElement>('date'),
    documentTitle: find<HTMLInputElement>('document-title'),
    materials: find<HTMLTextAreaElement>('materials'),
    cardTitle: find<HTMLInputElement>('card-title'),
    cardBody: find<HTMLTextAreaElement>('card-body'),
    cardNotes: find<HTMLTextAreaElement>('card-notes'),
    minutes: find<HTMLInputElement>('minutes'),
    caption: find<HTMLInputElement>('caption'),
  };

  const unsavedDrafts = new Map<string, { draft: Draft; message: string }>();
  const savedVersions = new WeakMap<Draft, string | null>();
  const queuedDrafts = new Map<string, Draft>();
  const draftsProcessingPictures = new Map<string, Draft>();
  const pendingPictures = new WeakMap<Card, symbol>();
  let mode: Mode = 'student';
  let edition: Edition = 'personal';
  let draft: Draft;
  let active = 0;
  let liveSlide = 0;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let storageKey = '';
  let backupTask = 0;
  let backupWaitingOnPictures = false;
  const saveFailed = 'Trình duyệt không lưu được bản nháp. Hãy tải tệp trong mục Sao lưu bản nháp trước khi đóng thẻ.';

  function value(name: keyof DOMStringMap) {
    return lesson.selectedOptions[0].dataset[name] ?? '';
  }

  function startingDraft(): Draft {
    const sample = edition === 'sample' ? getSample(lesson.value, mode) : undefined;
    if (sample) return { title: value('title'), name: '', date: '', ...sample };
    const question = value('question');
    const activity = value('activity');
    const takeaway = value('takeaway');
    const teacher = mode === 'teacher';
    const bodies = teacher ? [
      question,
      activity + '\n\nChốt sau hoạt động. ' + takeaway,
      'Cho học sinh giải câu tự kiểm tra của bài. Yêu cầu nêu dữ kiện hoặc quan sát làm căn cứ cho câu trả lời.',
      'Giao một tình huống mới. Mỗi nhóm đề xuất cách áp dụng kết luận và nêu điều kiện cần giữ.',
    ] : [question, activity, takeaway, ''];
    const notes = teacher ? [
      'Mỗi nhóm nêu một dự đoán và lí do.',
      value('visual'),
      'Kiểm tra lời giải có dữ kiện, lập luận và đơn vị khi cần.',
      'Thu một ví dụ mới kèm phần giải thích của mỗi nhóm.',
    ] : ['', value('visual'), '', ''];
    return {
      title: value('title'),
      name: '',
      date: '',
      materials: '',
      cards: (mode === 'teacher' ? teacherStages : studentStages).map((title, index) => ({
        title,
        body: bodies[index],
        notes: notes[index],
        minutes: teacher ? stagesInMinutes[index] : 0,
        image: '',
        caption: '',
      })),
    };
  }

  function keepUnsaved(key: string, entry: Draft, message: string) {
    unsavedDrafts.set(key, { draft: entry, message });
    if (key === storageKey) saveStatus.textContent = message;
  }

  function persistDraft(key: string, entry: Draft, latest?: DraftVersion): DraftVersion | undefined {
    try {
      const current = localStorage.getItem(key);
      let version: Partial<DraftVersion> | undefined;
      try { version = current ? JSON.parse(current)?.savedVersion : undefined; }
      catch { /* A legacy entry may be invalid JSON. Its raw value still guards against changes. */ }
      const previousSequence = version?.sequence;
      const sequence = typeof previousSequence === 'number' && Number.isSafeInteger(previousSequence) && previousSequence >= 0
        ? previousSequence : 0;
      const stale = latest && (sequence < latest.sequence || (sequence === latest.sequence && version?.id !== latest.id));
      if (stale || current !== (savedVersions.get(entry) ?? null)) {
        keepUnsaved(key, entry, 'Bản nháp đã thay đổi ở thẻ khác. Hãy tải tệp trong mục Sao lưu bản nháp trước khi đóng thẻ.');
        return;
      }
      const savedVersion: DraftVersion = { sequence: sequence + 1, id: crypto.randomUUID?.() ?? Math.random().toString(36) };
      const next = JSON.stringify({ ...entry, savedVersion });
      localStorage.setItem(key, next);
      savedVersions.set(entry, next);
      unsavedDrafts.delete(key);
      if (key === storageKey) saveStatus.textContent = 'Đã lưu trên trình duyệt này.';
      return savedVersion;
    } catch {
      keepUnsaved(key, entry, saveFailed);
    }
  }

  function queueSave(key: string, entry: Draft) {
    const waiting = queuedDrafts.has(key);
    queuedDrafts.set(key, entry);
    if (waiting) return;
    void coordinateDraftSave(key, (latest) => {
      const pending = queuedDrafts.get(key);
      queuedDrafts.delete(key);
      if (pending) return persistDraft(key, pending, latest);
    }).catch(() => {
      const pending = queuedDrafts.get(key);
      queuedDrafts.delete(key);
      if (pending) keepUnsaved(key, pending, saveFailed);
    });
  }

  function flushSave() {
    if (saveTimer !== undefined) clearTimeout(saveTimer);
    saveTimer = undefined;
    if (draft) queueSave(storageKey, draft);
  }

  function scheduleSave() {
    if (saveTimer !== undefined) clearTimeout(saveTimer);
    saveStatus.textContent = 'Đang lưu…';
    saveTimer = setTimeout(flushSave, 260);
  }

  function renderCard(index: number): HTMLElement {
    const card = draft.cards[index];
    const node = template.content.firstElementChild!.cloneNode(true) as HTMLElement;
    const [grade, number] = lesson.value.split('-');
    const write = (key: string, text: string) => { find(key, node).textContent = text; };
    write('output-lesson', `${draft.title || value('title')} · Lớp ${grade} · Bài ${number}`);
    write('output-stage', mode === 'teacher' ? `${card.minutes} phút` : `Slide ${index + 1}/${draft.cards.length}`);
    write('output-title', card.title.trim() || (index === 0 ? draft.title : 'Slide mới'));
    write('output-body', card.body);
    write('output-name', draft.name || `SGK trang ${value('pages')}`);
    const date = calendarDate(draft.date);
    write('output-date', date ? dateFormat.format(date) : '');
    if (card.image) {
      find('output-figure', node).hidden = false;
      const image = find<HTMLImageElement>('output-image', node);
      image.src = card.image;
      image.alt = card.caption || card.title || 'Ảnh minh họa';
      write('output-caption', card.caption);
    }
    return node;
  }

  function renderPreview() {
    preview.replaceChildren(renderCard(active));
    const minutes = draft.cards.reduce((sum, card) => sum + card.minutes, 0);
    find('preview-count').textContent = mode === 'teacher'
      ? `Hoạt động ${active + 1}/${draft.cards.length} · ${minutes} phút cả tiết`
      : `Slide ${active + 1}/${draft.cards.length}`;
    const notes = draft.cards[active].notes.trim();
    find('preview-notes').textContent = notes ? `${mode === 'teacher' ? 'Sản phẩm dự kiến' : 'Ghi chú khi nói'}\n${notes}` : '';
  }

  function cardLabel(card: Card, index: number) {
    return mode === 'teacher' ? `${index + 1}. ${card.title || 'Hoạt động'}` : `Slide ${index + 1}`;
  }

  function renderNavigation() {
    const buttons = draft.cards.map((card, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = cardLabel(card, index);
      button.setAttribute('aria-pressed', String(index === active));
      button.addEventListener('click', () => {
        active = index;
        showCard();
        nav.querySelectorAll('button')[index].focus();
      });
      return button;
    });
    nav.replaceChildren(...buttons);
  }

  function showPictureControls(card: Card) {
    find('caption-field').hidden = !card.image;
    find('remove-image').hidden = !card.image;
  }

  function hasPendingPictures() {
    return draft.cards.some((card) => pendingPictures.has(card));
  }

  function updatePictureActions() {
    const pending = hasPendingPictures();
    printButton.disabled = pending;
    printButton.textContent = pending ? 'Chờ xử lí ảnh để in' : 'In hoặc lưu PDF';
    if (!backupWaitingOnPictures || pending) return;
    backupWaitingOnPictures = false;
    backupStatus.textContent = 'Có thể tải bản nháp.';
  }

  function showCard() {
    const card = draft.cards[active];
    fields.cardTitle.value = card.title;
    fields.cardBody.value = card.body;
    fields.cardNotes.value = card.notes;
    fields.minutes.value = String(card.minutes);
    fields.caption.value = card.caption;
    imageInput.value = '';
    fileStatus.textContent = pendingPictures.has(card) ? 'Đang xử lí ảnh…' : '';
    showPictureControls(card);
    updatePictureActions();
    addSlide.disabled = draft.cards.length >= maxSlides;
    removeSlide.disabled = draft.cards.length === 1;
    moveEarlier.disabled = active === 0;
    moveLater.disabled = active === draft.cards.length - 1;
    renderNavigation();
    renderPreview();
  }

  function showDraft() {
    fields.name.value = draft.name;
    fields.date.value = draft.date;
    fields.date.removeAttribute('aria-invalid');
    dateStatus.textContent = '';
    fields.documentTitle.value = draft.title;
    fields.materials.value = draft.materials;
    showCard();
  }

  function loadDraft() {
    backupTask++;
    backupWaitingOnPictures = false;
    backupStatus.textContent = '';
    active = 0;
    const supportsSample = hasSample(lesson.value);
    if (!supportsSample) edition = 'personal';
    const isSample = edition === 'sample';
    storageKey = storagePrefix + lesson.value + ':' + mode + (isSample ? ':sample' : '');
    const initial = startingDraft();
    const unsaved = unsavedDrafts.get(storageKey);
    const processing = queuedDrafts.get(storageKey) ?? draftsProcessingPictures.get(storageKey);
    if (unsaved) {
      draft = unsaved.draft;
      saveStatus.textContent = unsaved.message;
    } else if (processing) {
      draft = processing;
      saveStatus.textContent = 'Bản nháp sẽ được lưu trên trình duyệt này.';
    } else {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem(storageKey);
        const parsed: unknown = saved ? JSON.parse(saved) : null;
        if (validDraft(parsed)) {
          const { title, name, date, materials, cards } = parsed;
          draft = { title, name, date, materials, cards };
          saveStatus.textContent = 'Bản nháp đã được mở lại.';
        } else {
          draft = initial;
          saveStatus.textContent = 'Bản nháp sẽ được lưu trên trình duyệt này.';
        }
      } catch {
        draft = initial;
        saveStatus.textContent = 'Bản nháp mới đang mở.';
      }
      savedVersions.set(draft, saved);
      if (draft.date && !calendarDate(draft.date)) {
        draft.date = '';
        saveStatus.textContent = 'Đã mở nội dung bản nháp. Hãy nhập lại ngày.';
      }
    }
    find('sample-actions').hidden = !supportsSample;
    find('sample-toggle').textContent = isSample ? 'Về bản đang soạn' : 'Dùng bài mẫu';
    find('sample-status').textContent = isSample
      ? 'Đang chỉnh bản mẫu riêng. Bản đang soạn không bị thay đổi.'
      : 'Mở bản mẫu để chỉnh sửa riêng. Nếu đã sửa bản mẫu, bạn sẽ mở lại phần đã sửa.';
    const teacher = mode === 'teacher';
    find('editor-heading').textContent = teacher ? 'Thiết kế tiết dạy' : 'Soạn slide';
    find('name-label').textContent = teacher ? 'Giáo viên hoặc lớp' : 'Nhóm hoặc người trình bày';
    find('date-label').textContent = teacher ? 'Ngày dạy' : 'Ngày trình bày';
    find('notes-label').textContent = teacher ? 'Sản phẩm dự kiến hoặc cách kiểm tra' : 'Ghi chú khi nói';
    find('present').hidden = teacher;
    find('slide-actions').hidden = teacher;
    find('minutes-field').hidden = !teacher;
    find('materials-field').hidden = !teacher;
    find<HTMLAnchorElement>('reading-link').href = value('url');
    find<HTMLAnchorElement>('investigation-link').href = value('url') + '#thuc-hanh-truc-quan';
    for (const item of ['question', 'activity', 'takeaway', 'visual']) {
      find('prompt-' + item).textContent = value(item);
    }
    const current = new URL(location.href);
    current.searchParams.set('bai', lesson.value);
    current.searchParams.set('che-do', mode === 'teacher' ? 'giao-vien' : 'hoc-sinh');
    if (isSample) current.searchParams.set('ban', 'mau');
    else current.searchParams.delete('ban');
    history.replaceState(null, '', current);
    showDraft();
  }

  find('download-draft').addEventListener('click', () => {
    backupWaitingOnPictures = hasPendingPictures();
    if (backupWaitingOnPictures) {
      backupStatus.textContent = 'Chờ xử lí ảnh xong, rồi bấm Tải bản nháp để tệp có đủ ảnh.';
      return;
    }
    backupStatus.textContent = '';
    const backup: DraftBackup = { format: backupFormat, version: 1, lesson: lesson.value, mode, edition, draft };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const format = mode === 'teacher' ? 'giao-an' : 'slide';
    link.download = `bai-giang-hay-${lesson.value}-${format}${edition === 'sample' ? '-mau' : ''}.json`;
    link.hidden = true;
    planner.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });

  backupInput.addEventListener('change', async () => {
    const file = backupInput.files?.[0];
    if (!file) return;
    backupInput.value = '';
    const task = ++backupTask;
    backupWaitingOnPictures = false;
    backupStatus.textContent = '';
    if (file.size > 6_000_000) {
      backupStatus.textContent = 'Tệp bản nháp phải có dung lượng tối đa 6 MB.';
      return;
    }
    let data: unknown;
    try {
      data = JSON.parse(await file.text());
    } catch {
      if (task === backupTask) backupStatus.textContent = 'Không đọc được tệp bản nháp JSON.';
      return;
    }
    if (task !== backupTask) return;
    if (!validBackup(data)) {
      backupStatus.textContent = 'Tệp này không phải bản sao Soạn bài được hỗ trợ.';
      return;
    }
    if (data.lesson !== lesson.value || data.mode !== mode || data.edition !== edition) {
      const target = Array.from(lesson.options).find((option) => option.value === data.lesson);
      if (!target || (data.edition === 'sample' && !hasSample(data.lesson))) {
        backupStatus.textContent = 'Bài hoặc bản mẫu trong tệp hiện không có trong Soạn bài.';
        return;
      }
      const [grade] = target.value.split('-');
      const targetMode = data.mode === 'teacher' ? 'Giáo án giáo viên' : 'Slide trình chiếu';
      const targetEdition = data.edition === 'sample' ? 'bản mẫu' : 'bản cá nhân';
      backupStatus.textContent = `Chọn lớp ${grade}, Bài ${target.textContent?.trim()}, chế độ ${targetMode} và ${targetEdition}, rồi mở lại tệp.`;
      return;
    }
    if (!window.confirm('Mở tệp sẽ thay nội dung đang soạn bằng bản trong tệp. Tiếp tục?')) return;
    const restored = data.draft;
    draft.title = restored.title;
    draft.name = restored.name;
    const invalidDate = Boolean(restored.date && !calendarDate(restored.date));
    draft.date = invalidDate ? '' : restored.date;
    draft.materials = restored.materials;
    draft.cards = restored.cards;
    active = 0;
    showDraft();
    scheduleSave();
    backupStatus.textContent = invalidDate
      ? 'Đã mở nội dung từ tệp. Hãy nhập lại ngày.'
      : 'Đã mở bản nháp từ tệp. Bạn có thể chỉnh sửa tiếp.';
  });

  function edit(field: HTMLInputElement | HTMLTextAreaElement, apply: (text: string) => void) {
    field.addEventListener('input', () => {
      apply(field.value);
      renderPreview();
      scheduleSave();
    });
  }

  edit(fields.name, (text) => { draft.name = text; });
  fields.date.addEventListener('input', () => {
    const text = fields.date.value;
    const invalid = !fields.date.validity.valid || Boolean(text && !calendarDate(text));
    if (invalid) {
      fields.date.setAttribute('aria-invalid', 'true');
      dateStatus.textContent = 'Nhập ngày hợp lệ với năm có bốn chữ số.';
      return;
    }
    fields.date.removeAttribute('aria-invalid');
    dateStatus.textContent = '';
    draft.date = text;
    renderPreview();
    scheduleSave();
  });
  edit(fields.documentTitle, (text) => { draft.title = text; });
  edit(fields.materials, (text) => { draft.materials = text; });
  edit(fields.cardTitle, (text) => {
    const card = draft.cards[active];
    card.title = text;
    nav.querySelectorAll('button')[active].textContent = cardLabel(card, active);
  });
  edit(fields.cardBody, (text) => { draft.cards[active].body = text; });
  edit(fields.cardNotes, (text) => { draft.cards[active].notes = text; });
  edit(fields.minutes, (text) => { draft.cards[active].minutes = Math.max(0, Math.min(240, Math.round(Number(text) || 0))); });
  fields.minutes.addEventListener('change', () => { fields.minutes.value = String(draft.cards[active].minutes); });
  edit(fields.caption, (text) => { draft.cards[active].caption = text; });

  find('sample-toggle').addEventListener('click', () => {
    if (!hasSample(lesson.value)) return;
    if (saveTimer !== undefined) flushSave();
    edition = edition === 'personal' ? 'sample' : 'personal';
    loadDraft();
  });

  lesson.addEventListener('change', () => {
    if (saveTimer !== undefined) flushSave();
    loadDraft();
  });
  for (const toggle of modes) {
    toggle.addEventListener('change', () => {
      if (!toggle.checked) return;
      if (saveTimer !== undefined) flushSave();
      mode = toggle.value === 'teacher' ? 'teacher' : 'student';
      loadDraft();
    });
  }

  addSlide.addEventListener('click', () => {
    if (draft.cards.length >= maxSlides) return;
    draft.cards.push({ title: '', body: '', notes: '', minutes: 0, image: '', caption: '' });
    active = draft.cards.length - 1;
    showCard();
    fields.cardTitle.focus();
    scheduleSave();
  });
  removeSlide.addEventListener('click', () => {
    if (draft.cards.length < 2 || !window.confirm(`Xóa slide ${active + 1} khỏi bản nháp này?`)) return;
    draft.cards.splice(active, 1);
    active = Math.min(active, draft.cards.length - 1);
    showCard();
    if (removeSlide.disabled) addSlide.focus();
    scheduleSave();
  });
  function moveCard(step: number) {
    const destination = active + step;
    if (destination < 0 || destination >= draft.cards.length) return;
    [draft.cards[active], draft.cards[destination]] = [draft.cards[destination], draft.cards[active]];
    active = destination;
    showCard();
    if (step < 0 && moveEarlier.disabled) moveLater.focus();
    if (step > 0 && moveLater.disabled) moveEarlier.focus();
    scheduleSave();
  }
  moveEarlier.addEventListener('click', () => moveCard(-1));
  moveLater.addEventListener('click', () => moveCard(1));
  imageInput.addEventListener('change', async () => {
    const file = imageInput.files?.[0];
    if (!file) return;
    const targetKey = storageKey;
    const targetDraft = draft;
    const card = draft.cards[active];
    pendingPictures.delete(card);
    imageInput.value = '';
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 10_000_000) {
      fileStatus.textContent = 'Chọn ảnh JPG, PNG, WebP hoặc GIF dưới 10 MB.';
      updatePictureActions();
      return;
    }
    const task = Symbol();
    pendingPictures.set(card, task);
    draftsProcessingPictures.set(targetKey, targetDraft);
    fileStatus.textContent = 'Đang xử lí ảnh…';
    updatePictureActions();
    try {
      const image = await imageFromFile(file);
      if (pendingPictures.get(card) !== task || !targetDraft.cards.includes(card)) return;
      card.image = image;
      if (draft !== targetDraft) {
        queueSave(targetKey, targetDraft);
        return;
      }
      if (draft.cards[active] === card) {
        showPictureControls(card);
        renderPreview();
        fileStatus.textContent = 'Đã thêm ảnh.';
      }
      scheduleSave();
    } catch (error) {
      if (pendingPictures.get(card) === task && draft === targetDraft && draft.cards[active] === card) {
        fileStatus.textContent = error instanceof Error ? error.message : 'Không đọc được tệp ảnh.';
      }
    } finally {
      if (pendingPictures.get(card) === task) pendingPictures.delete(card);
      if (draftsProcessingPictures.get(targetKey) === targetDraft && !targetDraft.cards.some((entry) => pendingPictures.has(entry))) {
        draftsProcessingPictures.delete(targetKey);
      }
      if (draft === targetDraft) updatePictureActions();
    }
  });
  find('remove-image').addEventListener('click', (event) => {
    const hadFocus = document.activeElement === event.currentTarget;
    const card = draft.cards[active];
    pendingPictures.delete(card);
    card.image = '';
    card.caption = '';
    showCard();
    if (hadFocus) imageInput.focus();
    scheduleSave();
  });

  function updatePresentation() {
    presentationSlide.replaceChildren(renderCard(liveSlide));
    presentationSlide.scrollTop = 0;
    find('presentation-count').textContent = `${liveSlide + 1} / ${draft.cards.length}`;
    previous.disabled = liveSlide === 0;
    next.disabled = liveSlide >= draft.cards.length - 1;
  }
  function navigatePresentation(step: number) {
    const destination = Math.max(0, Math.min(draft.cards.length - 1, liveSlide + step));
    if (destination === liveSlide) return;
    const focused = document.activeElement;
    liveSlide = destination;
    updatePresentation();
    if (focused === previous && previous.disabled) next.focus();
    if (focused === next && next.disabled) previous.focus();
  }

  find('present').addEventListener('click', () => {
    liveSlide = active;
    updatePresentation();
    presentation.showModal();
  });
  previous.addEventListener('click', () => navigatePresentation(-1));
  next.addEventListener('click', () => navigatePresentation(1));
  find('close').addEventListener('click', () => presentation.close());
  presentation.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    navigatePresentation(event.key === 'ArrowLeft' ? -1 : 1);
  });

  window.addEventListener('beforeprint', () => {
    if (saveTimer !== undefined) flushSave();
    printArea.dataset.mode = mode;
    const contents: HTMLElement[] = [];
    if (mode === 'teacher') {
      const title = document.createElement('h1');
      title.textContent = draft.title || value('title');
      const materials = document.createElement('p');
      materials.textContent = 'Dụng cụ và học liệu. ' + (draft.materials || value('visual'));
      contents.push(title, materials);
    }
    draft.cards.forEach((card, index) => {
      const section = document.createElement('section');
      section.className = 'print-card';
      section.append(renderCard(index));
      if (mode === 'teacher' && card.notes) {
        const notes = document.createElement('p');
        notes.textContent = 'Sản phẩm dự kiến hoặc cách kiểm tra. ' + card.notes;
        section.append(notes);
      }
      contents.push(section);
    });
    printArea.replaceChildren(...contents);
  });
  printButton.addEventListener('click', () => window.print());

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && saveTimer !== undefined) flushSave();
  });
  window.addEventListener('pagehide', () => {
    if (saveTimer !== undefined) {
      clearTimeout(saveTimer);
      saveTimer = undefined;
      queuedDrafts.set(storageKey, draft);
    }
    // The page may be discarded before a queued transaction can run.
    for (const [key, entry] of queuedDrafts) persistDraft(key, entry);
    queuedDrafts.clear();
  });
  const parameters = new URLSearchParams(location.search);
  const selected = parameters.get('bai');
  lesson.value = [...lesson.options].some((option) => option.value === selected) ? selected! : '8-13';
  mode = parameters.get('che-do') === 'giao-vien' ? 'teacher' : 'student';
  for (const toggle of modes) toggle.checked = toggle.value === mode;
  edition = parameters.get('ban') === 'mau' ? 'sample' : 'personal';
  loadDraft();
  find('setup').hidden = false;
  find('editor').hidden = false;
}
