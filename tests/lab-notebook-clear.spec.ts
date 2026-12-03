import { expect, test } from '@playwright/test';

const base = (process.env.ASTRO_BASE ?? '').replace(/^\/+|\/+$/g, '');
const path = (base ? '/' + base : '') + '/phong-thi-nghiem/don-bay/';

test('Xóa sổ Đòn bẩy cần xác nhận và không xóa dữ liệu trạm khác', async ({ page }) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('Fullscreen unavailable in this test'));
  });
  await page.goto(path);
  const storage = {
    ph: 'bai-giang-hay:lab:v1:ph',
    rate: 'bai-giang-hay:lab:v1:rate',
  };
  const fixtures = { ph: { lemon: 2 }, rate: { marker: 'unchanged' } };
  await page.evaluate(({ storage, fixtures }) => {
    for (const key of ['ph', 'rate'] as const) {
      sessionStorage.setItem(storage[key], JSON.stringify(fixtures[key]));
    }
  }, { storage, fixtures });

  const rows = page.locator('[data-lever-records] tr');
  const clear = page.getByRole('button', { name: 'Xóa sổ đo…', exact: true });
  const keep = page.getByRole('button', { name: 'Giữ số đo', exact: true });
  const confirm = page.getByRole('button', { name: 'Xóa số đo Đòn bẩy', exact: true });
  const notice = page.locator('[data-lever-count]');
  const projection = page.locator('[data-lab-projection]');
  const notebook = page.getByRole('button', { name: 'Sổ đo', exact: true });
  await expect(clear).toBeDisabled();
  await page.locator('[data-lab-project]').click();
  await page.getByRole('button', { name: 'Cận cảnh', exact: true }).click();
  for (const force of [9, 12]) {
    await page.locator(`[data-lever-level="${force}"]`).click();
    await page.locator('[data-lever-log]').click();
  }
  await notebook.click();
  await expect(rows).toHaveCount(2);
  await clear.click();
  await expect(keep).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(projection).toBeVisible();
  await expect(confirm).toBeHidden();
  await expect(clear).toBeFocused();
  await expect(rows).toHaveCount(2);
  await clear.click();
  await page.getByRole('button', { name: 'Cận cảnh', exact: true }).click();
  await notebook.click();
  await expect(confirm).toBeHidden();
  await expect(rows).toHaveCount(2);
  await clear.click();
  await keep.click();
  await expect(rows).toHaveCount(2);
  await clear.click();
  await confirm.click();
  await expect(rows).toHaveCount(0);
  await expect(notice).toHaveText('Chưa ghi lượt nào.');
  await expect(notice).toBeFocused();
  await expect(clear).toBeDisabled();
  await expect(page.locator('[data-lever-export]')).toBeDisabled();
  await expect(page.locator('[data-lab-copy-button]')).toBeDisabled();

  await page.getByRole('button', { name: 'Cận cảnh', exact: true }).click();
  await expect(page.locator('[data-lever-level="12"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-lab-project-close]').click();
  await page.reload();
  await expect(rows).toHaveCount(0);
  const after = await page.evaluate((keys) => ({
    ph: JSON.parse(sessionStorage.getItem(keys.ph) ?? 'null'),
    rate: JSON.parse(sessionStorage.getItem(keys.rate) ?? 'null'),
  }), storage);
  expect(after).toEqual(fixtures);
});

for (const station of [
  { slug: 'thu-ph', key: 'ph', entry: { lemon: 2 }, row: 'Nước chanh', confirm: 'Xóa số đo pH' },
  { slug: 'toc-do-phan-ung', key: 'rate', entry: { concentration: { B: 29 } }, row: '29 giây', confirm: 'Xóa số đo tốc độ' },
] as const) {
  test(`Esc chỉ đóng xác nhận xóa sổ của trạm ${station.slug}`, async ({ page }) => {
    await page.addInitScript(({ key, entry }) => {
      Element.prototype.requestFullscreen = () => Promise.reject(new Error('Fullscreen unavailable in this test'));
      sessionStorage.setItem('bai-giang-hay:lab:v1:' + key, JSON.stringify(entry));
    }, station);
    await page.goto(path.replace('don-bay/', station.slug + '/'));
    await page.locator('[data-lab-project]').click();
    await page.getByRole('button', { name: 'Sổ đo', exact: true }).click();
    const clear = page.getByRole('button', { name: 'Xóa sổ đo…', exact: true });
    const erase = page.getByRole('button', { name: station.confirm, exact: true });
    await expect(page.locator('tr[data-lab-observed]')).toContainText(station.row);
    await clear.click();
    await expect(page.getByRole('button', { name: 'Giữ lại', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-lab-projection]')).toBeVisible();
    await expect(erase).toBeHidden();
    await expect(clear).toBeFocused();
    await expect(page.locator('tr[data-lab-observed]')).toContainText(station.row);
    await clear.click();
    await page.getByRole('button', { name: 'Hỏi lớp', exact: true }).click();
    await page.getByRole('button', { name: 'Sổ đo', exact: true }).click();
    await expect(erase).toBeHidden();
    await expect(page.locator('tr[data-lab-observed]')).toContainText(station.row);
  });
}
