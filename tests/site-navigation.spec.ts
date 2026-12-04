import { expect, test, type Page } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const origin = 'https://classroom.invalid';
const basePath = (process.env.ASTRO_BASE ?? '').replace(/^\/+|\/+$/g, '');
const prefix = basePath ? '/' + basePath + '/' : '/';
const dist = resolve('dist');

function indexFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const name = join(dir, entry.name);
    return entry.isDirectory() ? indexFiles(name) : entry.name === 'index.html' ? [name] : [];
  });
}

test('mục lục tìm đúng số bài và mở được Mở đầu sau khi lọc', async ({ page }) => {
  await page.goto(prefix);
  const search = page.getByRole('searchbox', { name: 'Tìm bài học' });
  const results = page.locator('[data-lesson]:visible .lesson-number');
  for (const query of ['Bài 2', '02', 'bai 2', 'Bài 2.', 'Bài 2:']) {
    await search.fill(query);
    await expect(results).toHaveText(['Bài 2']);
  }
  await search.fill('Bài 2. Phản ứng hoá học');
  await expect(results).toHaveText(['Bài 2']);
  await search.press('Enter');
  await expect(page.locator('[data-lesson]:visible .lesson-row')).toBeFocused();
  await search.fill('Bài 22. Phản ứng hoá học');
  await expect(results).toHaveCount(0);
  await search.fill('bai 99');
  await expect(results).toHaveCount(0);
  await expect(page.getByText('Không tìm thấy bài phù hợp.')).toBeVisible();
  await search.press('Enter');
  await expect(search).toBeFocused();
  await search.fill('tac dung lam quay');
  await expect(results).toHaveText(['Bài 18']);
  const introduction = page.locator('#mo-dau');
  await expect(introduction).toBeHidden();
  const chapterLink = page.locator('.chapter-card[href="#mo-dau"]');
  const [chapterTab] = await Promise.all([
    page.context().waitForEvent('page'),
    chapterLink.click({ modifiers: ['Control'] }),
  ]);
  await expect(chapterTab).toHaveURL(/#mo-dau$/);
  await chapterTab.close();
  await expect(search).toHaveValue('tac dung lam quay');
  await expect(results).toHaveText(['Bài 18']);
  await chapterLink.press('Enter');
  await expect(search).toHaveValue('');
  await expect(introduction).toBeVisible();
  await expect(page).toHaveURL(/#mo-dau$/);
  await expect(introduction).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(introduction.getByRole('link').first()).toBeFocused();
});

test('điều hướng chính mở Soạn bài và chọn đúng bài đang đọc', async ({ page }) => {
  await page.goto(`${prefix}phong-thi-nghiem/`);
  const menu = page.locator('.mobile-menu');
  const navigation = page.getByRole('navigation', { name: 'Điều hướng chính' });
  if (await menu.isVisible()) await menu.press('Enter');
  await navigation.getByRole('link', { name: 'Soạn bài', exact: true }).press('Enter', { timeout: 5_000 });
  await expect(page.getByRole('heading', { name: 'Soạn bài', exact: true })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Bài học' })).toBeVisible();
  if (await menu.isVisible()) await menu.press('Enter');
  await expect(navigation.getByRole('link', { name: 'Soạn bài', exact: true })).toHaveAttribute('aria-current', 'page');

  await page.goto(`${prefix}ket-noi-tri-thuc/lop-7/khoa-hoc-tu-nhien/toc-do-chuyen-dong/`);
  if (await menu.isVisible()) await menu.press('Enter');
  const planner = navigation.getByRole('link', { name: 'Soạn bài', exact: true });
  await expect(planner).toHaveAttribute('href', `${prefix}soan-bai/?bai=7-8`);
  await planner.press('Enter');
  await expect(page.getByRole('combobox', { name: 'Bài học' })).toHaveValue('7-8');

  await page.goto(`${prefix}ket-noi-tri-thuc/lop-7/khoa-hoc-tu-nhien/`);
  const catalogPlanner = page.getByRole('main').getByRole('link', { name: 'Soạn bài', exact: true });
  await expect(catalogPlanner).toHaveAttribute('href', `${prefix}soan-bai/?bai=7-2`);
  if (await menu.isVisible()) await menu.press('Enter');
  await expect(planner).toHaveAttribute('href', `${prefix}soan-bai/?bai=7-2`);
  await planner.press('Enter');
  await expect(page.getByRole('combobox', { name: 'Bài học' })).toHaveValue('7-2');
});

test('liên kết trong bài đọc đưa tiêu điểm tới nội dung và đánh dấu mục đang chọn', async ({ page }) => {
  const lesson = `${prefix}ket-noi-tri-thuc/lop-8/khoa-hoc-tu-nhien/acid/`;
  await page.goto(lesson);
  const toc = page.locator('[data-reading-toc]');
  const practiceLink = toc.locator('a[href="#thuc-hanh-truc-quan"]');
  const quizLink = toc.locator('a[href="#tu-kiem-tra"]');
  await page.getByRole('link', { name: 'Mở thí nghiệm', exact: true }).press('Enter');
  await expect(page.locator('#thuc-hanh-truc-quan')).toBeFocused();
  await expect(practiceLink).toHaveAttribute('aria-current', 'location');
  await page.keyboard.press('Tab');
  await expect(page.locator('#science-setup')).toBeFocused();

  if (!(await toc.evaluate((details: HTMLDetailsElement) => details.open))) await toc.locator('summary').click();
  await quizLink.press('Enter');
  await expect(page.locator('#tu-kiem-tra')).toBeFocused();
  await expect(quizLink).toHaveAttribute('aria-current', 'location');
  await expect(practiceLink).not.toHaveAttribute('aria-current', 'location');
  await page.reload();
  await expect(quizLink).toHaveAttribute('aria-current', 'location');
});

test('mục lục mở được PhET và liên kết thẻ mới nằm trên khung mô phỏng', async ({ page }) => {
  const simulationUrl = 'https://phet.colorado.edu/sims/html/circuit-construction-kit-dc-virtual-lab/latest/circuit-construction-kit-dc-virtual-lab_vi.html';
  await page.route(simulationUrl, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<p>Mô phỏng mẫu trong kiểm thử</p>' }));
  await page.goto(`${prefix}ket-noi-tri-thuc/lop-8/khoa-hoc-tu-nhien/mach-dien-don-gian/`);
  const toc = page.locator('[data-reading-toc]');
  if (!(await toc.evaluate((details: HTMLDetailsElement) => details.open))) await toc.locator('summary').click();
  const link = toc.getByRole('link', { name: 'Mô phỏng PhET', exact: true });
  await link.press('Enter');
  await expect(page.locator('#phet-title')).toBeFocused();
  await expect(link).toHaveAttribute('aria-current', 'location');
  const external = page.getByRole('link', { name: 'Mở mô phỏng PhET trong thẻ mới' });
  await expect(external).toHaveAttribute('href', simulationUrl);
  await expect(external).toHaveAttribute('target', '_blank');
  await page.keyboard.press('Tab');
  await expect(external).toBeFocused();
  await page.getByText('Mở mô phỏng trong bài', { exact: true }).press('Enter');
  await expect(page.frameLocator('.phet-activity iframe').getByText('Mô phỏng mẫu trong kiểm thử')).toBeVisible();
});

test('bảng khối lượng riêng chỉ rõ mẫu chưa nhập và mẫu cần tính lại', async ({ page }) => {
  await page.goto(`${prefix}ket-noi-tri-thuc/lop-8/khoa-hoc-tu-nhien/khoi-luong-rieng/`);
  const form = page.getByRole('form', { name: 'Ghi kết quả cân mẫu cùng vật liệu' });
  const [a, b, c] = await form.getByRole('textbox').all();
  const feedback = form.getByRole('status');
  const check = form.getByRole('button', { name: 'Kiểm tra bảng' });
  await a.fill('7,8');
  await b.fill('7,5');
  await check.click();
  await expect(feedback).toHaveText('Nhập tỉ số cho mẫu C. Tính lại khối lượng chia cho thể tích của mẫu B.');
  await expect(a).toHaveAttribute('aria-invalid', 'false');
  await expect(b).toHaveAttribute('aria-invalid', 'true');
  await expect(c).toHaveAttribute('aria-invalid', 'true');
  await expect(b).toBeFocused();

  await b.fill('7.8');
  await c.fill('7,8');
  await check.click();
  await expect(feedback).toContainText('Cả ba tỉ số đều đúng');
  await expect(form.locator('[aria-invalid="true"]')).toHaveCount(0);
});

test('đồ thị xe giữ thời điểm khi đổi thẻ và ghi được cặp số đang xem', async ({ page }) => {
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  await page.goto(`${prefix}ket-noi-tri-thuc/lop-7/khoa-hoc-tu-nhien/do-thi-quang-duong-thoi-gian/`);
  const simulation = page.getByRole('region', { name: 'Xe chạy và đồ thị quãng đường – thời gian' });
  const play = simulation.getByRole('button', { name: 'Chạy', exact: true });
  const slider = simulation.getByRole('slider', { name: 'Thời điểm' });
  await play.click();
  await page.clock.runFor(5_000);
  await expect(slider).toHaveAttribute('aria-valuetext', '5,0 s, đã đi 8,0 m');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.fastForward(10_000);
  await expect(play).toBeVisible();
  await expect(slider).toHaveAttribute('aria-valuetext', '5,0 s, đã đi 8,0 m');
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const record = simulation.getByRole('button', { name: 'Ghi số đo hiện tại' });
  await record.click();
  await play.click();
  await page.clock.runFor(2_500);
  await simulation.getByRole('button', { name: 'Tạm dừng' }).click();
  await record.click();
  await expect(simulation.locator('tbody td:last-child')).toHaveText([
    'Thời gian 5,0 s · Quãng đường 8,0 m',
    'Thời gian 7,5 s · Quãng đường 10,0 m',
  ]);
});

test('bảng số đo giữ các lượt còn lại khi tải lại trang', async ({ page }) => {
  const lessons = `${prefix}ket-noi-tri-thuc/lop-8/khoa-hoc-tu-nhien/`;
  const pressure = `${lessons}ap-suat-tren-mot-be-mat/`;
  await page.goto(pressure);
  const simulation = page.getByRole('region', { name: 'Mô phỏng áp suất' });
  const recorder = simulation.locator('[data-measurement-record]');
  const add = recorder.getByRole('button', { name: 'Ghi số đo hiện tại' });
  const removeLast = recorder.getByRole('button', { name: 'Bỏ lượt cuối' });
  const prediction = recorder.getByRole('textbox', { name: /Dự đoán của em/ });
  const rows = recorder.locator('tbody tr');
  await expect(removeLast).toBeDisabled();
  await prediction.fill('Dự đoán cho lượt đầu');
  await add.click();
  await simulation.getByRole('button', { name: /Hai khối đặt nằm/ }).click();
  await add.click();
  await expect(rows).toHaveCount(2);
  await prediction.fill('Dự đoán cho lượt sau');
  await removeLast.press('Enter');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Áp lực 40 N · Diện tích 80 cm² · Áp suất 5 kPa');
  await expect(prediction).toHaveValue('Dự đoán cho lượt sau');
  await expect(recorder.getByRole('status')).toHaveText('Đã bỏ lượt cuối. Còn 1 lượt.');

  await page.reload();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Dự đoán cho lượt đầu');
  await expect(rows.first()).toContainText('Áp lực 40 N · Diện tích 80 cm² · Áp suất 5 kPa');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    recorder.getByRole('button', { name: 'Tải bảng kết quả (CSV)' }).click({ timeout: 5_000 }),
  ]);
  expect(download.suggestedFilename()).toBe('ap-suat-tren-mot-be-mat-so-do.csv');
  const csv = readFileSync((await download.path())!, 'utf8');
  expect(csv.trimEnd().split('\r\n')).toEqual([
    '\uFEFF"Dự đoán","Số đo"',
    '"Dự đoán cho lượt đầu","Áp lực 40 N · Diện tích 80 cm² · Áp suất 5 kPa"',
  ]);
  await page.goto(`${lessons}ap-suat-chat-long-ap-suat-khi-quyen/`);
  await expect(page.locator('[data-record-notebook="liquid-pressure"]')).toBeVisible();
  await expect(page.locator('[data-record-notebook="liquid-pressure"] tbody tr')).toHaveCount(0);
  await page.goto(pressure);
  await removeLast.press('Enter');
  await expect(rows).toHaveCount(0);
  await expect(recorder.locator('[data-record-table]')).toBeHidden();
  await expect(removeLast).toBeDisabled();
  await expect(add).toBeFocused();
  await page.reload();
  await expect(rows).toHaveCount(0);
});

test('bảng thực hành Vật lí giữ từng lượt đo sau khi tải lại', async ({ page }) => {
  await page.goto(`${prefix}ket-noi-tri-thuc/lop-7/khoa-hoc-tu-nhien/toc-do-chuyen-dong/`);
  const lab = page.locator('[data-investigation="toc-do-chuyen-dong"]');
  const rows = lab.locator('[data-investigation-rows] tr');
  const prediction = lab.getByRole('textbox', { name: /Dự đoán của em/ });
  const run = lab.getByRole('button', { name: 'Cho xe chạy' });
  const record = lab.getByRole('button', { name: 'Ghi kết quả' });
  await prediction.fill('Xe "B" đến trước, nhanh hơn.');
  await run.click();
  await record.press('Enter');
  await expect(rows.first()).toContainText('Xe "B" đến trước, nhanh hơn.');
  await expect(run).toBeFocused();
  const original = await rows.first().getByRole('cell').allTextContents();
  await page.reload();
  await expect(rows.first().getByRole('cell')).toHaveText(original);
  await expect(lab.locator('[data-investigation-count]')).toHaveText('(1 lượt)');
  await run.click();
  await record.click();
  await expect(rows).toHaveCount(2);
  await expect(rows.first().getByRole('cell')).toHaveText(original);
  const remove = lab.getByRole('button', { name: 'Bỏ lượt cuối' });
  await remove.press('Enter');
  await expect(rows).toHaveCount(1);
  await page.reload();
  await expect(rows).toHaveCount(1);
  await expect(rows.first().getByRole('cell')).toHaveText(original);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    lab.getByRole('button', { name: 'Tải bảng kết quả (CSV)' }).click({ timeout: 5_000 }),
  ]);
  expect(download.suggestedFilename()).toBe('toc-do-chuyen-dong-ket-qua.csv');
  const csv = readFileSync((await download.path())!, 'utf8');
  const [header, row] = csv.trimEnd().split('\r\n');
  expect(header).toBe('\uFEFF"Thiết lập","Quan sát và số đo"');
  expect(row).toContain('Xe ""B"" đến trước, nhanh hơn.');
  expect(csv.trimEnd().split('\r\n')).toHaveLength(2);
  await remove.press('Enter');
  await expect(lab.locator('[data-investigation-notebook]')).toBeHidden();
  await expect(run).toBeFocused();
  await page.reload();
  await expect(rows).toHaveCount(0);
});

