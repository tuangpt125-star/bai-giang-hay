import { expect, test, type Page } from '@playwright/test';
import { nearPeak, peakLengthCm, relativeSound, summarize } from '../src/science/sound-resonance';
const base = (process.env.ASTRO_BASE ?? '').replace(/^\/+|\/+$/g, '');
const prefix = base ? '/' + base : '';
const room = prefix + '/phong-thi-nghiem/';
const route = prefix + '/vat-li-11/do-toc-do-truyen-am/';

async function assemble(page: Page, alreadyOpen = false) {
  if (!alreadyOpen) await page.locator('[data-kit-go]').click();
  for (const action of ['insert','mount','place']) {
    await page.locator('[data-kit-pick=' + action + ']').click();
    await page.locator('[data-kit-target=' + action + ']').click();
  }
  for (const port of ['gen-r','sp-r','gen-b','sp-b']) await page.locator('[data-kit-port=' + port + ']').click();
  await page.locator('[data-kit-finish]').click();
}

test('mô hình: hai cực đại cách nửa bước sóng, kết quả có đơn vị đúng', () => {
  expect(peakLengthCm(500,2) - peakLengthCm(500,1)).toBeCloseTo(34.3, 5);
  expect(relativeSound(500, peakLengthCm(500,1))).toBeGreaterThan(.99);
  expect(relativeSound(500, (peakLengthCm(500,1) + peakLengthCm(500,2)) / 2)).toBeLessThan(.1);
  expect(nearPeak(750, peakLengthCm(750,3), 2)).toBe(false);
  const summary = summarize(500, [{l1:16,l2:50.3},{l1:15.9,l2:50.1},{l1:16.1,l2:50.5}])!;
  expect(summary.v).toBeCloseTo(343, 4);
  expect(summary.u).toBeGreaterThan(0);
});

test('Bài 15: dò sai không ghi, lấy ba cặp, không lộ đáp án trước, chiếu và tải CSV', async ({ page }) => {
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('Dialog fallback')); });
  await page.goto(room);
  await page.getByRole('link', { name: /Đo tốc độ truyền âm/ }).click();
  await expect(page).toHaveURL(new RegExp(route + '$'));
  await assemble(page);
  const slider = page.locator('[data-sound-length]');
  const record = page.locator('[data-sound-record]');
  const result = page.locator('[data-sound-result]');
  await expect(page.locator('[data-sound-listen]')).not.toBeChecked();
  await expect(record).toBeDisabled();
  await page.getByRole('button', { name: 'Bật máy phát' }).click();
  await page.locator('.sound-motion-alt summary').click();
  const userReading = page.locator('[data-sound-user-reading]');
  await slider.fill('23.0');
  await record.click();
  await expect(page.locator('[data-sound-status]')).toContainText('Chưa ở cực đại');
  for (const first of ['15.9','16.0','16.1']) {
    await slider.fill(first);
    await userReading.fill(first.replace('.',','));
    await record.click();
    await expect(record).toHaveText(/cực đại thứ hai/);
    await slider.fill('50.3');
    await userReading.fill('50,3');
    await record.click();
  }
  await expect(page.locator('[data-sound-log-title]')).toHaveText(/3\/3 lượt/);
  await expect(result).toBeHidden();
  await page.locator('[data-lab-project]').click();
  await page.getByRole('button',{name:'Bàn thí nghiệm',exact:true}).click();
  await page.getByRole('button', { name: 'Hỏi lớp', exact: true }).click();
  await expect(page.locator('[data-lab-classroom-question]:visible')).toHaveCount(1);
  await page.getByRole('button', { name: 'Sổ đo', exact: true }).click();
  await expect(page.locator('[data-sound-log-title]')).toHaveText(/3\/3 lượt/);
  const compare = page.getByRole('button', { name:'Đối chiếu kết quả' });
  await expect(compare).toBeDisabled();
  await page.locator('[data-sound-evidence-pair]').selectOption('1');
  await expect(page.locator('[data-sound-evidence-values]')).toContainText('16,0');
  await page.locator('[data-sound-evidence-reason]').fill('Hai đỉnh liên tiếp cách nửa bước sóng.');
  await page.getByRole('button',{name:'Lưu lời giải thích'}).click();
  await expect(compare).toBeEnabled();
  await compare.click();
  await expect(result).toContainText(/343 ± [1-9].*m\/s/);
  await page.locator('[data-sound-transfer-choice]').selectOption('same');
  await page.locator('[data-sound-transfer-reason]').fill('Em nghĩ tần số giữ nguyên.');
  await page.getByRole('button',{name:'Kiểm tra lựa chọn'}).click();
  await expect(page.locator('[data-sound-transfer-feedback]')).toContainText('Thử lại');
  await page.locator('[data-sound-transfer-choice]').selectOption('high');
  await page.locator('[data-sound-transfer-reason]').fill('Có hai khoảng bằng nửa bước sóng.');
  await page.getByRole('button',{name:'Kiểm tra lựa chọn'}).click();
  await expect(page.locator('[data-sound-transfer-feedback]')).toContainText('cao gấp đôi');
  const file = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Tải CSV' }).click();
  expect((await file).suggestedFilename()).toContain('do-toc-do-truyen-am');
  await page.getByRole('button', { name: 'Bàn thí nghiệm', exact: true }).click();
  await page.locator('[data-sound-more] summary').click();
  await page.locator('[data-sound-frequency]').selectOption('750');
  await page.getByRole('button', { name: 'Sổ đo', exact: true }).click();
  await expect(page.locator('[data-sound-log-title]')).toHaveText(/750.*0\/3/);
  await expect(result).toBeHidden();
});

