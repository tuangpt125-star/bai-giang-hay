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
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('Fullscreen unavailable in this test'));
  });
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

async function finish(page: Page, record: string) {
  const notebook = page.getByRole('button', { name: 'Sổ đo', exact: true });
  await notebook.click();
  await expect(page.locator('[data-lab-notebook] table')).toContainText(record);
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
  await finish(page, '29');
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
  await finish(page, 'Nước chanh');
});

test('Đòn bẩy: giữ lực đã chọn và sổ đo khi đổi màn', async ({ page }) => {
  await prepare(page, 'don-bay');
  await page.locator('[data-lever-level="9"]').click();
  await ask(page, 1);
  await closeup(page);
  await expect(page.locator('[data-lever-trial]')).toContainText('cân bằng');
  await page.locator('[data-lever-log]').click();
  await finish(page, 'Cân bằng');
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