test('bảng thực hành báo lỗi lưu và vẫn cho tải số đo trong trang', async ({ page }) => {
  await page.addInitScript(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('bai-giang-hay:lab:v1:lesson-investigation:')) {
        throw new DOMException('Không đủ dung lượng', 'QuotaExceededError');
      }
      write.call(this, key, value);
    };
  });
  await page.goto(`${prefix}ket-noi-tri-thuc/lop-7/khoa-hoc-tu-nhien/toc-do-chuyen-dong/`);
  const lab = page.locator('[data-investigation="toc-do-chuyen-dong"]');
  const rows = lab.locator('[data-investigation-rows] tr');
  await lab.getByRole('button', { name: 'Cho xe chạy' }).click();
  await lab.getByRole('button', { name: 'Ghi kết quả' }).click();
  await expect(rows).toHaveCount(1);
  const status = lab.locator('[data-investigation-notebook-status]');
  await expect(status).toContainText('Trình duyệt chưa lưu được thay đổi của bảng');
  await expect(status).not.toHaveClass(/\bsr-only\b/);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    lab.getByRole('button', { name: 'Tải bảng kết quả (CSV)' }).click(),
  ]);
  const csv = readFileSync((await download.path())!, 'utf8');
  expect(csv.trimEnd().split('\r\n')).toHaveLength(2);
  await page.reload();
  await expect(rows).toHaveCount(0);
});

