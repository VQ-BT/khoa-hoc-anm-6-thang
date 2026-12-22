# ĐẶC TẢ DỰ ÁN: NỀN TẢNG TỰ HỌC AN NINH MẠNG 6 THÁNG

## 1. Mục tiêu sản phẩm
Xây dựng một trang web học tập cá nhân (dạng LMS mini) hiển thị lộ trình tự học An ninh mạng 6 tháng (24 tuần). Người dùng mở web mỗi ngày là thấy sẵn bài giảng, bài tập lý thuyết, hướng dẫn thực hành Lab và có thể đánh dấu hoàn thành.

## 2. Cấu trúc dữ liệu nội dung
Toàn bộ nội dung bài học nằm trong thư mục `/content/` dạng file Markdown (`.md`) và JSON để dễ dàng bổ sung hàng tuần mà không cần sửa code:
- `/content/roadmap.json`: Danh sách 24 tuần và các bài học tương ứng.
- `/content/week-01/day-01.md`: Nội dung từng bài học gồm 5 phần cố định: (1) Mục tiêu, (2) Giải thích dễ hiểu kèm ví dụ đời thường, (3) Kiến thức cốt lõi, (4) Bài tập trắc nghiệm, (5) Hướng dẫn Lab từng bước.

## 3. Tính năng cốt lõi
1. **Trang tổng quan (Dashboard):** Hiển thị thanh tiến độ tổng (% hoàn thành lộ trình), bài học tiếp theo cần học, và danh sách 6 tháng / 24 tuần.
2. **Trang học tập (Lesson View):**
   - Cột trái: Mục lục các tuần/bài học (có dấu tích xanh cho bài đã hoàn thành).
   - Cột giữa: Hiển thị nội dung bài giảng rõ ràng (hỗ trợ tiêu đề, bảng, khối lệnh code có nút Copy).
   - Nút **"Đánh dấu đã hoàn thành"** ở cuối bài.
3. **Khu vực Bài tập & Lab:** Tách tab rõ ràng giữa `Bài giảng`, `Bài tập lý thuyết` (chấm điểm ngay trên web), và `Thực hành Lab`.
4. **Ô ghi chú & Mở rộng:** Cho phép người dùng lưu ghi chú cá nhân cho từng bài học và có nút **"Copy câu hỏi hỏi sâu"** (tự động ghép tên bài + câu hỏi của người dùng để dán nhanh sang Gemini Notebook).

## 4. Công nghệ & Lưu trữ
- Giao diện hiện đại, tối giản, dễ đọc trên cả máy tính và iPad (chế độ nền sáng/tối dịu mắt).
- Dùng `localStorage` của trình duyệt để lưu tiến độ học và ghi chú cá nhân ở giai đoạn đầu (không cần đăng nhập phức tạp, không cần máy chủ riêng).
