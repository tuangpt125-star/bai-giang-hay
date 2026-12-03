import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const base = (process.env.ASTRO_BASE ?? '').replace(/^\/+|\/+$/g, '');
const prefix = base ? '/' + base : '';
const root = 'phong-thi-nghiem';
const dir = resolve('dist', root);
const readPage = (route) => {
  const file = resolve('dist', route, 'index.html');
  assert(existsSync(file), 'Thiếu trang đã dựng: ' + route);
  return readFileSync(file, 'utf8');
};
const urls = (html) => new Set((html.match(/<a\b[^>]*>/gi) ?? []).flatMap((tag) => {
  const href = tag.match(/\shref=(?:"([^"]+)"|'([^']+)')/i);
  return href ? [href[1] ?? href[2]] : [];
}));
function link(source, target, hash = '') {
  assert(urls(readPage(source)).has(prefix + '/' + target + '/' + hash),
    source + ' thiếu liên kết ' + target + '/' + hash);
  const targetHtml = readPage(target);
  if (hash) assert(targetHtml.includes('id="' + hash.slice(1) + '"'),
    target + ' thiếu vị trí ' + hash);
}
const stations = readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory())
  .map((entry) => root + '/' + entry.name)
  .filter((route) => readPage(route).includes('data-lab-projection-root'));
const lessons = {
  'toc-do-phan-ung': 'toc-do-phan-ung-va-chat-xuc-tac',
  'thu-ph': 'base-thang-ph',
  'don-bay': 'don-bay-va-ung-dung',
};
for (const station of Object.keys(lessons)) assert(stations.includes(root + '/' + station), 'Thiếu trạm: ' + station);
const teacher = root + '/giao-vien';
const studentPacket = root + '/bo-phieu';
const keyPacket = root + '/bo-dap-an';
link(root, teacher);
link(teacher, root);
for (const packet of [studentPacket, keyPacket]) {
  link(teacher, packet);
  link(packet, teacher);
  const html = readPage(packet);
  assert(html.includes('data-packet-print'), packet + ' thiếu điều khiển in.');
  const pages = html.match(/\bdata-packet-page="[^"]+"/g) ?? [];
  assert.equal(pages.length, stations.length, packet + ' có sai số trang trạm.');
  assert.equal(new Set(pages).size, pages.length, packet + ' có trạm trùng.');
}
assert(!readPage(studentPacket).includes('key-rubric') && !readPage(studentPacket).includes('Gợi ý chấm theo thang 10'),
  'Bộ phiếu học sinh không được chứa thang chấm.');
assert(readPage(keyPacket).includes('Gợi ý chấm theo thang 10'), 'Bộ đáp án thiếu thang chấm.');
for (const station of stations) {
  const screen = readPage(station);
  assert(screen.includes('data-lab-project-questions') &&
    (screen.match(/data-lab-classroom-question="[0-2]"/g) ?? []).length === 3,
    station + ' thiếu ba câu hỏi trình chiếu.');
  assert(screen.includes('data-lab-copy-button'), station + ' thiếu nút sao chép số liệu.');
  const worksheet = station + '/phieu';
  const answer = station + '/dap-an';
  link(root, station);
  link(station, root);
  link(station, teacher);
  link(teacher, station, '#ban-thi-nghiem');
  link(station, worksheet);
  link(station, answer);
  link(teacher, worksheet);
  link(teacher, answer);
  link(worksheet, station);
  link(worksheet, answer);
  link(answer, worksheet);
  assert(readPage(worksheet).includes('data-print-worksheet'), worksheet + ' thiếu điều khiển in.');
  assert(readPage(answer).includes('data-print-key'), answer + ' thiếu điều khiển in.');
  const slug = station.split('/').at(-1);
  if (Object.hasOwn(lessons, slug)) {
    const lesson = 'ket-noi-tri-thuc/lop-8/khoa-hoc-tu-nhien/' + lessons[slug];
    link(lesson, station);
    link(station, lesson);
    link(lesson, worksheet);
  }
}
console.log('Đã kiểm tra đường dẫn của ' + stations.length + ' trạm, Góc giáo viên và hai bộ in.');