test('minh họa chỉ đường qua hai đỉnh, không ghi số hộ học sinh', async ({ page }, info) => {
  test.skip(info.project.name !== 'projector-4x3', 'Minh họa ở kích thước máy chiếu.');
  await page.setViewportSize({width:1280,height:720});
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('Dialog fallback')); });
  await page.goto(route);
  await page.locator('[data-lab-project]').click();
  await page.getByRole('button',{name:'Bàn thí nghiệm',exact:true}).click();
  await assemble(page);
  await expect(page.getByText('Không bấm giờ. Ta đo khoảng cách.')).toBeInViewport({ratio:1});
  await expect(page.locator('[data-sound-record]')).toBeInViewport({ratio:1});
  await expect(page.locator('[data-sound-power]')).toBeInViewport({ratio:1});
  await page.clock.install();
  await page.getByRole('button', {name:'Xem minh họa 10 giây'}).click();
  const text = page.locator('[data-sound-demo-status]');
  const a = page.locator('[data-sound-marker-a]');
  const b = page.locator('[data-sound-marker-b]');
  await page.clock.runFor(2800);
  await expect(text).toContainText('Đỉnh 1');
  await expect(a).toHaveAttribute('opacity','1');
  await expect(b).toHaveAttribute('opacity','0');
  await page.clock.runFor(4700);
  await expect(text).toContainText('Đỉnh 2');
  await expect(b).toHaveAttribute('opacity','1');
  await page.clock.runFor(2700);
  await expect(text).toContainText('Bây giờ bật máy phát');
  await expect(page.locator('[data-sound-length]')).toHaveValue('3');
  await expect(page.locator('[data-sound-meter]')).toHaveAttribute('value','0');
  await page.getByRole('button',{name:'Sổ đo',exact:true}).click();
  await expect(page.locator('[data-sound-log-title]')).toContainText('0/3 lượt');
  await expect(page.locator('[data-sound-result]')).toBeHidden();
});

