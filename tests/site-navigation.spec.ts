import { expect, test } from '@playwright/test';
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

test('ảnh đang xử lí được lưu vào đúng slide khi chuyển sang slide khác', async ({ page }) => {
  await page.addInitScript(() => {
    window.Image = class extends Image {
      set src(url: string) {
        window.addEventListener('test-release-image', () => { super.src = url; }, { once: true });
      }
    };
  });
  await page.goto(`${prefix}soan-bai/`);
  const slides = page.getByRole('navigation', { name: 'Chọn phần soạn' });
  const first = slides.getByRole('button', { name: 'Slide 1', exact: true });
  const second = slides.getByRole('button', { name: 'Slide 2', exact: true });
  const image = page.locator('[data-preview] [data-output-image]');
  await page.getByLabel('Thêm ảnh minh họa').setInputFiles({
    name: 'slide.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFioAAAAASUVORK5CYII=', 'base64'),
  });
  await expect(page.locator('[data-file-status]')).toHaveText('Đang xử lí ảnh…');
  await second.click();
  await page.evaluate(() => window.dispatchEvent(new Event('test-release-image')));
  await expect(page.locator('[data-save-status]')).toHaveText('Đã lưu trên trình duyệt này.');
  await expect(image).toBeHidden();
  await first.click();
  await expect(image).toBeVisible();
  await page.reload();
  await expect(image).toBeVisible();
});
