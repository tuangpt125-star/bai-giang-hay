import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const basePath = (process.env.ASTRO_BASE ?? '').replace(/^\/+|\/+$/g, '');
const prefix = basePath ? '/' + basePath : '';
const assets = 'tai-lieu/hoa-8-bai-5';
const lesson = 'ket-noi-tri-thuc/lop-8/khoa-hoc-tu-nhien/'
  + 'dinh-luat-bao-toan-khoi-luong-va-phuong-trinh-hoa-hoc/index.html';
const dist = resolve('dist');
const html = readFileSync(resolve(dist, lesson), 'utf8');
const downloadLinks = new Set(
  (html.match(/<a\b[^>]*>/gi) ?? [])
    .filter((tag) => /\sdownload(?:\s|=|>)/i.test(tag))
    .map((tag) => tag.match(/\shref=(?:"([^"]+)"|'([^']+)')/i))
    .filter(Boolean)
    .map((href) => href[1] ?? href[2]),
);

for (const filename of ['slide-bao-toan-khoi-luong.pdf', 'phieu-bai-tap-bai-5.pdf']) {
  const href = prefix + '/' + assets + '/' + filename;
  assert(downloadLinks.has(href), 'Thiếu liên kết tải PDF: ' + href);
  const pdf = readFileSync(resolve(dist, assets, filename));
  assert(pdf.subarray(0, 5).toString() === '%PDF-' &&
    pdf.subarray(-64).toString().trimEnd().endsWith('%%EOF'),
  'Tệp PDF không hợp lệ hoặc bị cắt: ' + filename);
}

console.log('Bài 5 Hóa 8: hai liên kết tải PDF và hai tệp trong dist hợp lệ.');