test('cân bằng phương trình phân biệt hệ số thiếu, chưa cân bằng và chưa tối giản', async ({ page }) => {
  await page.goto(`${prefix}ket-noi-tri-thuc/lop-8/khoa-hoc-tu-nhien/dinh-luat-bao-toan-khoi-luong-va-phuong-trinh-hoa-hoc/`);
  const lab = page.locator('[data-science="8-5"]');
  const status = lab.locator('[data-science-status]');
  const run = lab.getByRole('button', { name: 'Thử', exact: true });
  const record = lab.getByRole('button', { name: 'Ghi kết quả', exact: true });
  await lab.getByLabel('Điều kiện hoặc mẫu').selectOption('custom');
  const [hydrogen, oxygen, water] = await lab.getByRole('spinbutton').all();
  await oxygen.fill('');
  await run.click();
  await expect(status).toHaveText('Nhập hệ số nguyên từ 1 đến 6 cho mỗi chất.');
  await expect(oxygen).toBeFocused();
  await expect(record).toBeDisabled();

  await oxygen.fill('1');
  await run.click();
  await expect(status).toContainText('Hai vế chưa cân bằng');
  const rows = lab.locator('[data-science-rows] tr');
  await record.press('Enter');
  await expect(rows).toHaveCount(1);
  await expect(run).toBeFocused();
  await hydrogen.fill('4');
  await oxygen.fill('2');
  await water.fill('4');
  await run.click();
  await expect(status).toContainText('Chia cả ba hệ số cho 2 để được tỉ lệ tối giản.');
  await hydrogen.fill('2');
  await oxygen.fill('1');
  await water.fill('2');
  await run.click();
  await expect(status).toContainText('Hai vế cân bằng với bộ hệ số tối giản.');
  await expect(record).toBeEnabled();
  await record.press('Enter');
  await expect(rows).toHaveCount(2);
  await page.reload();
  await expect(rows).toHaveCount(2);
  await expect(rows.last()).toContainText('Hai vế cân bằng với bộ hệ số tối giản.');
  const undo = lab.getByRole('button', { name: 'Bỏ lượt cuối', exact: true });
  await undo.press('Enter');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Hai vế chưa cân bằng');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    lab.getByRole('button', { name: 'Tải bảng kết quả (CSV)' }).click(),
  ]);
  const csv = readFileSync((await download.path())!, 'utf8');
  expect(csv).toContain('Hai vế chưa cân bằng');
  expect(csv).not.toContain('Hai vế cân bằng với bộ hệ số tối giản.');
  await undo.press('Enter');
  await expect(rows).toHaveCount(0);
  await expect(undo).toBeHidden();
  await expect(run).toBeFocused();
  await page.reload();
  await expect(rows).toHaveCount(0);
});

