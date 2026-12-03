import { books, bookLessons, homeUrl, lessonUrl, type Book } from '../book';

export const labRoomUrl = homeUrl + 'phong-thi-nghiem/';
type Lab = {
  id: string;
  title: string;
  grade: number;
  subject: 'Hóa' | 'Lý';
  lesson: number;
  slug: string;
  minutes: string;
  skill: string;
  prompt: string;
  inline: boolean;
  lessonBridge?: string;
  teaching: { steps: readonly string[]; check: string };
};
export const labStations = [
  {
    id: 'rate', title: 'Đo tốc độ phản ứng', subject: 'Hóa', grade: 8, lesson: 7,
    slug: 'toc-do-phan-ung', minutes: '8–12 phút', inline: true,
    skill: 'Lắp bộ thu khí, đọc vạch ống tiêm và đồng hồ; kiểm soát một biến khi so sánh hai mẫu.',
    prompt: 'Khi hai mẫu thu được cùng 12 mL khí, em dựa vào đâu để biết mẫu nào phản ứng nhanh hơn?',
    teaching: {
      steps: [
        '2 phút · Chọn yếu tố Nồng độ. Cho cả lớp dự đoán mẫu nào đạt mốc trước và kể hai điều kiện cần giữ nguyên.',
        '5–7 phút · Mời học sinh lắp bộ thu khí và chạy lần lượt A, B. Dừng lúc đồng hồ ngừng chạy: một em đọc vạch ở mép pít-tông, một em đổi phút:giây sang giây.',
        '1–3 phút · Mở Sổ đo. Yêu cầu học sinh dùng hai số đo để kết luận, rồi hỏi: số liệu này đã cho biết tổng lượng khí cuối cùng chưa?',
      ],
      check: 'Đạt khi học sinh chỉ ra hai lượt cùng thu 12 mL và dùng thời gian ngắn hơn để nhận ra mẫu phản ứng nhanh hơn. Chưa thể suy ra tổng lượng khí cuối cùng.',
    },
  },
  {
    id: 'ph', title: 'Thử pH bằng giấy chỉ thị', subject: 'Hóa', grade: 8, lesson: 9,
    slug: 'thu-ph', minutes: '5–8 phút', inline: false,
    skill: 'Lấy que giấy, nhúng mẫu, nhấc lên khay so màu rồi phân loại theo pH.',
    lessonBridge: 'Sau khi đo, quay lại đây để đọc biểu đồ pH và xét tình huống trước/sau khi thêm acid.',
    prompt: 'Bằng cách nào em phân biệt được các mẫu có cùng màu trong suốt bằng giấy chỉ thị?',
    teaching: {
      steps: [
        '1 phút · Cho lớp dự đoán nước chanh và nước tinh khiết thuộc loại nào. Hỏi vì sao không thể kết luận chỉ từ vẻ ngoài.',
        '3–5 phút · Đo hai mẫu bằng hai que mới. Dừng khi que nằm trên khay, cho cả lớp so ô màu và đọc pH trước khi nhập kết quả.',
        '1–2 phút · Mở Sổ đo. So với mốc 7, rồi yêu cầu học sinh phân loại một mẫu giả định có pH 8.',
      ],
      check: 'Đạt khi học sinh dùng mốc 7 để phân biệt acid, trung tính và base, đồng thời giải thích vì sao mỗi mẫu cần một que mới. Màu và pH trên màn hình chỉ là dữ liệu giả lập.',
    },
  },
  {
    id: 'lever', title: 'Giữ đòn bẩy cân bằng', subject: 'Lý', grade: 8, lesson: 19,
    slug: 'don-bay', minutes: '7–10 phút', inline: false,
    skill: 'Đổi vị trí đặt lực, thử tải và so các lượt trong sổ đo.',
    prompt: 'Giữ nguyên tải: đặt tay xa điểm tựa hơn có làm giảm lực cần để thanh cân bằng không?',
    teaching: {
      steps: [
        '1–2 phút · Giữ tải 18 N cách O 20 cm. Dự đoán điều xảy ra khi đặt tay cách O 40 cm và thử lần lượt 6, 9, 12 N.',
        '4–5 phút · Ghi các lượt; đổi vị trí tay sang 20 và 60 cm. Tìm lực làm hai moment cân bằng, giữ nguyên tải và cách bố trí.',
        '2–3 phút · Mở Sổ đo, chỉ ra số đo chứng minh đặt tay xa O cần lực nhỏ hơn trong cách bố trí này.',
      ],
      check: 'Đạt khi học sinh giải thích bằng tích lực × cánh tay đòn, không chỉ dựa vào cảm giác. Mô phỏng coi thanh nhẹ và không đo ma sát của dụng cụ thật.',
    },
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

export function relatedLabStation(book: Book, keyId: string) {
  return book.seriesSlug === 'ket-noi-tri-thuc' ? labStations.find((station) =>
    keyId === station.grade + '-' + station.lesson) : undefined;
}
