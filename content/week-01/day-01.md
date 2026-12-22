# Tổng quan An ninh mạng & Mô hình CIA Triad

## 1. Mục tiêu

Sau khi hoàn thành bài học này, bạn sẽ có thể:

- Giải thích được **An ninh mạng** là gì và vì sao mọi cá nhân lẫn doanh nghiệp đều cần quan tâm.
- Hiểu sâu và lấy được ví dụ đời thường cho **3 trụ cột của mô hình CIA Triad** (Bảo mật, Toàn vẹn, Sẵn sàng).
- Phân biệt được vai trò của **Blue Team** (phòng thủ), **Red Team** (tấn công giả lập) và **Purple Team** (phối hợp).
- Làm quen với giao diện dòng lệnh (**Terminal / PowerShell**) bằng những câu lệnh kiểm tra thông tin máy tính đầu tiên.

---

## 2. Giải thích dễ hiểu kèm ví dụ đời thường

Hãy tưởng tượng bạn đang mở một **tiệm vàng nhỏ** ở góc phố. Bảo vệ tiệm vàng không chỉ đơn giản là lắp một ổ khóa cửa thật to, mà bạn cần đảm bảo **3 điều cùng lúc**:

1. **Không để người lạ nhìn trộm hoặc lấy mất vàng** → Trong an ninh mạng, đây là **Confidentiality (Tính bảo mật)**. Ví dụ: mật khẩu, tin nhắn riêng tư và thông tin thẻ ngân hàng chỉ người được phép mới đọc được.
2. **Không để ai lén đánh tráo vàng thật thành vàng giả hay sửa sổ ghi chép** → Đây là **Integrity (Tính toàn vẹn)**. Ví dụ: khi bạn chuyển 500.000đ, số tiền và số tài khoản nhận không bị kẻ gian sửa thành 5.000.000đ trên đường truyền.
3. **Khách đến mua đúng giờ mở cửa thì tiệm phải hoạt động bình thường** → Đây là **Availability (Tính sẵn sàng)**. Ví dụ: website ngân hàng hoặc cổng dịch vụ công không bị sập khi có hàng nghìn người truy cập cùng lúc.

> **Ghi nhớ nhanh:** Mọi giải pháp bảo mật — từ đặt mật khẩu mạnh, bật xác thực 2 lớp (2FA), mã hóa dữ liệu đến sao lưu dự phòng (backup) — đều xoay quanh việc bảo vệ ít nhất một trong ba trụ cột **C - I - A**.

---

## 3. Kiến thức cốt lõi

### 3.1. Mô hình CIA Triad

| Trụ cột | Tên tiếng Anh | Ý nghĩa cốt lõi | Nguy cơ thường gặp | Cách bảo vệ phổ biến |
| --- | --- | --- | --- | --- |
| **C** | Confidentiality (Bảo mật) | Chỉ người có quyền mới xem được dữ liệu | Rò rỉ mật khẩu, nghe lén mạng Wi-Fi công cộng, email lừa đảo | Mã hóa (HTTPS/AES), phân quyền truy cập, 2FA |
| **I** | Integrity (Toàn vẹn) | Dữ liệu chính xác, không bị sửa đổi trái phép | Kẻ gian sửa hóa đơn, chèn mã độc vào file cài đặt | Hàm băm (SHA-256), chữ ký số, kiểm tra quyền ghi |
| **A** | Availability (Sẵn sàng) | Hệ thống và dữ liệu truy cập được khi cần | Tấn công DDoS làm sập web, ransomware khóa dữ liệu | Sao lưu định kỳ (Backup), tường lửa, cân bằng tải |

### 3.2. Các đội ngũ trong nghề An ninh mạng

- **Blue Team (Đội phòng thủ):** Giám sát hệ thống, đọc log, chặn tấn công và khôi phục khi xảy ra sự cố (ví dụ: chuyên viên SOC).
- **Red Team (Đội tấn công giả lập):** Được doanh nghiệp **cấp phép hợp pháp** để tìm lỗ hổng trước kẻ xấu và đề xuất cách vá.
- **Purple Team (Đội phối hợp):** Cầu nối giúp Red Team và Blue Team chia sẻ phát hiện để nâng cấp năng lực phòng thủ nhanh hơn.

> **Lưu ý đạo đức & pháp lý:** Trong suốt khóa học, bạn **chỉ thực hành** trên máy cá nhân, máy ảo Lab của chính mình hoặc nền tảng được cấp phép rõ ràng. Tuyệt đối không quét hay thử nghiệm lên hệ thống của người khác khi chưa có sự đồng ý.

### 3.3. Lệnh Terminal đầu tiên trên Linux & Windows

Dân an ninh mạng thường làm việc bằng dòng lệnh vì nhanh, rõ ràng và dễ tự động hóa.

**Trên Linux / macOS (Bash):**

```bash
# Xem bạn đang đăng nhập bằng tài khoản nào
whoami

# Xem tên máy tính và phiên bản hệ điều hành
hostname
uname -a

# Xem bạn đang đứng ở thư mục nào
pwd
```

**Trên Windows (PowerShell):**

```powershell
# Xem tên tài khoản hiện tại
whoami

# Xem tên máy tính và phiên bản Windows
hostname
Get-ComputerInfo | Select-Object WindowsProductName, OsVersion

# Xem thư mục hiện tại
Get-Location
```

