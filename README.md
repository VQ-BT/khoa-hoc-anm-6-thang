# Nền tảng Tự học An ninh mạng 6 tháng

Trang web học tập cá nhân (LMS mini) hiển thị lộ trình tự học An ninh mạng 6 tháng (24 tuần), không cần cài thư viện hay máy chủ riêng. Toàn bộ bài học được đọc trực tiếp từ thư mục `/content/`.

## Tính năng chính

- **Trang Tổng quan (Dashboard):** Thanh tiến độ tổng (% hoàn thành), bài học gợi ý tiếp theo, bộ lọc 6 tháng / 24 tuần.
- **Trang Học tập (Lesson View):**
  - Thanh bên mục lục 24 tuần có ô tìm kiếm và dấu tích xanh cho bài đã hoàn thành.
  - Đọc trực tiếp file `.md` (hỗ trợ tiêu đề, bảng, blockquote, tô màu lệnh Linux/Windows và nút **Copy** nhanh).
  - Tách sẵn 3 tab: **Bài giảng** | **Bài tập** (chấm điểm & giải thích ngay trên web) | **Thực hành Lab** (từng bước có ô đánh dấu hoàn thành).
- **Lưu tiến độ tự động:** Tiến độ học, đáp án bài tập, checklist Lab và giao diện sáng/tối đều lưu vào `localStorage`.
- **Ghi chú & Hỏi sâu:** Lưu ghi chú cá nhân theo từng bài và nút **Copy câu hỏi hỏi sâu** để dán nhanh sang Gemini Notebook.
- **Tối ưu cho máy tính & iPad:** Thanh bên tự động chuyển thành ngăn kéo mượt trên màn hình nhỏ, hỗ trợ chế độ nền sáng/tối dịu mắt.

## Cách chạy trên máy cá nhân

Vì trình duyệt chặn `fetch()` khi mở trực tiếp bằng `file://`, hãy chạy một máy chủ tĩnh nhỏ tại thư mục dự án:

```bash
python3 -m http.server 8000
```

Sau đó mở trình duyệt tại `http://localhost:8000`.

Hoặc bật **GitHub Pages** (`Settings` → `Pages` → chọn nhánh `main`, thư mục `/ (root)`) để học trực tiếp trên máy tính và iPad mọi lúc.

## Cách bổ sung bài học mới (không cần sửa code)

1. Tạo file Markdown đúng cấu trúc 5 phần, ví dụ `content/week-01/day-03.md`:
   - `## 1. Mục tiêu`
   - `## 2. Giải thích dễ hiểu kèm ví dụ đời thường`
   - `## 3. Kiến thức cốt lõi`
   - `## 4. Bài tập trắc nghiệm` (mỗi câu dùng `### Câu 1: ...`, đáp án đúng đánh dấu `- [x]`, giải thích dùng `> **Giải thích:** ...`)
   - `## 5. Hướng dẫn Lab từng bước` (mỗi bước dùng `### Bước 1: ...`)
2. Mở `content/roadmap.json`, đổi `"status": "upcoming"` thành `"status": "ready"` ở bài tương ứng.

## Cấu trúc thư mục

```text
├── index.html              # Khung giao diện chính
├── css/
│   ├── theme.css           # Biến màu sáng/tối và font chữ
│   └── styles.css          # Bố cục Dashboard, Lesson View, Quiz, Lab, Notes, responsive iPad
├── js/
│   ├── storage.js          # Quản lý localStorage
│   ├── markdown.js         # Trình đọc Markdown & tô màu code (Bash/PowerShell/CMD/JSON)
│   ├── lesson-parser.js    # Tách tự động 5 phần bài học thành 3 tab
│   └── app.js              # Điều phối toàn bộ ứng dụng
├── content/
│   ├── roadmap.json        # Lộ trình 6 tháng / 24 tuần
│   └── week-01/
│       ├── day-01.md       # Bài mẫu Ngày 1
│       └── day-02.md       # Bài mẫu Ngày 2
├── SPEC.md
├── RULES.md
└── PROGRESS.md
```