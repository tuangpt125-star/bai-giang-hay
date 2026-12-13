import { expect, test, type Page } from '@playwright/test';

const base = (process.env.ASTRO_BASE ?? '').replace(/^\/+|\/+$/g, '');
const room = (base ? '/' + base : '') + '/phong-thi-nghiem/';
const discussion = '[data-lab-classroom]';

async function ask(page: Page, stage: number) {
  await page.getByRole('button', { name: 'Hỏi lớp', exact: true }).click();
  await expect(page.locator('[data-lab-ui]')).toBeHidden();
  const phase = page.locator(`[data-lab-classroom-stage="${stage}"]`);
  await phase.click();
  await expect(phase).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-lab-classroom-question]:visible')).toHaveCount(1);
  await expect(page.locator(`[data-lab-classroom-question="${stage}"]`)).toBeVisible();
  expect(await page.locator('[data-lab-projection-shell]').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
}

async function prepare(page: Page, slug: string) {
  // Deterministically exercise the viewport dialog when the browser rejects native fullscreen.
  await page.addInitScript((blockClipboard) => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('Fullscreen unavailable in this test'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      async writeText(value: string) {
        if (blockClipboard) throw new Error('Clipboard permission unavailable in this test');
        document.documentElement.dataset.clipboardForTest = value;
      },
    } });
  }, slug === 'thu-ph');
  await page.goto(room + slug + '/');
  await page.locator('[data-lab-project]').click();
  await expect(page.locator('[data-lab-projection]')).toBeVisible();
  await ask(page, 0);
  await page.getByRole('button', { name: 'Bàn thí nghiệm', exact: true }).click();
}

async function closeup(page: Page) {
  await page.getByRole('button', { name: 'Cận cảnh', exact: true }).click();
  await expect(page.locator(discussion)).toBeHidden();
  await expect(page.locator('[data-lab-ui]')).toBeVisible();
}

async function finish(page: Page, record: string, snippet: string, blocked = false) {
  const notebook = page.getByRole('button', { name: 'Sổ đo', exact: true });
  await notebook.click();
  await expect(page.locator('[data-lab-notebook] table')).toContainText(record);
  const copy = page.getByRole('button', { name: 'Sao chép số liệu', exact: true });
  await copy.click();
  if (blocked) {
    const text = page.locator('[data-lab-copy-text]');
    await expect(text).toBeVisible();
    await expect(text).toHaveValue(snippet);
    await expect(text).toBeFocused();
  } else {
    await expect(page.locator('[data-lab-copy-status]')).toContainText('Đã sao chép 1 dòng');
    await expect(page.locator('html')).toHaveAttribute('data-clipboard-for-test', snippet);
  }
  expect(snippet).not.toContain('Chưa ghi');
  await ask(page, 2);
  await notebook.click();
  await expect(page.locator('[data-lab-notebook] table')).toContainText(record);
  await ask(page, 1);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-lab-projection]')).toBeHidden();
  await expect(page.locator('[data-lab-project]')).toBeFocused();
  await expect(page.locator('[data-lab-ui-home] [data-lab-ui]')).toBeVisible();
}

test('Thu khí: không mất lượt đo khi đang chạy và chuyển sang câu hỏi', async ({ page }) => {
  await prepare(page, 'toc-do-phan-ung');
  await page.locator('[data-rate-sample=B]').click();
  for (const part of ['seal', 'tube']) {
    await page.locator(`[data-rate-tool=${part}]`).click();
    await page.locator(`[data-rate-target=${part}]`).click();
  }
  await page.locator('[data-rate-tool=dose]').click();
  await ask(page, 1);
  await closeup(page);
  await expect(page.locator('[data-rate-read]')).toBeVisible({ timeout: 8_000 });
  await page.locator('[data-rate-ml]').fill('12');
  await page.locator('[data-rate-seconds]').fill('29');
  await page.locator('[data-rate-read] button').click();
  await finish(page, '29', 'Yếu tố\tMẫu\tĐiều kiện\tThời gian\nNồng độ\tB\tNồng độ acid cao hơn\t29 giây');
  await page.locator('[data-rate-factor]').selectOption('temperature');
  await expect(page.locator('[data-lab-copy-button]')).toBeDisabled();
  await expect(page.locator('[data-rate-export]')).toBeEnabled();
});

