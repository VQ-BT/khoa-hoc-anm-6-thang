# Hệ thống tệp & Phân quyền trên Linux / Windows

## 1. Mục tiêu

Sau khi hoàn thành bài học này, bạn sẽ có thể:

- Nắm được cách tổ chức **cây thư mục** cơ bản trên Linux (từ gốc `/`) và Windows (theo ổ đĩa `C:\`).
- Đọc hiểu chuỗi quyền truy cập trên Linux như `-rwxr-xr--` và ý nghĩa của các số `755`, `644`, `600`.
- Biết cách áp dụng **Nguyên tắc quyền tối thiểu (Least Privilege)** trong thực tế.
- Tự tay tạo thư mục thực hành, kiểm tra và chỉnh sửa quyền đọc/ghi/thực thi an toàn bằng dòng lệnh.

---

## 2. Giải thích dễ hiểu kèm ví dụ đời thường

Hãy tưởng tượng hệ điều hành giống như một **tòa nhà văn phòng lớn**:

- Mỗi **thư mục** là một căn phòng, và mỗi **tệp tin** là một cuốn sổ hồ sơ bên trong phòng đó.
- **Quyền truy cập (Permissions)** chính là chiếc thẻ từ quy định ai được làm gì với từng cuốn sổ:
  - **Đọc (`r` - read):** Được mở sổ ra xem nội dung.
  - **Ghi (`w` - write):** Được sửa hoặc xóa nội dung trong sổ.
  - **Thực thi (`x` - execute):** Được phép chạy tệp đó như một chương trình (hoặc bước vào bên trong thư mục).

Trên Linux, mỗi tệp luôn xét quyền cho **3 nhóm người**:
1. **Chủ sở hữu (Owner / `u`):** Người tạo ra tệp (ví dụ: bạn).
2. **Nhóm (Group / `g`):** Đồng nghiệp cùng phòng ban.
3. **Người khác (Others / `o`):** Tất cả tài khoản còn lại trên máy.

> **Ví dụ bảo mật:** File chìa khóa SSH cá nhân (`id_rsa`) giống như chìa khóa két sắt. Chỉ mình bạn được phép đọc (`600`), nếu bạn lỡ đặt quyền `777` (ai cũng xem/sửa được) thì ngay cả phần mềm SSH cũng sẽ từ chối sử dụng vì quá nguy hiểm!

---

## 3. Kiến thức cốt lõi

### 3.1. Các thư mục quan trọng trên Linux cần nhớ sớm

| Thư mục | Vai trò chính | Lưu ý dưới góc nhìn An ninh mạng |
| --- | --- | --- |
| `/` | Thư mục gốc (root directory) | Mọi tệp và ổ đĩa đều nằm dưới nhánh `/` |
| `/home/<ten>` | Thư mục cá nhân của người dùng | Thường chứa cấu hình ứng dụng, lịch sử lệnh, khóa SSH |
| `/etc` | Chứa tệp cấu hình hệ thống | Ví dụ: `/etc/passwd` (danh sách user), `/etc/ssh/sshd_config` |
| `/var/log` | Lưu nhật ký hệ thống & dịch vụ | "Mỏ vàng" của Blue Team khi truy vết đăng nhập, lỗi, tấn công |
| `/tmp` | Thư mục tạm thời | Ai cũng có quyền ghi nên kẻ tấn công hay lén đặt script tạm ở đây |

### 3.2. Bảng quy đổi quyền Linux sang con số (`chmod`)

| Ký hiệu | Tên tiếng Anh | Giá trị số | Ý nghĩa |
| --- | --- | --- | --- |
| `r` | Read | **4** | Xem nội dung tệp / liệt kê thư mục |
| `w` | Write | **2** | Sửa đổi tệp / tạo hoặc xóa tệp trong thư mục |
| `x` | Execute | **1** | Chạy chương trình / đi vào thư mục (`cd`) |
| `-` | None | **0** | Không có quyền |

Cách cộng nhanh:
- `7` = `4 + 2 + 1` = `rwx` (đầy đủ quyền)
- `6` = `4 + 2` = `rw-` (đọc và ghi)
- `5` = `4 + 1` = `r-x` (đọc và thực thi)
- `4` = `4` = `r--` (chỉ đọc)
- `0` = `---` (không có quyền nào)

Ví dụ phổ biến:
- **`600` (`rw-------`):** Tệp bí mật cá nhân (mật khẩu, khóa SSH).
- **`644` (`rw-r--r--`):** Tệp văn bản/cấu hình bình thường (bạn sửa được, người khác chỉ đọc).
- **`755` (`rwxr-xr-x`):** Thư mục hoặc script dùng chung (bạn toàn quyền, người khác đọc và chạy).

### 3.3. Câu lệnh thao tác tệp & phân quyền

**Trên Linux / macOS (Bash):**

```bash
# Liệt kê chi tiết tệp kèm quyền truy cập
ls -la

# Tạo thư mục thực hành và di chuyển vào trong
mkdir -p lab-anm-day02 && cd lab-anm-day02

# Tạo tệp bí mật mẫu và xem quyền mặc định
echo "bi-mat-thu-nghiem" > secret.txt
ls -l secret.txt

# Siết quyền chỉ cho chủ sở hữu đọc và ghi (600)
chmod 600 secret.txt
ls -l secret.txt
```

**Trên Windows (PowerShell / CMD):**

```powershell
# Liệt kê tệp và thư mục hiện tại
Get-ChildItem -Force

# Tạo thư mục thực hành và tệp mẫu
New-Item -ItemType Directory -Path "lab-anm-day02" -Force | Out-Null
Set-Location "lab-anm-day02"
Set-Content -Path "secret.txt" -Value "bi-mat-thu-nghiem"

# Xem danh sách phân quyền (ACL) của tệp trên Windows
Get-Acl secret.txt | Format-List
```

```cmd
:: Xem nhanh quyền NTFS bằng công cụ icacls trong CMD
icacls secret.txt
```

---

## 4. Bài tập trắc nghiệm

### Câu 1: Trong Linux, nếu một tệp có quyền `-rw-r-----`, người thuộc nhóm **Others** (người khác) có thể làm gì với tệp đó?
- [ ] A. Đọc và ghi tệp
- [ ] B. Chỉ đọc tệp
- [ ] C. Chạy tệp như chương trình
- [x] D. Không có quyền gì
> **Giải thích:** Chuỗi `-rw-r-----` tách thành: loại tệp (`-`), Owner (`rw-`), Group (`r--`), Others (`---`). Ba dấu gạch ngang nghĩa là Others không có quyền nào.

### Câu 2: Mức quyền dạng số nào là an toàn và phù hợp nhất cho tệp khóa bí mật cá nhân như `id_rsa`?
- [ ] A. `777`
- [ ] B. `755`
- [ ] C. `644`
- [x] D. `600`
> **Giải thích:** `600` (`rw-------`) chỉ cho phép chính chủ sở hữu đọc và ghi, ngăn hoàn toàn Group và Others truy cập vào khóa bí mật.

### Câu 3: Khi muốn xem nhật ký đăng nhập hoặc lỗi dịch vụ trên máy chủ Linux, bạn nên kiểm tra thư mục nào đầu tiên?
- [ ] A. `/tmp`
- [x] B. `/var/log`
- [ ] C. `/home`
- [ ] D. `/etc`
> **Giải thích:** `/var/log` là nơi Linux lưu trữ tập trung các tệp nhật ký (log) của hệ thống và dịch vụ mạng.

### Câu 4: Nguyên tắc **Least Privilege (Quyền tối thiểu)** khuyên chúng ta điều gì?
- [ ] A. Mọi nhân viên đều nên dùng tài khoản Administrator để làm việc cho nhanh
- [ ] B. Đặt quyền `777` cho thư mục dự án để tránh lỗi không mở được file
- [x] C. Chỉ cấp đúng những quyền tối thiểu cần thiết để người dùng hoàn thành công việc
- [ ] D. Không bao giờ cho phép người dùng đọc tệp cấu hình
> **Giải thích:** Cấp quyền tối thiểu giúp thu hẹp thiệt hại nếu một tài khoản bị lộ mật khẩu hoặc nhiễm mã độc.

### Câu 5: Trên Windows PowerShell, lệnh nào dùng để kiểm tra danh sách phân quyền (ACL) của một tệp tin?
- [ ] A. `chmod 600`
- [x] B. `Get-Acl`
- [ ] C. `whoami`
- [ ] D. `ls -la`
> **Giải thích:** Trong PowerShell, `Get-Acl <tên_tệp>` hiển thị Access Control List (chủ sở hữu và quyền của từng nhóm/tài khoản trên tệp).

---

## 5. Hướng dẫn Lab từng bước

Trong bài Lab này, bạn sẽ tự tạo một tệp giả lập "chìa khóa bí mật", kiểm tra quyền ban đầu và siết chặt lại theo đúng tiêu chuẩn bảo mật.

### Bước 1: Tạo thư mục thực hành riêng
Mở Terminal (Linux/macOS) hoặc PowerShell (Windows) và tạo một thư mục nháp để dễ dọn dẹp sau khi học xong:

```bash
mkdir -p ~/lab-anm-day02
cd ~/lab-anm-day02
```

### Bước 2: Tạo tệp mẫu và kiểm tra quyền mặc định
Tạo tệp `demo-secret.txt` và xem hệ điều hành đang gán quyền gì cho nó:

```bash
# Linux / macOS
echo "Day la du lieu nhay cam gia lap" > demo-secret.txt
ls -l demo-secret.txt
```

```powershell
# Windows PowerShell
Set-Content -Path "demo-secret.txt" -Value "Day la du lieu nhay cam gia lap"
Get-Acl demo-secret.txt | Format-List Owner, AccessToString
```

### Bước 3: Áp dụng phân quyền tối thiểu
- **Trên Linux / macOS:** Hãy chạy lệnh sau để chỉ mình bạn được đọc và ghi, sau đó kiểm tra lại xem kết quả có đổi thành `-rw-------` không:

```bash
chmod 600 demo-secret.txt
ls -l demo-secret.txt
```

- **Trên Windows (CMD hoặc PowerShell):** Hãy kiểm tra quyền chi tiết bằng `icacls` (chưa cần sửa ACL của hệ thống để tránh nhầm lẫn):

```cmd
icacls demo-secret.txt
```

### Bước 4: Thử nghiệm đổi quyền sang chỉ đọc (`400`) và dọn dẹp
Trên Linux/macOS, bạn có thể thử khóa tệp thành **chỉ đọc** rồi thử ghi đè để cảm nhận hệ điều hành bảo vệ tệp như thế nào:

```bash
chmod 400 demo-secret.txt
echo "thu ghi them" >> demo-secret.txt
```

*(Bạn sẽ thấy báo lỗi `Permission denied` — đó chính là lúc phân quyền hoạt động!)*

Sau khi quan sát xong, bạn có thể trả lại quyền `600` và xóa thư mục nháp nếu muốn:

```bash
chmod 600 demo-secret.txt
cd ~ && rm -rf ~/lab-anm-day02
```