test('thiết kế phương án: xem ảnh, lắp đúng thứ tự và nối đủ dây mới đo', async ({ page }) => {
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(Error('Dialog fallback')); });
  await page.goto(route);
  await page.locator('[data-lab-project]').click();
  await page.getByRole('button',{name:'Bàn thí nghiệm',exact:true}).click();
  await expect(page.getByRole('heading', {name:'Dụng cụ thí nghiệm'})).toBeVisible();
  await expect.poll(() => page.locator('.kit-device img').evaluateAll((images: HTMLImageElement[]) =>
    images.filter(img => img.complete && img.naturalWidth > 0).length)).toBe(6);
  await page.getByRole('button', {name:'Phóng ảnh: Máy phát tần số',exact:true}).click();
  await expect(page.locator('[data-kit-photo]')).toBeVisible();
  await page.getByRole('button',{name:'Đóng ảnh',exact:true}).click();
  await expect(page.locator('[data-kit-photo]')).toBeHidden();
  await expect(page.getByRole('button',{name:'Sổ đo',exact:true})).toBeDisabled();
  await page.locator('[data-kit-go]').click();
  await page.locator('[data-kit-pick=mount]').click();
  await expect(page.locator('[data-kit-status]')).toContainText('Chưa đúng thứ tự');
  await expect(page.locator('[data-kit-finish]')).toBeDisabled();
  await expect(page.locator('[data-sound-power]')).toBeHidden();

  for (const action of ['insert','mount','place']) {
    await page.locator('[data-kit-pick=' + action + ']').press('Enter');
    const target = page.locator('[data-kit-target=' + action + ']');
    await expect(target).toBeFocused();
    await target.press('Enter');
  }
  await expect(page.locator('[data-kit-stage]')).toHaveAttribute('data-mounted','');
  await page.locator('[data-kit-port=gen-r]').click();
  await page.locator('[data-kit-port=sp-b]').click();
  await expect(page.locator('[data-kit-status]')).toContainText('Chưa nối');
  for (const port of ['gen-r','sp-r']) await page.locator('[data-kit-port=' + port + ']').click();
  await expect(page.locator('[data-kit-stage]')).toHaveAttribute('data-red-wired','');
  await expect(page.locator('[data-kit-finish]')).toBeDisabled();
  for (const port of ['gen-b','sp-b']) await page.locator('[data-kit-port=' + port + ']').click();
  await expect(page.locator('[data-kit-stage]')).toHaveAttribute('data-black-wired','');
  await expect(page.locator('[data-kit-finish]')).toBeEnabled();
  await page.locator('[data-kit-finish]').click();
  await expect(page.getByRole('heading',{name:'III. Tiến hành thí nghiệm'})).toBeVisible();
  await expect(page.locator('[data-sound-power]')).toHaveAttribute('aria-pressed','false');
  await page.getByRole('button',{name:'Sổ đo',exact:true}).click();
  await expect(page.getByRole('heading',{name:'IV. Kết quả thí nghiệm và bài học'})).toBeVisible();
});

test('kéo dây xuống, pít-tông đi lên và chỉ ghi khi nhập đúng mép vạch', async ({ page }, info) => {
  test.skip(info.project.name !== 'projector-4x3', 'Kéo dây bằng chuột trên bàn chiếu.');
  await page.setViewportSize({width:1280,height:720});
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(Error('Dialog fallback')); });
  await page.goto(route);
  await page.locator('[data-lab-project]').click();
  await page.getByRole('button',{name:'Bàn thí nghiệm',exact:true}).click();
  await assemble(page);
  const p = page.locator('[data-sound-pull]');
  const piston = page.locator('[data-sound-piston]');
  const handle = page.locator('[data-sound-handle]');
  const d = (await page.locator('[data-sound-scene]').boundingBox())!;
  await page.getByRole('button',{name:'Công tắc nguồn trên máy phát'}).click();
  await expect(page.getByRole('button',{name:'Tắt máy phát'})).toBeVisible();
  const a = (await p.boundingBox())!;
  const x = a.x + a.width / 2, y = a.y + a.height / 2;
  const py = () => piston.getAttribute('transform').then(s => Number(s!.split(' ')[1].slice(0,-1)));
  const hy = () => handle.getAttribute('transform').then(s => Number(s!.match(/ ([0-9.]+)/)![1]));
  const beforeP = await py();
  const beforeH = await hy();
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x, y + d.height * (258 / 360) * (13 / 66), {steps:12});
  await page.mouse.up();
  expect(await py()).toBeLessThan(beforeP);
  expect(await hy()).toBeGreaterThan(beforeH);
  await page.getByRole('button',{name:/Cận thước/}).click();
  await expect(page.locator('[data-sound-ruler-panel]')).toBeVisible();
  const ruler = page.locator('[data-sound-ruler-marks]');
  await expect(ruler).toContainText('16');
  await page.locator('[data-sound-user-reading]').fill('11,0');
  await page.locator('[data-sound-record]').click();
  await expect(page.locator('[data-sound-status]')).toContainText('chưa khớp');
  await page.locator('[data-sound-user-reading]').fill('16,0');
  await page.locator('[data-sound-record]').click();
  await expect(page.locator('[data-sound-record]')).toContainText('thứ hai');
});

