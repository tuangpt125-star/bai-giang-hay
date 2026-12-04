import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const basePath = (process.env.ASTRO_BASE ?? '').replace(/^\/+|\/+$/g, '');
const prefix = basePath ? '/' + basePath : '';
const dist = resolve('dist');
const entries = JSON.parse(readFileSync(
  new URL('../src/materials/lessons.json', import.meta.url), 'utf8',
));
const reviews = JSON.parse(readFileSync(new URL('../src/materials/chemistry-reviews.json', import.meta.url), 'utf8'));
const readPage = (route) => readFileSync(resolve(dist, route, 'index.html'), 'utf8');
const hrefs = (html, requireDownload = false) => new Set(
  (html.match(/<a\b[^>]*>/gi) ?? [])
    .filter((tag) => !requireDownload || /\sdownload(?:\s|=|>)/i.test(tag))
    .map((tag) => tag.match(/\shref=(?:"([^"]+)"|'([^']+)')/i))
    .filter(Boolean)
    .map((href) => href[1] ?? href[2]),
);

assert(entries.length > 0, 'Kho tài liệu không có bài nào.');
const catalogue = readPage('tai-lieu');
const indexDownloads = hrefs(catalogue, true);
const indexLinks = hrefs(catalogue);
assert(hrefs(readPage('soan-bai')).has(prefix + '/tai-lieu/'),
  'Soạn bài thiếu liên kết đến kho tài liệu.');
const seen = new Set();
for (const { series, grade, book, slug, slides, worksheet, studentWorksheet } of entries) {
  const lessonRoute = [series, 'lop-' + grade, book, slug].join('/');
  assert(!seen.has(lessonRoute), 'Bài có hai mục tài liệu trùng nhau: ' + lessonRoute);
  seen.add(lessonRoute);
  assert(indexLinks.has(prefix + '/' + lessonRoute + '/'), 'Kho thiếu liên kết bài: ' + lessonRoute);
  const lessonDownloads = hrefs(readPage(lessonRoute), true);

  const paths = [slides, worksheet];
  if (studentWorksheet) paths.push(studentWorksheet);
  assert.equal(new Set(paths).size, paths.length, 'Có nhiều liên kết trỏ về cùng một PDF: ' + lessonRoute);
  for (const path of paths) {
    assert(/^tai-lieu\/[a-z0-9-]+\/[a-z0-9-]+\.pdf$/.test(path), 'Đường dẫn PDF sai: ' + path);
    const href = prefix + '/' + path;
    assert(indexDownloads.has(href), 'Kho tài liệu thiếu liên kết tải PDF: ' + href);
    assert(lessonDownloads.has(href), 'Trang bài thiếu liên kết tải PDF: ' + href);
    const pdf = readFileSync(resolve(dist, path));
    assert(pdf.subarray(0, 5).toString() === '%PDF-' &&
      pdf.subarray(-64).toString().trimEnd().endsWith('%%EOF'),
    'Tệp PDF không hợp lệ hoặc bị cắt: ' + path);
  }
}
assert(reviews.length > 0, 'Thiếu danh mục PDF ôn tập Hóa 8.');
const reviewPaths = new Set();
for (const { title, worksheet, answer } of reviews) {
  assert(title, 'Thiếu tên bộ ôn tập.');
  assert.notEqual(worksheet, answer, 'Đề và đáp án phải tách tệp: ' + title);
  for (const path of [worksheet, answer]) {
    assert(/^tai-lieu\/on-tap-hoa-8\/[a-z0-9-]+\.pdf$/.test(path), 'Đường dẫn PDF ôn tập không hợp lệ: ' + path);
    assert(!reviewPaths.has(path), 'PDF ôn tập lặp lại: ' + path);
    reviewPaths.add(path);
    assert(indexDownloads.has(prefix + '/' + path), 'Kho thiếu liên kết tải PDF ôn tập: ' + path);
    const pdf = readFileSync(resolve(dist, path));
    assert(pdf.subarray(0, 5).toString() === '%PDF-' &&
      pdf.subarray(-64).toString().trimEnd().endsWith('%%EOF'), 'PDF ôn tập không hợp lệ: ' + path);
  }
}
console.log('Đã kiểm tra PDF của ' + entries.length + ' bài và ' + reviewPaths.size + ' PDF ôn tập.');
