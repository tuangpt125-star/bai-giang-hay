import { books, bookLessons, homeUrl, lessonUrl, type Book } from '../book';

export const labRoomUrl = homeUrl + 'phong-thi-nghiem/';
type Lab = {
  id: string;
  title: string;
  grade: number;
  lesson: number;
  slug: string;
  minutes: string;
  skill: string;
  prompt: string;
  inline: boolean;
};
export const labStations = [
  {
    id: 'rate', title: 'Đo tốc độ phản ứng', grade: 8, lesson: 7,
    slug: 'toc-do-phan-ung', minutes: '8–12 phút', inline: true,
    skill: 'Lắp bộ thu khí, đọc vạch ống tiêm và đồng hồ; kiểm soát một biến khi so sánh hai mẫu.',
    prompt: 'Khi hai mẫu thu được cùng 12 mL khí, em dựa vào đâu để biết mẫu nào phản ứng nhanh hơn?',
  },
  {
    id: 'ph', title: 'Thử pH bằng giấy chỉ thị', grade: 8, lesson: 9,
    slug: 'thu-ph', minutes: '5–8 phút', inline: false,
    skill: 'Lấy que giấy, nhúng mẫu, nhấc lên khay so màu rồi phân loại theo pH.',
    prompt: 'Bằng cách nào em phân biệt được các mẫu có cùng màu trong suốt bằng giấy chỉ thị?',
  },
] as const satisfies readonly Lab[];
export type LabStation = (typeof labStations)[number];
export const stationUrl = (station: LabStation) => labRoomUrl + station.slug + '/';

export function stationLesson(station: LabStation) {
  const book = books.find((entry) => entry.seriesSlug === 'ket-noi-tri-thuc' && entry.grade === station.grade);
  const lesson = book && bookLessons(book).find((entry) => entry.number === station.lesson);
  if (!book || !lesson) throw new Error('Không tìm thấy bài cho trạm ' + station.slug);
  return { book, lesson, url: lessonUrl(book, lesson) };
}

export function inlineStation(book: Book, keyId: string) {
  return book.seriesSlug === 'ket-noi-tri-thuc' ? labStations.find((station) =>
    station.inline && keyId === station.grade + '-' + station.lesson) : undefined;
}
