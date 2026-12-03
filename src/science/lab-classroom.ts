import type { LabStation } from './lab-room';

export const classroomStages = ['Dự đoán', 'Quan sát', 'Kết luận'] as const;
type Questions = readonly [string, string, string];

export const classroomQuestions = {
  rate: [
    'Nếu chỉ tăng nồng độ, em dự đoán thời gian để thu 12 mL khí sẽ thay đổi thế nào? Vì sao?',
    'Em sẽ đọc vạch ống tiêm ở đâu và đổi số trên đồng hồ sang giây như thế nào?',
    'Dựa vào hai thời gian để thu cùng 12 mL khí, mẫu nào phản ứng nhanh hơn? Số liệu này chưa nói được điều gì về tổng lượng khí?',
  ],
  ph: [
    'Nhìn hai mẫu trong suốt, em có thể biết mẫu nào có tính acid không? Em sẽ kiểm tra bằng cách nào?',
    'Đặt que cạnh bảng chuẩn: em chọn ô nào gần giống màu đầu que nhất? Vì sao cần một que mới cho mỗi mẫu?',
    'Dùng mốc 7 để phân loại ít nhất hai mẫu vừa đo. Hãy dẫn số pH trong sổ để giải thích.',
  ],
  lever: [
    'Giữ nguyên tải và vị trí treo tải. Khi đặt tay xa điểm tựa hơn, em dự đoán lực cần để cân bằng tăng hay giảm?',
    'Giữ nguyên cách bố trí. Hai lần thử lực nào làm đầu treo tải chuyển động theo hai hướng khác nhau?',
    'So hai lượt cân bằng trong sổ. Tích lực tay nhân cánh tay đòn thay đổi thế nào khi em dời tay?',
  ],
} as const satisfies Record<LabStation['id'], Questions>;