test('hoàn tác trả lại từng thao tác lắp, nối dây, chỉnh và ghi số', async ({ page }, info) => {
  test.skip(info.project.name !== 'projector-4x3', 'Chuỗi hoàn tác trên màn chiếu.');
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(Error('Dialog fallback')); });
  await page.goto(route);
  await page.locator('[data-lab-project]').click();
  await page.getByRole('button',{name:'Bàn thí nghiệm',exact:true}).click();
  await page.locator('[data-kit-go]').click();
  const kitUndo = page.locator('[data-kit-undo]');
  const stage = page.locator('[data-kit-stage]');
  await expect(kitUndo).toBeDisabled();
  await page.locator('[data-kit-pick=insert]').click();
  await page.locator('[data-kit-target=insert]').click();
  await expect(stage).toHaveAttribute('data-inserted','');
  await kitUndo.click();
  await expect(stage).not.toHaveAttribute('data-inserted','');

  for (const action of ['insert','mount','place']) {
    await page.locator('[data-kit-pick=' + action + ']').click();
    await page.locator('[data-kit-target=' + action + ']').click();
  }
  await page.locator('[data-kit-port-list] summary').click();
  for (const port of ['gen-r','sp-r','gen-b','sp-b']) await page.locator('[data-kit-port-alt=' + port + ']').click();
  await expect(page.locator('[data-kit-finish]')).toBeEnabled();
  await kitUndo.click();
  await expect(stage).toHaveAttribute('data-red-wired','');
  await expect(stage).not.toHaveAttribute('data-black-wired','');
  await expect(page.locator('[data-kit-finish]')).toBeDisabled();
  for (const port of ['gen-b','sp-b']) await page.locator('[data-kit-port-alt=' + port + ']').click();
  await page.locator('[data-kit-finish]').click();

  const slider = page.locator('[data-sound-length]');
  const undo = page.locator('[data-sound-practice] [data-sound-undo]');
  await page.locator('[data-sound-step-cm="1"]').click();
  await expect(slider).toHaveValue('4');
  await undo.click();
  await expect(slider).toHaveValue('3');

  await page.locator('[data-sound-power]').click();
  await page.locator('.sound-motion-alt summary').click();
  await slider.fill('16.0');
  const field = page.locator('[data-sound-user-reading]');
  await field.fill('16,0');
  await field.press('Enter');
  await expect(page.locator('[data-sound-record]')).toContainText('thứ hai');
  await undo.click();
  await expect(page.locator('[data-sound-record]')).toContainText('thứ nhất');
  await expect(field).toHaveValue('16,0');
});

test('Chiếu lớp mở bằng dự đoán, chuyển màn và thoát vẫn giữ lựa chọn lớp', async ({ page }, info) => {
  test.skip(info.project.name !== 'projector-4x3', 'Bố cục và điều phối trên máy chiếu.');
  await page.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(Error('Dialog fallback')); });
  await page.goto(route);
  await page.clock.install();
  await page.locator('[data-lab-project]').click();
  const lead = page.locator('[data-lab-projection] [data-sound-challenge]');
  await expect(lead).toBeVisible();
  const pull = lead.getByRole('button',{name:'Kéo thử lần đầu'});
  await expect(pull).toBeInViewport({ratio:1});
  await expect(page.locator('[data-kit-go]')).toBeHidden();
  await pull.click();
  await page.clock.runFor(2300);
  const next = lead.getByRole('button',{name:'Kéo tiếp để kiểm chứng'});
  await expect(next).toBeDisabled();
  await lead.getByRole('radio',{name:'Âm sẽ nhỏ dần'}).check();
  await lead.locator('[data-challenge-reason]').fill('Em nghĩ càng xa loa thì càng nhỏ.');
  await next.click();
  await page.clock.runFor(4800);
  await expect(lead.locator('[data-challenge-status]')).toContainText('lần hai');
  await lead.getByRole('link',{name:/Vào bài thực hành/}).click();
  await expect(page.locator('[data-kit-go]')).toBeVisible();
  await page.getByRole('button',{name:'Dùng bộ đã lắp'}).click();
  await expect(page.locator('[data-sound-practice]')).toBeVisible();
  await expect(page.locator('[data-sound-power]')).toHaveAttribute('aria-pressed','false');
  await page.getByRole('button',{name:'Khởi động',exact:true}).click();
  await expect(lead.getByRole('radio',{name:'Âm sẽ nhỏ dần'})).toBeChecked();
  await expect(lead.locator('[data-challenge-reason]')).toHaveValue('Em nghĩ càng xa loa thì càng nhỏ.');
  await page.getByRole('button',{name:/Thoát chiếu/}).click();
  await expect(page.locator('article > [data-sound-challenge]')).toBeVisible();
  await expect(page.getByRole('radio',{name:'Âm sẽ nhỏ dần'})).toBeChecked();
});