test('mọi liên kết nội bộ trong bản dựng đến được trang, tệp hoặc mục trong trang', async ({ page }, info) => {
  test.skip(info.project.name !== 'projector-4x3', 'Kiểm tra HTML tĩnh chỉ cần chạy một lần.');
  const files = indexFiles(dist);
  const pages = new Map<string, { ids: Set<string>; links: string[] }>();
  expect(files.length).toBeGreaterThan(80);
  // Parse inert templates so this check cannot execute page scripts or fetch embedded content.
  for (const file of files) {
    const path = prefix + relative(dist, file).split(sep).join('/').replace(/index\.html$/, '');
    const data = await page.evaluate((html) => {
      const template = document.createElement('template');
      template.innerHTML = html;
      return {
        ids: [...template.content.querySelectorAll('[id]')].map((el) => el.id),
        links: [...template.content.querySelectorAll('a[href]')].map((el) => el.getAttribute('href') ?? ''),
      };
    }, readFileSync(file, 'utf8'));
    pages.set(path, { ids: new Set(data.ids), links: data.links });
  }
  const errors = new Set<string>();
  const publicFiles = new Map<string, boolean>();
  let checked = 0;
  for (const [source, { links }] of pages) {
    for (const href of links) {
      if (!href || href === '#') continue;
      let destination: URL;
      try { destination = new URL(href, origin + source); }
      catch { errors.add(source + ' → liên kết sai: ' + href); continue; }
      if (destination.origin !== origin) continue;
      checked++;
      const path = destination.pathname;
      if (!path.startsWith(prefix)) {
        errors.add(source + ' → ngoài ASTRO_BASE: ' + href);
        continue;
      }
      const directory = path.endsWith('/') ? path : path + '/';
      const target = pages.get(path) ?? pages.get(directory);
      if (target) {
        if (destination.hash && !target.ids.has(decodeURIComponent(destination.hash.slice(1)))) {
          errors.add(source + ' → thiếu mục ' + href);
        }
        continue;
      }
      if (!publicFiles.has(path)) {
        const targetFile = resolve(dist, decodeURIComponent(path.slice(prefix.length)));
        const contained = targetFile.startsWith(dist + sep);
        publicFiles.set(path, contained && statSync(targetFile, { throwIfNoEntry: false })?.isFile() === true);
      }
      if (!publicFiles.get(path)) errors.add(source + ' → thiếu trang hoặc tệp ' + href);
    }
  }
  expect(checked).toBeGreaterThan(500);
  expect([...errors], 'Liên kết nội bộ hỏng trong bản dựng').toEqual([]);
});

