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

test('các trạm báo rõ khi không lưu được thay đổi của sổ đo', async ({ page }) => {
  const stations = [
    { slug: 'don-bay', key: 'lever', entry: { rows: [{ load: 18, loadArm: 20, force: 9, forceArm: 40 }] }, confirm: 'Xóa số đo Đòn bẩy' },
    { slug: 'thu-ph', key: 'ph', entry: { lemon: 2 }, confirm: 'Xóa số đo pH' },
    { slug: 'toc-do-phan-ung', key: 'rate', entry: { concentration: { B: 29 } }, confirm: 'Xóa số đo tốc độ' },
  ];
  await page.addInitScript((fixtures) => {
    const prefix = 'bai-giang-hay:lab:v1:';
    for (const { key, entry } of fixtures) {
      sessionStorage.setItem(prefix + key, JSON.stringify(entry));
    }
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith(prefix)) throw new DOMException('Không đủ dung lượng', 'QuotaExceededError');
      write.call(this, key, value);
    };
  }, stations);
  for (const station of stations) {
    await page.goto(path.replace('don-bay/', station.slug + '/'));
    const rows = page.locator('tr[data-lab-observed]');
    await expect(rows).toHaveCount(1);
    await page.getByRole('button', { name: 'Xóa sổ đo…', exact: true }).click();
    await page.getByRole('button', { name: station.confirm, exact: true }).click();
    await expect(rows).toHaveCount(0);
    const status = page.locator('[data-lab-save-status]');
    await expect(status).toHaveText('Trình duyệt chưa lưu được thay đổi của sổ đo.');
    await expect(status).toBeVisible();
    const stored = await page.evaluate((key) => sessionStorage.getItem('bai-giang-hay:lab:v1:' + key), station.key);
    expect(JSON.parse(stored!)).toEqual(station.entry);
  }
});

test('sao chép số liệu thất bại không lấy lại tiêu điểm đã rời nút', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('bai-giang-hay:lab:v1:ph', JSON.stringify({ lemon: 2 }));
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: () => new Promise((_resolve, reject) => {
        document.addEventListener('test-reject-clipboard', () => reject(new Error('Clipboard rejected')), { once: true });
      }),
    } });
  });
  await page.goto(path.replace('don-bay/', 'thu-ph/'));
  const copy = page.getByRole('button', { name: 'Sao chép số liệu', exact: true });
  const download = page.getByRole('button', { name: 'Tải CSV', exact: true });
  await copy.press('Enter');
  await page.keyboard.press('Tab');
  await expect(download).toBeFocused();
  await page.evaluate(() => document.dispatchEvent(new Event('test-reject-clipboard')));
  await expect(page.locator('[data-lab-copy-text]')).toHaveValue('Mẫu\tpH gần đúng\tMôi trường\nNước chanh\t2\tAcid');
  await expect(download).toBeFocused();
});

test('Sổ Đòn bẩy 20 lượt vẫn thấy nút và giữ tiêu đề cột khi cuộn trong Chiếu lớp', async ({ page }) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('Fullscreen unavailable in this test'));
    const rows = Array.from({ length: 20 }, (_, i) => ({ load: 18, loadArm: 20, force: 6 + i, forceArm: 40 }));
    sessionStorage.setItem('bai-giang-hay:lab:v1:lever', JSON.stringify({ rows }));
  });
  await page.goto(path);
  await page.locator('[data-lab-project]').click();
  await page.getByRole('button', { name: 'Sổ đo', exact: true }).click();
  const region = page.getByRole('region', { name: 'Cuộn bảng kết quả' });
  const save = page.getByRole('button', { name: 'Tải CSV', exact: true });
  const copy = page.getByRole('button', { name: 'Sao chép số liệu', exact: true });
  const rows = page.locator('[data-lever-records] tr');
  const heading = region.getByRole('columnheader').first();
  await expect(rows).toHaveCount(20);
  expect(await region.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  await expect(save).toBeInViewport({ ratio: 1 });
  await expect(copy).toBeInViewport({ ratio: 1 });

  await region.focus();
  await region.press('End');
  await expect.poll(() => region.evaluate((el) => el.scrollTop)).toBeGreaterThan(50);
  await expect(rows.last()).toBeInViewport();
  await expect(heading).toBeInViewport({ ratio: .9 });
  await expect(save).toBeInViewport({ ratio: 1 });
  await expect(copy).toBeInViewport({ ratio: 1 });

  await page.getByRole('button', { name: 'Cận cảnh', exact: true }).click();
  await page.locator('[data-lever-level="9"]').click();
  await page.locator('[data-lever-log]').click();
  await expect(page.locator('[data-lever-log-message]')).toContainText('Lượt cũ nhất đã được thay');
  await page.getByRole('button', { name: 'Sổ đo', exact: true }).click();
  await expect(rows).toHaveCount(20);
  await expect(rows.first().getByRole('cell').nth(2)).toHaveText('7');
  await expect(rows.last().getByRole('cell').nth(2)).toHaveText('9');
});

test('Sổ Đòn bẩy ghi được mức đối chứng 0 N khi có tải', async ({ page }) => {
  await page.goto(path);
  const log = page.getByRole('button', { name: 'Ghi lượt đang thử' });
  await expect(log).toBeDisabled();
  await page.getByText('Đổi cách bố trí, tải và lực thử', { exact: true }).click();
  const force = page.getByRole('spinbutton', { name: 'Lực tay muốn thử (N)', exact: true });
  await force.fill('0');
  await force.press('Enter');
  await expect(log).toBeEnabled();
  await log.click();
  const recorded = page.locator('[data-lever-records] tr');
  await expect(recorded.getByRole('cell')).toHaveText(['18', '20', '0', '40', 'Đầu treo tải hạ']);
  await page.getByRole('button', { name: 'Nhả lực tay', exact: true }).click();
  await expect(log).toBeDisabled();
  await page.reload();
  await expect(recorded.getByRole('cell').nth(2)).toHaveText('0');
});