test('pH: giữ mẫu và que đã nhúng khi mở câu hỏi', async ({ page }) => {
  await prepare(page, 'thu-ph');
  await page.locator('.ph-sample-card').filter({ hasText: 'Nước chanh' }).click();
  await page.locator('[data-ph-source=cup]').click();
  await page.locator('[data-ph-target=cup]').click();
  await ask(page, 1);
  await closeup(page);
  await page.locator('[data-ph-source=card]').click();
  await page.locator('[data-ph-target=card]').click();
  await page.locator('[data-ph-read] input[value="2"]').check();
  await page.locator('[data-ph-group]').selectOption('Acid');
  await page.locator('[data-ph-read] button').click();
  await finish(page, 'Nước chanh', 'Mẫu\tpH gần đúng\tMôi trường\nNước chanh\t2\tAcid', true);
});

test('Đòn bẩy: giữ lực đã chọn và sổ đo khi đổi màn', async ({ page }) => {
  await prepare(page, 'don-bay');
  await page.locator('[data-lever-level="9"]').click();
  await ask(page, 1);
  await closeup(page);
  await expect(page.locator('[data-lever-trial]')).toContainText('cân bằng');
  await page.locator('[data-lever-log]').click();
  await finish(page, 'Cân bằng', 'Tải (N)\tTải cách O (cm)\tLực tay (N)\tTay cách O (cm)\tXu hướng từ ngang\n18\t20\t9\t40\tCân bằng');
  await page.reload();
  await expect(page.locator('[data-lab-copy-button]')).toBeEnabled();
});

test('Bộ in chỉ hiện trạm đã chọn và không trộn đáp án vào phiếu học sinh', async ({ page }) => {
  await page.goto(room + 'giao-vien/');
  await page.getByRole('link', { name: 'In cả bộ phiếu học sinh' }).click();
  await page.getByRole('button', { name: 'Bỏ chọn', exact: true }).click();
  await expect(page.locator('[data-packet-print]')).toBeDisabled();
  await page.locator('[data-packet-pick][value=ph]').check();
  await expect(page.locator('[data-packet-page]:visible')).toHaveCount(1);
  await expect(page.locator('[data-packet-page=ph]')).toBeVisible();
  expect(await page.content()).not.toContain('Gợi ý chấm theo thang 10');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('[data-packet-page]:visible')).toHaveCount(1);
  await expect(page.locator('.packet-controls')).toBeHidden();
});