async function startDeferredPicture(page: Page, url: string) {
  await page.addInitScript(() => {
    window.Image = class extends Image {
      set src(url: string) {
        window.addEventListener('test-release-image', () => { super.src = url; }, { once: true });
      }
    };
  });
  await page.goto(url);
  await page.getByLabel('Thêm ảnh minh họa').setInputFiles({
    name: 'slide.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFioAAAAASUVORK5CYII=', 'base64'),
  });
  await expect(page.locator('[data-file-status]')).toHaveText('Đang xử lí ảnh…');
}

test('ảnh đang xử lí được lưu vào đúng slide khi chuyển sang slide khác', async ({ page }) => {
  await startDeferredPicture(page, `${prefix}soan-bai/`);
  const slides = page.getByRole('navigation', { name: 'Chọn phần soạn' });
  const first = slides.getByRole('button', { name: 'Slide 1', exact: true });
  const second = slides.getByRole('button', { name: 'Slide 2', exact: true });
  const image = page.locator('[data-preview] [data-output-image]');
  await second.click();
  await page.evaluate(() => window.dispatchEvent(new Event('test-release-image')));
  await expect(page.locator('[data-save-status]')).toHaveText('Đã lưu trên trình duyệt này.');
  await expect(image).toBeHidden();
  await first.click();
  await expect(image).toBeVisible();
  await page.reload();
  await expect(image).toBeVisible();
});

test('chuyển sang bài mẫu khi ảnh đang xử lí vẫn lưu đúng bản đang soạn', async ({ page }) => {
  await startDeferredPicture(page, `${prefix}soan-bai/?bai=8-5`);
  const image = page.locator('[data-preview] [data-output-image]');
  const showSample = page.getByRole('button', { name: 'Dùng bài mẫu', exact: true });
  const showDraft = page.getByRole('button', { name: 'Về bản đang soạn', exact: true });
  await showSample.click();
  await showDraft.click();
  await expect(page.locator('[data-file-status]')).toHaveText('Đang xử lí ảnh…');
  await showSample.click();
  await page.evaluate(() => window.dispatchEvent(new Event('test-release-image')));
  await expect.poll(() => page.evaluate(() => localStorage.getItem('bai-giang-hay:soan-bai:v1:8-5:student'))).toContain('data:image/');
  await expect(image).toBeHidden();
  await showDraft.click();
  await expect(image).toBeVisible();
  await page.reload();
  await expect(image).toBeVisible();
});

test('bản soạn cũ ở thẻ khác không ghi đè bản mới vừa lưu', async ({ page, context }) => {
  const url = `${prefix}soan-bai/?bai=8-5`;
  const second = await context.newPage();
  await Promise.all([page.goto(url), second.goto(url)]);
  const initialNote = await page.locator('[data-card-notes]').inputValue();
  const body = 'Nội dung đã lưu từ thẻ thứ nhất.';
  const note = 'Chỉnh sửa còn mở trong thẻ thứ hai.';
  await page.locator('[data-card-body]').fill(body);
  await expect(page.locator('[data-save-status]')).toHaveText('Đã lưu trên trình duyệt này.');

  await second.locator('[data-card-notes]').fill(note);
  await expect(second.locator('[data-save-status]')).toContainText('Bản nháp đã thay đổi ở thẻ khác.');
  await second.getByRole('button', { name: 'Dùng bài mẫu', exact: true }).click();
  await second.getByRole('button', { name: 'Về bản đang soạn', exact: true }).click();
  await expect(second.locator('[data-card-notes]')).toHaveValue(note);
  await expect(second.locator('[data-save-status]')).toContainText('Bản nháp đã thay đổi ở thẻ khác.');
  await page.reload();
  await expect(page.locator('[data-card-body]')).toHaveValue(body);
  await expect(page.locator('[data-card-notes]')).toHaveValue(initialNote);
});

