export const rateTargetMl = 12;
export const rateTrials = ['A', 'B'] as const;
export type RateTrial = typeof rateTrials[number];

type RateFactor = {
  label: string;
  keep: string;
  trials: Record<RateTrial, { label: string; seconds: number }>;
  explanation: string;
};

export const rateFactors = {
  concentration: {
    label: 'Nồng độ',
    keep: 'Giữ cùng loại, lượng và bề mặt kim loại, thể tích dung dịch, nhiệt độ và cách thu khí.',
    trials: { A: { label: 'Nồng độ acid thấp hơn', seconds: 55 }, B: { label: 'Nồng độ acid cao hơn', seconds: 29 } },
    explanation: 'Ở mô hình này, dung dịch đậm đặc hơn làm tăng cơ hội tiếp xúc hữu hiệu với bề mặt kim loại.',
  },
  temperature: {
    label: 'Nhiệt độ',
    keep: 'Giữ cùng loại và kích thước viên sủi, lượng nước và cách quan sát.',
    trials: { A: { label: 'Nước mát', seconds: 60 }, B: { label: 'Nước ấm', seconds: 33 } },
    explanation: 'Khi nhiệt độ cao hơn, các hạt chuyển động nhanh hơn và có thêm va chạm dẫn đến phản ứng.',
  },
  surface: {
    label: 'Diện tích tiếp xúc',
    keep: 'Giữ cùng khối lượng và loại đá vôi, dung dịch, nhiệt độ và cách thu khí.',
    trials: { A: { label: 'Đá vôi nguyên miếng', seconds: 60 }, B: { label: 'Đá vôi chia nhỏ', seconds: 24 } },
    explanation: 'Chia nhỏ cùng một lượng chất làm tăng tổng bề mặt tiếp xúc mà không làm tăng khối lượng chất đó.',
  },
  catalyst: {
    label: 'Chất xúc tác',
    keep: 'Giữ cùng lượng và nồng độ hydrogen peroxide, nhiệt độ và cách thu khí.',
    trials: { A: { label: 'Không có chất xúc tác', seconds: 60 }, B: { label: 'Có chất xúc tác', seconds: 15 } },
    explanation: 'Chất xúc tác giúp đạt cùng một mốc khí sớm hơn. Mốc này không cho biết tổng lượng sản phẩm cuối cùng.',
  },
} satisfies Record<string, RateFactor>;

export type RateFactorId = keyof typeof rateFactors;
