"""Bài 6 content for the shared PDF renderer."""

title = "Tính theo phương trình hoá học"
slides = [
    ("Khởi động", title, [
        ("Câu hỏi", "Từ 20 g CaCO₃ nguyên chất, dự đoán thu được bao nhiêu gam CO₂ nếu phản ứng hoàn toàn?"),
        ("Mục tiêu", "Đổi dữ kiện sang mol, dùng tỉ lệ hệ số rồi tính khối lượng hoặc hiệu suất."),
    ]),
    ("01 · Bốn bước", "Từ dữ kiện đến lượng chất cần tìm", [
        ("1 · Viết và cân bằng", "Hệ số trong phương trình cho tỉ lệ số mol, không cho tỉ lệ khối lượng."),
        ("2 · Đổi sang mol", "Dùng n = m ÷ M. Khối lượng m tính bằng gam, M tính bằng g/mol."),
        ("3 và 4 · Dùng tỉ lệ rồi đổi đơn vị", "Tính số mol chất cần tìm theo hệ số. Nếu đề hỏi khối lượng, dùng m = n × M."),
    ]),
    ("02 · Ví dụ khối lượng", "20 g CaCO₃ tạo bao nhiêu gam CO₂?", [
        ("Phương trình", "CaCO₃ → CaO + CO₂. Tỉ lệ CaCO₃ : CO₂ là 1 : 1."),
        ("Từ gam sang mol", "M(CaCO₃) = 100 g/mol. Vậy 20 g ứng với 0,20 mol CaCO₃ và tạo 0,20 mol CO₂."),
        ("Từ mol sang gam", "M(CO₂) = 44 g/mol. Lượng CO₂ lí thuyết: 0,20 × 44 = 8,8 g."),
    ]),
    ("03 · Ví dụ tỉ lệ khác 1 : 1", "Dùng đúng hệ số của hai chất", [
        ("Phương trình", "4Al + 3O₂ → 2Al₂O₃, giả sử O₂ dư."),
        ("Đọc tỉ lệ", "4 mol Al tạo 2 mol Al₂O₃. Vậy 0,40 mol Al tạo 0,40 × 2 ÷ 4 = 0,20 mol Al₂O₃."),
        ("Đổi ra khối lượng", "M(Al₂O₃) = 102 g/mol. Khối lượng Al₂O₃ lí thuyết là 20,4 g."),
    ]),
    ("04 · Hiệu suất", "So lượng thực tế với lượng lí thuyết", [
        ("Công thức", "H = (lượng sản phẩm thực tế ÷ lượng sản phẩm lí thuyết) × 100%. Hai lượng phải cùng đơn vị."),
        ("Ví dụ", "Lí thuyết thu 8,8 g CO₂, thực tế thu 6,6 g. Hiệu suất H = 6,6 ÷ 8,8 × 100% = 75%."),
        ("Tìm lượng thực tế", "Lấy lượng lí thuyết nhân H viết dưới dạng số thập phân: 75% = 0,75."),
    ]),
    ("05 · Tự kiểm tra", "Ba câu để chốt bài", [
        ("Câu 1", "50 g CaCO₃ nguyên chất tương ứng bao nhiêu mol? Đáp án: 0,50 mol."),
        ("Câu 2", "Theo 4Al + 3O₂ → 2Al₂O₃, 0,20 mol Al tạo bao nhiêu mol Al₂O₃? Đáp án: 0,10 mol."),
        ("Câu 3", "Lí thuyết 12 g, thực tế 9 g. Hiệu suất bằng bao nhiêu? Đáp án: 75%."),
    ]),
]

questions = [
    ("1. Đổi sang mol", "Tính số mol trong 11 g CO₂. Cho M(CO₂) = 44 g/mol.", 2),
    ("2. Đọc tỉ lệ", "Theo 4Al + 3O₂ → 2Al₂O₃, tính số mol Al₂O₃ tạo bởi 0,60 mol Al nếu O₂ dư và phản ứng hoàn toàn.", 2),
    ("3. Tính khối lượng lí thuyết", "Theo CaCO₃ → CaO + CO₂, tính khối lượng CO₂ từ 25 g CaCO₃ nguyên chất. Cho M(CaCO₃) = 100 g/mol và M(CO₂) = 44 g/mol.", 2),
    ("4. Tính hiệu suất", "Lí thuyết thu 20 g sản phẩm, thực tế thu 17 g. Tính hiệu suất.", 2),
    ("5. Tính lượng thực tế", "Một phản ứng có hiệu suất 80%. Nếu lượng sản phẩm lí thuyết là 15 g thì thực tế thu bao nhiêu gam?", 2),
]

answers = [
    ("1. 0,25 mol CO₂", "n = m ÷ M = 11 ÷ 44 = 0,25 mol."),
    ("2. 0,30 mol Al₂O₃", "Hệ số Al : Al₂O₃ = 4 : 2 nên n(Al₂O₃) = 0,60 × 2 ÷ 4 = 0,30 mol."),
    ("3. 11 g CO₂", "n(CaCO₃) = 25 ÷ 100 = 0,25 mol. Tỉ lệ 1 : 1 nên n(CO₂) = 0,25 mol. Khối lượng là 0,25 × 44 = 11 g."),
    ("4. Hiệu suất 85%", "H = 17 ÷ 20 × 100% = 85%."),
    ("5. Thu được 12 g", "Khối lượng thực tế = 15 × 0,80 = 12 g."),
]