test('hai thẻ tự lưu cùng lúc chỉ lưu một phiên bản và báo xung đột ở thẻ còn lại', async ({ page, context }) => {
  const tabs = [page, await context.newPage()];
  const start = new Date('2026-01-01T00:00:00Z');
  const contents = ['Nội dung từ thẻ đầu tiên', 'Nội dung từ thẻ thứ hai'];
  await Promise.all(tabs.map(async (tab, index) => {
    await tab.clock.install({ time: start });
    await tab.clock.pauseAt(new Date(start.getTime() + 60_000));
    await tab.goto(`${prefix}soan-bai/?bai=8-5`);
    await tab.locator('[data-card-body]').fill(contents[index]);
  }));
  await Promise.all(tabs.map((tab) => tab.clock.fastForward(260)));
  const readStatuses = () => Promise.all(tabs.map((tab) => tab.locator('[data-save-status]').textContent()));
  const saved = 'Đã lưu trên trình duyệt này.';
  await expect.poll(async () => (await readStatuses()).filter((status) => status === saved)).toHaveLength(1);
  await expect.poll(async () => (await readStatuses()).filter((status) => status?.includes('Bản nháp đã thay đổi ở thẻ khác.'))).toHaveLength(1);
  const winner = (await readStatuses()).indexOf(saved);
  const storedText = await page.evaluate(() => JSON.parse(localStorage.getItem('bai-giang-hay:soan-bai:v1:8-5:student')!).cards[0].body);
  expect(storedText).toBe(contents[winner]);
  await expect(tabs[1 - winner].locator('[data-card-body]')).toHaveValue(contents[1 - winner]);
});

test('tệp sao lưu khôi phục nội dung và ảnh vào đúng bản nháp', async ({ page }) => {
  await startDeferredPicture(page, `${prefix}soan-bai/?bai=8-5`);
  const body = page.locator('[data-card-body]');
  const image = page.locator('[data-preview] [data-output-image]');
  const backupPanel = page.getByText('Sao lưu bản nháp', { exact: true });
  const downloadDraft = page.getByRole('button', { name: 'Tải bản nháp (JSON)', exact: true });
  const input = page.getByLabel('Mở tệp bản nháp (JSON)', { exact: true });
  const status = page.locator('[data-backup-status]');
  await backupPanel.click();
  await downloadDraft.click();
  await expect(status).toContainText('Chờ xử lí ảnh xong');
  await page.evaluate(() => window.dispatchEvent(new Event('test-release-image')));
  await expect(image).toBeVisible();
  await expect(status).toHaveText('Có thể tải bản nháp.');
  await body.fill('Bản nháp cần sao lưu để chỉnh sửa tiếp.');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    downloadDraft.click(),
  ]);
  expect(download.suggestedFilename()).toBe('bai-giang-hay-8-5-slide.json');
  const exported = { name: download.suggestedFilename(), mimeType: 'application/json', buffer: readFileSync(await download.path()) };
  expect(JSON.parse(exported.buffer.toString()).draft.cards[0].image).toMatch(/^data:image\//);

  await body.fill('Nội dung đã thay đổi sau khi tải tệp.');
  await page.getByRole('button', { name: 'Gỡ ảnh', exact: true }).press('Enter');
  await expect(page.getByLabel('Thêm ảnh minh họa')).toBeFocused();
  await Promise.all([
    page.waitForEvent('dialog').then((dialog) => dialog.dismiss()),
    input.setInputFiles(exported),
  ]);
  await expect(body).toHaveValue('Nội dung đã thay đổi sau khi tải tệp.');
  await expect(image).toBeHidden();
  page.once('dialog', (dialog) => dialog.accept());
  await input.setInputFiles(exported);
  await expect(status).toContainText('Đã mở bản nháp từ tệp');
  await expect(body).toHaveValue('Bản nháp cần sao lưu để chỉnh sửa tiếp.');
  await expect(image).toBeVisible();
  await expect(page.locator('[data-save-status]')).toHaveText('Đã lưu trên trình duyệt này.');
  await page.reload();
  await expect(body).toHaveValue('Bản nháp cần sao lưu để chỉnh sửa tiếp.');

  await page.getByRole('radio', { name: 'Giáo án giáo viên' }).check();
  const teacherDraft = await body.inputValue();
  await backupPanel.click();
  await input.setInputFiles(exported);
  await expect(status).toContainText('Chọn lớp 8, Bài 5.');
  await expect(status).toContainText('chế độ Slide trình chiếu và bản cá nhân');
  await expect(body).toHaveValue(teacherDraft);
});

test('tải lại ngay sau khi gõ vẫn giữ bản nháp', async ({ page }) => {
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  await page.goto(`${prefix}soan-bai/?bai=8-5`);
  const body = page.locator('[data-card-body]');
  await body.fill('Bản nháp được giữ khi tải lại ngay.');
  await expect(page.locator('[data-save-status]')).toHaveText('Đang lưu…');
  await page.reload();
  await expect(body).toHaveValue('Bản nháp được giữ khi tải lại ngay.');
});

