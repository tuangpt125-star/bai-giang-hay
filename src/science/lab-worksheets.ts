import type { LabStation } from './lab-room';

type Worksheet = {
  predict: string;
  steps: readonly string[];
  columns: readonly string[];
  rows: readonly (readonly string[])[];
  conclusion: readonly string[];
  teacher: readonly string[];
};

export const labWorksheets = {
  rate: {
    predict: 'Chọn yếu tố Nồng độ. Em dự đoán mẫu nào đạt 12 mL trước? Nêu một lý do.',
    steps: [
      'Chọn mẫu A rồi B. Mỗi lượt, lắp đúng bộ thu khí và ấn pít-tông nạp để chạy mô phỏng.',
      'Khi đồng hồ dừng, đọc vạch ở mép trái của pít-tông. Đổi thời gian từ phút:giây sang giây rồi ghi bảng.',
    ],
    columns: ['Mẫu', 'Nồng độ', 'Vạch ống tiêm (mL)', 'Thời gian (s)'],
    rows: [['A', 'Thấp hơn', '', ''], ['B', 'Cao hơn', '', '']],
    conclusion: [
      'Mẫu nào nhanh hơn? Dẫn hai số đo và giải thích vì sao phải so ở cùng một thể tích.',
      'Ghi hai điều kiện phải giữ nguyên. Kết quả này có cho biết tổng lượng khí tạo ra sau khi phản ứng kết thúc không?',
    ],
    teacher: [
      'Mốc thu khí bằng nhau: A đạt 12 mL sau 55 giây; B đạt 12 mL sau 29 giây. Trong mô hình này B nhanh hơn vì dùng ít thời gian hơn để đạt cùng mốc.',
      'Giữ nguyên loại, lượng và diện tích bề mặt kim loại; thể tích dung dịch, nhiệt độ và cách thu khí. Chấp nhận bất kỳ hai điều kiện đúng. Số đo ở mốc dừng không cho biết tổng lượng khí cuối.',
    ],
  },
  ph: {
    predict: 'Dự đoán mẫu nào có pH dưới, bằng hoặc trên 7. Em có thể kết luận chỉ từ vẻ ngoài của chất lỏng không?',
    steps: [
      'Với mỗi mẫu, lấy một que mới, nhúng đầu giấy vào cốc rồi chuyển que đã đổi màu sang khay.',
      'Chọn ô chuẩn giống màu đầu que. Ghi tên màu, pH gần đúng và môi trường của mẫu.',
    ],
    columns: ['Mẫu', 'Màu đầu que', 'pH gần đúng', 'Môi trường'],
    rows: [['Nước chanh', '', '', ''], ['Nước tinh khiết', '', '', ''], ['Dung dịch baking soda', '', '', ''], ['Nước xà phòng loãng', '', '', '']],
    conclusion: [
      'Dùng mốc pH 7 để giải thích cách em phân loại. Dẫn một kết quả từ bảng làm ví dụ.',
      'Điều gì có thể làm sai kết quả nếu dùng lại que của mẫu trước?',
    ],
    teacher: [
      'Theo mô hình: nước chanh cam đậm, pH 2, acid; nước tinh khiết xanh lá, pH 7, trung tính; baking soda xanh lục lam, pH 8, base; nước xà phòng loãng xanh dương, pH 10, base.',
      'Dưới 7 là acid, bằng 7 là trung tính, trên 7 là base. Que cũ có màu nền và có thể mang chất từ mẫu trước. Không dùng bảng mô phỏng để đo mẫu thật; màu phụ thuộc loại giấy.',
    ],
  },
  lever: {
    predict: 'Giữ nguyên tải. Nếu đặt tay xa O hơn, lực để thanh nằm ngang sẽ lớn hơn, nhỏ hơn hay không đổi? Vì sao?',
    steps: [
      'Chọn kiểu điểm tựa nằm giữa. Giữ tải 18 N treo cách O 20 cm; chỉ đổi vị trí tay thành 20, 40 và 60 cm.',
      'Mở Đổi cách bố trí, tải và lực thử để nhập lực bất kỳ. Thử đến khi thanh cân bằng từ vị trí ngang rồi ghi lại.',
    ],
    columns: ['Tay cách O (cm)', 'Lực tay cân bằng (N)', 'Moment của lực tay (N·m)'],
    rows: [['20', '', ''], ['40', '', ''], ['60', '', '']],
    conclusion: [
      'Khi điểm đặt tay xa O hơn, lực tay đổi như thế nào? Dẫn hai hàng trong bảng.',
      'Đổi cm sang m. So moment lực tay với moment của tải ở một lượt cân bằng.',
    ],
    teacher: [
      'Kết quả ở 20, 40 và 60 cm lần lượt là 18 N, 9 N và 6 N. Cả ba lượt có moment lực tay 3,6 N·m.',
      'Moment của tải là 18 × 0,20 = 3,6 N·m. Khi cân bằng, hai moment ngược chiều và bằng nhau về độ lớn. Cùng tải, cánh tay đòn của lực tay tăng thì lực cần giảm.',
    ],
  },
} as const satisfies Record<LabStation['id'], Worksheet>;