for (const size of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }]) {
  test(`pH: màn so màu lọt màn chiếu ${size.width}×${size.height}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'projector-4x3', 'Kiểm tra hai tỉ lệ máy chiếu trên Chromium.');
    await page.setViewportSize(size);
    await prepare(page, 'thu-ph');
    await page.locator('.ph-sample-card').filter({ hasText: 'Dung dịch baking soda' }).click();
    await closeup(page);
    await page.locator('[data-ph-source=cup]').click();
    await page.locator('[data-ph-target=cup]').click();
    await page.locator('[data-ph-source=card]').click();
    await page.locator('[data-ph-target=card]').click();

    const tray = page.locator('[data-ph-read]');
    const strip = tray.locator('.ph-comparison-strip');
    const select = page.locator('[data-ph-group]');
    const submit = tray.getByRole('button', { name: 'Ghi vào sổ đo' });
    await expect(page.locator('[data-ph-stage]')).toBeHidden();
    await expect(tray.locator('[data-ph-color]')).toBeHidden();
    await expect(strip).toBeInViewport({ ratio: 1 });
    await expect(tray.locator('.ph-reference')).toBeInViewport({ ratio: 1 });
    await expect(select).toBeInViewport({ ratio: 1 });
    await expect(submit).toBeInViewport({ ratio: 1 });
    expect(await page.locator('[data-lab-projection-shell]').evaluate((el) => el.scrollTop)).toBe(0);
    await tray.getByText('Hỗ trợ đọc màu').click();
    await expect(tray.locator('[data-ph-color]')).toHaveText('Xanh lục lam');
    await tray.getByText('Hỗ trợ đọc màu').click();

    await tray.locator('input[value="7"]').check();
    await select.selectOption('Trung tính');
    await submit.click();
    await expect(page.locator('[data-ph-status]')).toContainText('Màu chưa khớp');
    await tray.locator('input[value="8"]').check();
    await select.selectOption('Base');
    await submit.click();
    await page.getByRole('button', { name: 'Sổ đo', exact: true }).click();
    await expect(page.locator('[data-lab-observed]')).toHaveText(/Dung dịch baking soda\s*8\s*Base/);
  });
}

test('pH: ảnh khay mẫu tải đủ, chọn bằng chuột và bàn phím', async ({ page }) => {
  await prepare(page, 'thu-ph');
  const cards = page.locator('.ph-sample-card');
  await expect(cards).toHaveCount(4);
  await expect.poll(() => cards.locator('img').evaluateAll((images: HTMLImageElement[]) =>
    images.filter((image) => image.complete && image.naturalWidth > 0).length)).toBe(4);
  await expect(page.locator('[data-ph-stage]')).toBeHidden();

  const water = page.getByRole('radio', { name: 'Nước tinh khiết', exact: true });
  await water.focus();
  await page.keyboard.press('Space');
  await expect(water).toBeChecked();
  await expect(page.locator('[data-ph-stage]')).toBeVisible();
  await expect(page.locator('[data-ph-active]')).toContainText('Nước tinh khiết');
  await expect(page.locator('[data-ph-beaker]')).toHaveAttribute('href', /ph-samples\/beaker\.webp$/);

  await cards.filter({ hasText: 'Nước chanh' }).click();
  await expect(page.getByRole('radio', { name: 'Nước chanh', exact: true })).toBeChecked();
  await expect(water).not.toBeChecked();
  await expect(page.locator('[data-ph-active]')).toContainText('Nước chanh');
});

test('pH: tay cầm que theo chuột, nhúng rồi nhấc trước khi so màu', async ({ page }, info) => {
  test.skip(info.project.name !== 'projector-4x3', 'Luồng chuột trên màn chiếu.');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await prepare(page, 'thu-ph');
  await page.locator('.ph-sample-card').filter({ hasText: 'Nước chanh' }).click();
  await closeup(page);
  const scene = page.locator('[data-ph-stage]');
  const glove = page.locator('[data-ph-hand]');
  const draw = page.locator('[data-ph-drawing]');
  const grip = page.getByRole('button', { name: 'Dùng tay cầm que' });
  const paper = page.getByRole('button', { name: 'Cầm giấy mới từ hộp' });
  await grip.click();
  await expect(grip).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-ph-status]')).toContainText('Bấm vào hộp');
  await paper.click();
  await expect(scene).toHaveAttribute('data-hand-active', '');
  const firstGrip = await glove.getAttribute('transform');
  const bounds = (await draw.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width * .58, bounds.y + bounds.height * .64, { steps: 5 });
  await expect(glove).not.toHaveAttribute('transform', firstGrip!);
  await expect(page.locator('[data-ph-tip]')).toHaveAttribute('fill', '#e5d99c');
  await page.getByRole('button', { name: 'Nhúng đầu giấy vào mẫu trong cốc' }).click();
  await expect(scene).toHaveAttribute('data-phase', 'wet');
  await expect(page.locator('[data-ph-tip]')).not.toHaveAttribute('fill', '#e5d99c');

  // Focus and keyboard activation do not move the virtual hand before the action.
  await page.getByRole('button', { name: 'Nhấc giấy đã nhúng khỏi cốc' }).press('Enter');
  await page.getByRole('button', { name: 'Đặt giấy cạnh bảng màu' }).press('Enter');
  await expect(scene).toHaveAttribute('data-phase', 'lifting');
  await expect(page.locator('[data-ph-read]')).toBeVisible();
  await expect(scene).toHaveAttribute('data-phase', 'ready');
  await expect(page.locator('[data-ph-color]')).toBeHidden();
});

test('pH: kéo thử sai vị trí không đổi màu, kéo đúng mới nhúng', async ({ page }, info) => {
  test.skip(info.project.name !== 'projector-4x3', 'Luồng kéo chuột trên màn chiếu.');
  await prepare(page, 'thu-ph');
  await page.locator('.ph-sample-card').filter({ hasText: 'Nước tinh khiết' }).click();
  await closeup(page);
  const stage = page.locator('[data-ph-stage]');
  const source = page.locator('[data-ph-source=cup]');
  async function dragTo(x: number, y: number) {
    const box = (await source.boundingBox())!;
    const drawing = (await page.locator('[data-ph-drawing]').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(drawing.x + drawing.width * x, drawing.y + drawing.height * y, {steps: 10});
    await page.mouse.up();
  }
  await dragTo(.43, .33);
  await expect(stage).toHaveAttribute('data-phase','selected');
  await expect(page.locator('[data-ph-tip]')).toHaveAttribute('fill','#e5d99c');
  await expect(page.locator('[data-ph-status]')).toContainText('Giấy chưa chạm mẫu');
  await dragTo(327 / 460, 155 / 239);
  await expect(stage).toHaveAttribute('data-phase','wet');
});