test('bản nháp được lưu ngay khi thẻ chuyển sang nền', async ({ page }) => {
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  await page.goto(`${prefix}soan-bai/?bai=8-5`);
  const text = 'Bản nháp cần được lưu khi rời thẻ.';
  await page.locator('[data-card-body]').fill(text);
  const status = page.locator('[data-save-status]');
  await expect(status).toHaveText('Đang lưu…');
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(status).toHaveText('Đã lưu trên trình duyệt này.');
  const saved = await page.evaluate(() => localStorage.getItem('bai-giang-hay:soan-bai:v1:8-5:student'));
  expect(JSON.parse(saved!).cards[0].body).toBe(text);
});

test('ngày sai không làm mất nội dung mới hoặc bản nháp đã lưu', async ({ page }) => {
  await page.goto(`${prefix}soan-bai/?bai=8-5`);
  const date = page.locator('[data-date]');
  const body = page.locator('[data-card-body]');
  const dateStatus = page.locator('[data-date-status]');
  await date.fill('2026-12-03');
  await expect(page.locator('[data-preview] [data-output-date]')).toHaveText(/3\/12\/2026/);
  await date.fill('12345-01-01');
  await expect(date).toHaveAttribute('aria-invalid', 'true');
  await expect(dateStatus).toContainText('năm có bốn chữ số');
  await body.fill('Nội dung cần giữ khi ngày gõ sai.');
  await expect(page.locator('[data-save-status]')).toHaveText('Đã lưu trên trình duyệt này.');
  await page.reload();
  await expect(date).toHaveValue('2026-12-03');
  await expect(body).toHaveValue('Nội dung cần giữ khi ngày gõ sai.');

  await page.evaluate(() => {
    const key = 'bai-giang-hay:soan-bai:v1:8-5:student';
    const draft = JSON.parse(localStorage.getItem(key)!);
    draft.date = '2026-02-31';
    localStorage.setItem(key, JSON.stringify(draft));
  });
  await page.reload();
  await expect(date).toHaveValue('');
  await expect(body).toHaveValue('Nội dung cần giữ khi ngày gõ sai.');
  await expect(page.locator('[data-save-status]')).toContainText('Hãy nhập lại ngày');
});

test('thời lượng trong giáo án khớp với bản xem trước và bản đã lưu', async ({ page }) => {
  await page.goto(`${prefix}soan-bai/?bai=8-5&che-do=giao-vien`);
  const duration = page.getByRole('spinbutton', { name: 'Thời lượng (phút)' });
  const stage = page.locator('[data-preview] [data-output-stage]');
  for (const [input, saved] of [['15.6', '16'], ['300', '240'], ['-5', '0']]) {
    await duration.fill(input);
    await duration.press('Tab');
    await expect(duration).toHaveValue(saved);
    await expect(stage).toHaveText(`${saved} phút`);
  }
  await expect(page.locator('[data-save-status]')).toHaveText('Đã lưu trên trình duyệt này.');
  await page.reload();
  await expect(duration).toHaveValue('0');
  await expect(stage).toHaveText('0 phút');
});

test('Soạn bài chuyển được giữa phần soạn và xem trước khi bố cục một cột', async ({ page }) => {
  await page.goto(`${prefix}soan-bai/`);
  const body = page.locator('[data-card-body]');
  await body.fill('Nội dung đang chuẩn bị để xem trước.');
  await page.getByRole('link', { name: 'Xem trước', exact: true }).press('Enter', { timeout: 5_000 });
  const previewHeading = page.getByRole('heading', { name: 'Xem trước', exact: true });
  await expect(previewHeading).toBeFocused();
  await expect(previewHeading).toBeInViewport();
  await expect(page.locator('[data-preview]')).toContainText('Nội dung đang chuẩn bị để xem trước.');

  await page.getByRole('link', { name: 'Về phần soạn', exact: true }).press('Enter');
  const editorHeading = page.getByRole('heading', { name: 'Soạn slide', exact: true });
  await expect(editorHeading).toBeFocused();
  await expect(editorHeading).toBeInViewport();
  await expect(body).toHaveValue('Nội dung đang chuẩn bị để xem trước.');
});