---

## 4. Bài tập trắc nghiệm

### Câu 1: Một website thương mại điện tử bị tấn công DDoS khiến khách hàng không thể truy cập suốt 3 giờ. Trụ cột nào của CIA Triad bị ảnh hưởng trực tiếp nhất?
- [ ] A. Confidentiality (Tính bảo mật)
- [ ] B. Integrity (Tính toàn vẹn)
- [x] C. Availability (Tính sẵn sàng)
- [ ] D. Authentication (Xác thực)
> **Giải thích:** DDoS làm quá tải máy chủ khiến người dùng hợp lệ không thể truy cập dịch vụ khi cần, vì vậy trụ cột bị ảnh hưởng trực tiếp là **Availability (Tính sẵn sàng)**.

### Câu 2: Khi bạn tải một bộ cài đặt từ Internet và kiểm tra mã băm SHA-256 để chắc chắn file chưa bị ai chèn mã độc, bạn đang bảo vệ trụ cột nào?
- [ ] A. Confidentiality (Tính bảo mật)
- [x] B. Integrity (Tính toàn vẹn)
- [ ] C. Availability (Tính sẵn sàng)
- [ ] D. Scalability (Khả năng mở rộng)
> **Giải thích:** Mã băm (hash) SHA-256 giúp phát hiện bất kỳ thay đổi nào dù chỉ 1 bit trong tệp tin, đảm bảo dữ liệu giữ nguyên vẹn (**Integrity**).

### Câu 3: Nhóm chuyên gia được doanh nghiệp thuê và ký văn bản cho phép giả lập tấn công nhằm tìm lỗ hổng trước tin tặc được gọi là gì?
- [ ] A. Blue Team
- [x] B. Red Team
- [ ] C. Support Team
- [ ] D. Hacker mũ đen
> **Giải thích:** **Red Team** thực hiện kiểm thử xâm nhập / tấn công giả lập hợp pháp trong phạm vi được ủy quyền để giúp tổ chức phát hiện điểm yếu.

### Câu 4: Trên cả Linux (Bash) lẫn Windows (PowerShell), câu lệnh nào dùng để kiểm tra tên tài khoản bạn đang đăng nhập?
- [ ] A. `pwd`
- [ ] B. `hostname`
- [x] C. `whoami`
- [ ] D. `ls`
> **Giải thích:** Lệnh `whoami` hoạt động giống nhau trên cả Linux, macOS và Windows, trả về tài khoản người dùng hiện tại.

### Câu 5: Một nhân viên làm lộ file Excel chứa danh sách số điện thoại và mật khẩu khách hàng lên nhóm chat công khai. Đây là sự cố vi phạm trụ cột nào đầu tiên?
- [x] A. Confidentiality (Tính bảo mật)
- [ ] B. Availability (Tính sẵn sàng)
- [ ] C. Backup (Sao lưu)
- [ ] D. Routing (Định tuyến)
> **Giải thích:** Dữ liệu nhạy cảm bị tiết lộ cho những người không được phép xem là điển hình của việc vi phạm **Confidentiality (Tính bảo mật)**.

---

## 5. Hướng dẫn Lab từng bước

Trong bài Lab nhẹ nhàng hôm nay, bạn sẽ làm quen với công cụ dòng lệnh ngay trên máy tính cá nhân của mình (an toàn 100%, không thay đổi cấu hình hệ thống).

### Bước 1: Mở cửa sổ dòng lệnh
- **Nếu dùng Windows:** Nhấn phím `Windows`, gõ `PowerShell` rồi nhấn **Enter**.
- **Nếu dùng Linux:** Nhấn tổ hợp phím `Ctrl + Alt + T`.
- **Nếu dùng macOS:** Nhấn `Cmd + Space`, gõ `Terminal` rồi nhấn **Enter**.

### Bước 2: Kiểm tra danh tính và vị trí thư mục hiện tại
Gõ lần lượt các lệnh sau và quan sát kết quả trả về trên màn hình:

```bash
whoami
hostname
pwd
```

*(Trên Windows PowerShell, lệnh `pwd` cũng dùng được tương tự `Get-Location`.)*

### Bước 3: Kiểm tra ngày giờ hệ thống (kỹ năng cực kỳ quan trọng khi đọc log)
Trong điều tra sự cố, mọi dòng nhật ký đều gắn với dấu thời gian. Hãy xem đồng hồ hệ thống:

```bash
# Linux / macOS
date
```

```powershell
# Windows PowerShell
Get-Date
```

### Bước 4: Tự ghi chép 1 ví dụ CIA Triad của riêng bạn
Hãy nhìn sang ô **Ghi chú cá nhân** bên cạnh và ghi lại 3 dòng ngắn:
- Tên tài khoản (`whoami`) và hệ điều hành bạn đang dùng.
- 1 ví dụ thực tế về **C**, **I**, **A** trong chiếc điện thoại hoặc máy tính của chính bạn (ví dụ: Face ID, mã OTP, iCloud Backup).
- Nếu có khái niệm nào chưa rõ, dùng nút **Copy câu hỏi hỏi sâu** để hỏi thêm Gemini Notebook.
