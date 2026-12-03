import type { LabStation } from './lab-room';
import { phClass, phSamples, phSwatches } from './ph-investigation';
import { rateFactors, rateTargetMl, rateTrials } from './rate-investigation';

type AnswerKey = {
  rows: readonly (readonly string[])[];
  rubric: readonly (readonly [points: number, criteria: string])[];
  misconception: string;
};

const vi = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
const leverMoment = 18 * .2;

export const labAnswerKeys = {
  rate: {
    rows: rateTrials.map((trial) => [trial, trial === 'A' ? 'Thấp hơn' : 'Cao hơn',
      String(rateTargetMl), String(rateFactors.concentration.trials[trial].seconds)]),
    rubric: [
      [2, 'Dự đoán có lý do phù hợp. Không trừ chỉ vì dự đoán khác số liệu.'],
      [4, 'Đọc đúng vạch, thời gian và đơn vị ở cả hai lượt (2 điểm mỗi lượt).'],
      [4, 'Chọn đúng mẫu nhanh hơn và dẫn số liệu cùng mốc (2 điểm); nêu hai điều kiện giữ nguyên và giới hạn của phép đo (2 điểm).'],
    ],
    misconception: 'Nếu học sinh nói B tạo nhiều khí hơn, hỏi: “Hai lượt dừng ở hai thể tích khác nhau hay cùng một mốc?”',
  },
  ph: {
    rows: phSamples.map(({ label, ph }) => [label, phSwatches.find(({ value }) => value === ph)!.name, String(ph), phClass(ph)]),
    rubric: [
      [2, 'Có dự đoán và nhận ra rằng nhìn chất lỏng không đủ để phân loại.'],
      [4, 'Ghép đúng màu, pH và môi trường theo mô hình (1 điểm mỗi mẫu).'],
      [4, 'Dùng đúng mốc 7 và dẫn một mẫu (2 điểm); giải thích vì sao không dùng lại que (2 điểm).'],
    ],
    misconception: 'Nếu học sinh coi bảng màu trên màn hình là chuẩn chung, nhắc dùng đúng bảng đi kèm giấy thật; số đo của mẫu thật có thể khác.',
  },
  lever: {
    rows: [20, 40, 60].map((arm) => [String(arm), vi.format(leverMoment / (arm / 100)), vi.format(leverMoment)]),
    rubric: [
      [2, 'Dự đoán có lý do và chỉ ra tải, vị trí treo tải được giữ nguyên.'],
      [4, 'Đọc đúng lực ở ba vị trí (3 điểm) và đổi cm sang m khi tính moment (1 điểm).'],
      [4, 'Rút ra xu hướng từ ít nhất hai hàng (2 điểm); so đúng độ lớn và chiều của hai moment ở một lượt (2 điểm).'],
    ],
    misconception: 'Hai lực không cần bằng nhau. Nếu học sinh viết 18 = 9, yêu cầu thay bằng so sánh hai tích 18 × 0,20 và 9 × 0,40.',
  },
} as const satisfies Record<LabStation['id'], AnswerKey>;