test('sắp xếp và xóa slide giữ tiêu điểm ở nút còn dùng được', async ({ page }) => {
  await page.goto(`${prefix}soan-bai/`);
  const slides = page.getByRole('navigation', { name: 'Chọn phần soạn' });
  const earlier = page.getByRole('button', { name: 'Đưa lên trước' });
  const later = page.getByRole('button', { name: 'Đưa ra sau' });
  const remove = page.getByRole('button', { name: 'Xóa slide' });
  const add = page.getByRole('button', { name: 'Thêm slide' });
  const title = page.locator('[data-card-title]');
  await slides.getByRole('button', { name: 'Slide 2', exact: true }).press('Enter');
  await title.fill('Slide cần đổi chỗ');
  await earlier.press('Enter');
  await expect(earlier).toBeDisabled();
  await expect(later).toBeFocused();
  await expect(slides.getByRole('button', { name: 'Slide 1', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(title).toHaveValue('Slide cần đổi chỗ');

  page.on('dialog', (dialog) => dialog.accept());
  for (let remaining = 3; remaining >= 1; remaining--) {
    await remove.press('Enter');
    await expect(slides.getByRole('button')).toHaveCount(remaining);
  }
  await expect(remove).toBeDisabled();
  await expect(add).toBeFocused();
});

test('nút trình chiếu vẫn trong tầm nhìn khi cuộn slide dài', async ({ page }) => {
  await page.goto(`${prefix}soan-bai/`);
  await page.locator('[data-card-body]').fill('Một dòng dài trong slide\n'.repeat(27));
  await page.getByRole('button', { name: 'Trình chiếu', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Trình chiếu bài soạn' });
  const slide = dialog.getByRole('region', { name: 'Nội dung slide' });
  const previous = dialog.getByRole('button', { name: 'Slide trước', exact: true });
  const next = dialog.getByRole('button', { name: 'Slide sau', exact: true });
  await expect(next).toBeInViewport({ ratio: 1 });
  await slide.focus();
  await page.keyboard.press('End');
  await expect.poll(() => slide.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(next).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('ArrowRight');
  await expect(dialog.locator('[data-presentation-count]')).toHaveText('2 / 4');
  await expect.poll(() => slide.evaluate((element) => element.scrollTop)).toBe(0);
  await next.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(next).toBeDisabled();
  await expect(previous).toBeFocused();
});

test('mở mục lục trên màn hình nhỏ đưa bàn phím vào các liên kết', async ({ page }, info) => {
  test.skip(info.project.name !== 'narrow-mobile', 'Nút mục lục chỉ hiện trên màn hình nhỏ.');
  await page.goto(prefix);
  const sidebar = page.locator('#site-sidebar');
  const open = page.getByRole('button', { name: 'Mở mục lục' });
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(sidebar.getByRole('link', { name: 'Bài Giảng Hay', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(sidebar.getByRole('link', { name: 'Mục lục KHTN 8' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sidebar).toBeHidden();
  await expect(open).toHaveAttribute('aria-expanded', 'false');
  await expect(open).toBeFocused();

  const breadcrumbs = page.getByRole('navigation', { name: 'Đường dẫn trang' });
  await open.press('Enter');
  await sidebar.getByRole('link').last().press('Tab');
  await page.keyboard.press('Tab');
  await expect(breadcrumbs.getByRole('link', { name: 'Lớp 8' })).toBeFocused();
  await expect(sidebar).toBeHidden();

  await open.click();
  await breadcrumbs.getByText('KHTN', { exact: true }).click();
  await expect(sidebar).toBeHidden();
  await expect(open).toBeFocused();

  await open.click();
  await page.setViewportSize({ width: 1024, height: 740 });
  await expect(page.locator('.mobile-menu')).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(sidebar).toBeHidden();
});

test('lệnh in của trình duyệt đưa nội dung bài soạn mới nhất vào PDF', async ({ page }, info) => {
  test.skip(info.project.name !== 'projector-4x3', 'Bản in chỉ cần được kiểm tra một lần.');
  await startDeferredPicture(page, `${prefix}soan-bai/`);
  const cardBody = page.locator('[data-card-body]');
  const printArea = page.locator('[data-print-area]');
  const print = page.locator('[data-print]');
  await expect(print).toBeDisabled();
  await expect(print).toHaveText('Chờ xử lí ảnh để in');
  await page.evaluate(() => window.dispatchEvent(new Event('test-release-image')));
  await expect(print).toBeEnabled();
  await expect(print).toHaveText('In hoặc lưu PDF');
  await cardBody.fill('Giải thích bằng số liệu quan sát được.');
  await page.pdf({ format: 'A4' });
  await expect(printArea.locator('.print-card')).toHaveCount(4);
  await expect(printArea.locator('.print-card').first()).toContainText('Giải thích bằng số liệu quan sát được.');
  await expect(printArea.locator('.print-card').first().locator('img')).toHaveAttribute('src', /^data:image\//);
  await expect(printArea).toBeHidden();

  await cardBody.fill('Đối chiếu hai kết quả trước khi kết luận.');
  await page.evaluate(() => { window.print = () => window.dispatchEvent(new Event('beforeprint')); });
  await page.getByRole('button', { name: 'In hoặc lưu PDF', exact: true }).click();
  await expect(printArea.locator('.print-card').first()).toContainText('Đối chiếu hai kết quả trước khi kết luận.');

  await page.getByRole('radio', { name: 'Giáo án giáo viên' }).check();
  await page.locator('[data-materials]').fill('Máy chiếu\nPhiếu học tập');
  await page.locator('[data-card-notes]').fill('Đọc dự đoán\nSo sánh với quan sát');
  await print.click();
  await page.emulateMedia({ media: 'print' });
  const materials = printArea.locator(':scope > p');
  const notes = printArea.locator('.print-card').first().locator(':scope > p');
  await expect(materials).toHaveCSS('white-space', 'pre-wrap');
  await expect(notes).toHaveCSS('white-space', 'pre-wrap');
  expect(await materials.textContent()).toContain('Máy chiếu\nPhiếu học tập');
  expect(await notes.textContent()).toContain('Đọc dự đoán\nSo sánh với quan sát');
});
