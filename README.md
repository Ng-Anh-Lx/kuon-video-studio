# Khuôn Video Studio

Ứng dụng web tĩnh để chọn khuôn, thay từng cảnh bằng ảnh/video riêng, chỉnh lời chữ và thời lượng, nghe nhạc nền tùy chọn, xem trước rồi xuất tệp video ngay trong trình duyệt.

## Chạy thử

Mở `index.html` bằng VS Code và dùng tiện ích Live Server, hoặc chạy máy chủ tĩnh tại thư mục này:

```powershell
python -m http.server 5173
```

Mở `http://localhost:5173`. Có thể mở tệp trực tiếp, nhưng localhost giúp các tính năng media hoạt động ổn định hơn.

## Tính năng bản đầu

- Ba khuôn dựng sẵn: Birthday Edit, Travel Diary và Memory Recap.
- Tỷ lệ dọc 9:16, vuông 1:1 hoặc ngang 16:9.
- Thêm, xóa, chọn cảnh; sửa tiêu đề, mô tả và thời lượng.
- Nạp ảnh/video và nhạc nền trực tiếp từ thiết bị; tệp không được tải lên máy chủ.
- Xem trước theo dòng thời gian và dựng tệp WebM bằng Canvas + MediaRecorder.
- Tự chọn codec WebM mà trình duyệt báo hỗ trợ. Không có bước chuyển mã MP4.
- Admin quản lý khuôn được xuất bản và phân quyền tài khoản qua Supabase.

## Tài khoản và quyền quản trị

Màn hình tài khoản dùng Supabase Auth; các tệp video vẫn chỉ xử lý trong trình duyệt. Để bật đăng ký/đăng nhập:

1. Tạo một dự án Supabase, rồi lấy Project URL và publishable key trong phần API của dự án.
2. Điền hai giá trị đó vào `supabase-config.js`. Chỉ dùng publishable key ở trình duyệt; không đưa `service_role` key hay mật khẩu cơ sở dữ liệu vào mã nguồn.
3. Chạy nội dung `supabase/setup.sql` một lần trong Supabase Dashboard → SQL Editor.
4. Trong Authentication → URL Configuration, thêm địa chỉ local và địa chỉ website đã triển khai vào danh sách Redirect URLs. Khi chạy theo hướng dẫn phía trên, địa chỉ tài khoản local là `http://localhost:5173/account.html`.
5. Đăng ký tài khoản trên trang Tài khoản và xác nhận email.
6. Để cấp quyền quản trị ban đầu, thay email trong câu lệnh sau rồi chạy trong SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where lower(email) = lower('email-cua-ban@example.com')
);
```

Sau đó đăng nhập lại. Tài khoản admin sẽ vào `admin.html`; các tài khoản khác vào phòng dựng. Vai trò `admin` không thể tự cấp từ trình duyệt; quyền chỉ được đổi bằng SQL của chủ dự án hoặc công cụ quản trị được bảo vệ.

Để bật quản lý khuôn và tài khoản, chạy thêm `supabase/admin-features.sql` trong SQL Editor. Trang admin sau đó cho phép thêm/sửa/xóa và xuất bản khuôn; xem tài khoản và đổi vai trò của người khác. Chỉ khuôn đã xuất bản mới xuất hiện trong phòng dựng. Bảng tài khoản và các thao tác đổi vai trò được giới hạn cho admin ở phía cơ sở dữ liệu.

## Giới hạn

Xuất video phụ thuộc hỗ trợ Canvas capture stream và MediaRecorder của trình duyệt; Chrome/Edge bản mới thường phù hợp. Thời lượng, kích thước và tốc độ xuất tùy thiết bị. Âm thanh gốc trong video nguồn chưa được trộn vào bản xuất; có thể thêm một tệp nhạc nền riêng. Các tệp đã chọn chỉ tồn tại trong phiên trình duyệt và không được lưu lâu dài sau khi tải lại trang.

Đây là MVP phía trình duyệt. Tài khoản Supabase là tùy chọn và cần cấu hình riêng; ứng dụng chưa có lưu dự án trực tuyến, tải media khuôn từ máy chủ hay xuất MP4.
