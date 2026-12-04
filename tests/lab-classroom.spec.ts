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

test('Thu khí: bàn phím theo được lượt đo từ lúc chạy đến lúc ghi sổ', async ({ page }) => {
  await prepare(page, 'toc-do-phan-ung');
  await page.locator('[data-rate-sample=B]').press('Enter');
  await page.locator('[data-rate-tool=seal]').press('Enter');
  for (const target of ['[data-rate-target=seal]', '[data-rate-tool=tube]', '[data-rate-target=tube]', '[data-rate-tool=dose]']) {
    await expect(page.locator(target)).toBeFocused();
    await page.keyboard.press('Enter');
  }
  const status = page.locator('[data-rate-status]');
  const zoom = page.locator('[data-rate-tool=zoom]');
  await expect(status).toBeFocused();
  await expect(status).toContainText('Đồng hồ đang chạy');
  await expect(zoom).toBeFocused({ timeout: 8_000 });
  await page.keyboard.press('Enter');
  await expect(zoom).toHaveAttribute('aria-expanded', 'true');
  const volume = page.locator('[data-rate-ml]');
  const seconds = page.locator('[data-rate-seconds]');
  await volume.fill('11');
  await seconds.fill('28');
  await seconds.press('Enter');
  await expect(status).toContainText('Vạch chưa đúng');
  await expect(volume).toBeFocused();
  await volume.fill('12');
  await volume.press('Enter');
  await expect(status).toContainText('Thời gian chưa đúng');
  await expect(seconds).toBeFocused();
  await seconds.fill('29');
  await seconds.press('Enter');
  await expect(status).toContainText('Đã ghi số đo mẫu B');
  await expect(status).toBeFocused();
  await page.getByRole('button', { name: 'Làm lại lượt này', exact: true }).press('Enter');
  await expect(page.locator('[data-rate-tool=seal]')).toBeFocused();
  await expect(page.locator('[data-rate-read]')).toBeHidden();
});

test('pH: giữ mẫu và que đã nhúng khi mở câu hỏi', async ({ page }) => {
  await prepare(page, 'thu-ph');
  await page.locator('[data-ph-sample]').selectOption('lemon');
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

test('pH: tiêu điểm theo que chỉ thị và giữ nguyên nếu đã chuyển màn', async ({ page }) => {
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await prepare(page, 'thu-ph');
  await page.locator('[data-ph-sample]').selectOption('lemon');
  const dryPaper = page.locator('[data-ph-source=cup]');
  const wetPaper = page.locator('[data-ph-source=card]');
  const status = page.locator('[data-ph-status]');
  await dryPaper.press('Enter');
  await page.keyboard.press('Enter');
  await expect(status).toBeFocused();
  await page.clock.fastForward(680);
  await expect(wetPaper).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  const reading = page.locator('[data-ph-read] input[value="2"]');
  await expect(reading).toBeFocused();
  const wrongReading = page.locator('[data-ph-read] input[value="4"]');
  const group = page.locator('[data-ph-group]');
  const submit = page.locator('[data-ph-read] button');
  await wrongReading.check();
  await group.selectOption('Base');
  await submit.press('Enter');
  await expect(status).toContainText('Màu chưa khớp');
  await expect(wrongReading).toBeFocused();
  await reading.focus();
  await page.keyboard.press('Space');
  await submit.press('Enter');
  await expect(status).toContainText('Đọc đúng vạch');
  await expect(group).toBeFocused();
  await group.selectOption('Acid');
  await submit.press('Enter');
  await expect(status).toContainText('Đã ghi vào sổ đo');
  await expect(status).toBeFocused();

  await page.locator('[data-ph-retry]').press('Enter');
  await expect(dryPaper).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  const questions = page.getByRole('button', { name: 'Hỏi lớp', exact: true });
  await questions.press('Enter');
  await page.clock.fastForward(680);
  await expect(questions).toBeFocused();
  await page.getByRole('button', { name: 'Bàn thí nghiệm', exact: true }).click();
  await expect(wetPaper).toBeVisible();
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
