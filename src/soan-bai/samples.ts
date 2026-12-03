export type PlannerMode = 'student' | 'teacher';

type SampleCard = readonly [title: string, body: string, notes: string, minutes?: number];
type Sample = { materials: string; student: SampleCard[]; teacher: SampleCard[] };

const samples: Record<string, Sample | undefined> = {
  '8-5': {
    materials: 'Máy chiếu; mô phỏng Bài 5; phiếu bài tập (in trang 1).',
    student: [
      ['Khởi động: Khí đã đi đâu?', 'Một phản ứng sinh khí trong bình hở. Vì sao số chỉ của cân có thể giảm?', 'Cho học sinh suy nghĩ trước khi so sánh với bình kín.'],
      ['Định luật bảo toàn khối lượng', 'Tổng khối lượng các chất tham gia bằng tổng khối lượng các sản phẩm.\n\nCân cả bình kín: khí vẫn nằm trong phần được cân.', 'Phân biệt khối lượng của cả hệ với số chỉ khi một phần khí thoát ra.'],
      ['Hệ số không phải chỉ số', '2H₂O có 4 nguyên tử H và 2 nguyên tử O.\n\nKhi cân bằng, chỉ thay hệ số đứng trước công thức. Không đổi H₂O thành H₂O₂.', 'Cho học sinh chỉ vào hệ số và chỉ số trong cùng ví dụ.'],
      ['Cân bằng phương trình tạo nước', 'Sơ đồ: H₂ + O₂ → H₂O.\nĐặt 2 trước H₂O để cân bằng O, rồi đặt 2 trước H₂ để cân bằng H.\nKết quả: 2H₂ + O₂ → 2H₂O.', 'Yêu cầu học sinh đếm lại: hai vế đều có 4 H và 2 O.'],
      ['Đọc hệ số và tỉ lệ', '2Mg + O₂ → 2MgO. Tỉ lệ số mol là 2 : 1 : 2. Dùng khối lượng mol 24, 32 và 40 g/mol, tỉ lệ khối lượng là 48 : 32 : 80 = 3 : 2 : 5.', 'Đối chiếu phần II.3 trong bài đọc. Hỏi vì sao hệ số không phải số gam.'],
      ['Luyện tập trong 2 phút', '1. Cân bằng Mg + O₂ → MgO.\n2. Cân bằng Fe + O₂ → Fe₂O₃.', 'Đáp án: 2Mg + O₂ → 2MgO; 4Fe + 3O₂ → 2Fe₂O₃.'],
      ['Vận dụng: Tính khối lượng khí', '18 g chất tham gia tạo hai sản phẩm: 14 g chất lỏng và khí. Tính khối lượng khí.', 'Đáp án: 18 − 14 = 4 g. Hỏi vì sao phải tính cả phần khí.'],
    ],
    teacher: [
      ['Khởi động', 'Chiếu tình huống bình hở và bình kín có phản ứng sinh khí. Học sinh dự đoán số chỉ của cân trong mỗi trường hợp.', 'Thu 2 dự đoán có lí do. Chưa công bố đáp án.', 5],
      ['Hình thành kiến thức', 'Chốt định luật bằng cách xác định phần đem cân. Dùng ví dụ H₂ + O₂ → H₂O để phân biệt hệ số và chỉ số, rồi cân bằng từng nguyên tố.', 'Học sinh đếm được 4 H và 2 O ở mỗi vế; không đổi công thức nước.', 17],
      ['Luyện tập', 'Giao phần cân bằng và sửa lỗi trên phiếu. Học sinh kiểm tra số nguyên tử, sau đó đọc tỉ lệ mol và đổi sang tỉ lệ khối lượng trong phần II.3 của bài đọc.', 'Kiểm tra hệ số tối giản, công thức được giữ nguyên và giải thích lỗi đổi chỉ số.', 15],
      ['Vận dụng', 'Cho 18 g chất tham gia và 14 g sản phẩm lỏng. Yêu cầu tính khối lượng khí và giải thích điều gì xảy ra khi đem cân bình hở.', 'Học sinh tính được 4 g và giải thích được phần khí đã thoát.', 8],
    ],
  },
  '8-6': {
    materials: 'Máy chiếu; bảng nguyên tử khối; phiếu bài tập (in trang 1).',
    student: [
      ['Khởi động: Từ đá vôi đến CO₂', 'Từ 20 g CaCO₃ nguyên chất, thu được bao nhiêu gam CO₂ nếu phản ứng hoàn toàn?', 'Ghi lại dự đoán, sau đó hỏi vì sao không dùng tỉ lệ khối lượng 1 : 1.'],
      ['Bốn bước tính', '1. Viết và cân bằng phương trình.\n2. Đổi dữ kiện ra mol.\n3. Dùng tỉ lệ hệ số để tìm số mol cần tính.\n4. Đổi sang đơn vị đề hỏi.', 'Nhắc hệ số cho tỉ lệ mol, không cho tỉ lệ gam.'],
      ['Ví dụ: Tỉ lệ 1 : 1', 'CaCO₃ → CaO + CO₂.\n20 g CaCO₃ tương ứng 20 ÷ 100 = 0,20 mol.\nTạo 0,20 mol CO₂, tương ứng 0,20 × 44 = 8,8 g.', 'Cho học sinh đọc to đơn vị của từng bước.'],
      ['Ví dụ: Tỉ lệ 4 : 2', '4Al + 3O₂ → 2Al₂O₃ (O₂ dư).\n0,40 mol Al tạo 0,40 × 2 ÷ 4 = 0,20 mol Al₂O₃.\nKhối lượng: 0,20 × 102 = 20,4 g.', 'Yêu cầu chỉ rõ 4 và 2 đến từ chất nào trong phương trình.'],
      ['Đổi số mol ra thể tích khí', 'Ở 25 °C và 1 bar, V = n × 24,79 L khi n tính bằng mol. Ví dụ 0,0200 mol H₂ chiếm 0,4958 L, khoảng 496 mL.', 'Nhắc 24,79 L/mol chỉ dùng cho chất khí ở điều kiện đã cho. Xem Ví dụ 2 trong bài đọc.'],
      ['Hiệu suất phản ứng', 'H = lượng thực tế ÷ lượng lí thuyết × 100%.\nHai lượng phải cùng đơn vị.\nLí thuyết 8,8 g, thực tế 6,6 g: H = 75%.', 'Hỏi ngược: Nếu biết H = 75%, lấy lượng lí thuyết nhân 0,75 để ra lượng thực tế.'],
      ['Tự kiểm tra', '1. 11 g CO₂ bằng bao nhiêu mol? Cho M = 44 g/mol.\n2. Lí thuyết thu 20 g, thực tế thu 17 g. Tính hiệu suất.', 'Đáp án: 0,25 mol CO₂ và 85%.'],
    ],
    teacher: [
      ['Khởi động', 'Nêu bài toán 20 g CaCO₃ nguyên chất và yêu cầu học sinh dự đoán khối lượng CO₂ trước khi tính.', 'Lấy hai dự đoán và hỏi dựa vào tỉ lệ mol hay tỉ lệ gam.', 5],
      ['Hình thành kiến thức', 'Làm mẫu theo bốn bước với CaCO₃, sau đó đổi sang phản ứng 4Al + 3O₂ → 2Al₂O₃ và yêu cầu đọc lại tỉ lệ 4 : 2.', 'Học sinh tìm được 8,8 g CO₂ và liên hệ đúng hệ số Al, Al₂O₃.', 18],
      ['Luyện tập', 'Giao câu 1–3 trên phiếu, rồi cho làm câu thể tích khí ở bản đọc. Học sinh ghi tỉ lệ hệ số và nêu điều kiện 25 °C, 1 bar.', 'Đối chiếu 0,25 mol CO₂; 0,30 mol Al₂O₃; 11 g CO₂.', 14],
      ['Vận dụng', 'Giao hai bài hiệu suất trên phiếu: tính H từ lượng thực tế, rồi tính lượng thực tế từ H.', 'Đáp án 85% và 12 g. Kiểm tra học sinh có dùng 0,80 thay vì 80 khi nhân.', 8],
    ],
  },
};

export function hasSample(key: string) {
  return Boolean(Object.hasOwn(samples, key));
}

export function getSample(key: string, mode: PlannerMode) {
  if (!hasSample(key)) return undefined;
  const sample = samples[key]!;
  return {
    materials: mode === 'teacher' ? sample.materials : '',
    cards: sample[mode].map(([title, body, notes, minutes = 0]) => ({
      title, body, notes, minutes, image: '', caption: '',
    })),
  };
}
