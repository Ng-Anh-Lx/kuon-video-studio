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
- Chọn chuyển cảnh riêng cho từng cảnh: mờ dần, cắt thẳng, hòa tan, thu phóng, trượt, whip, làm mờ hoặc glitch; chỉnh hướng, thời lượng 0,1–1,5 giây, easing và cường độ.
- Cắt điểm bắt đầu/kết thúc video nguồn; đoạn đã chọn lặp lại nếu dài hơn thời lượng cảnh.
- Hoàn tác/làm lại tối đa 50 thay đổi, nhân bản cảnh, kéo thả sắp xếp hoặc dùng Alt + ↑/↓.
- Nạp ảnh/video và nhạc nền trực tiếp từ thiết bị; kiểm tra kích thước, định dạng, nội dung và metadata trước khi dùng. Media được xử lý cục bộ theo mặc định; khi chủ động lưu dự án lên tài khoản, ảnh, video và nhạc sẽ được tải lên Supabase Storage.
- Xem trước theo dòng thời gian dùng chung bộ dựng Canvas với bộ xuất WebM; media được chuẩn bị từng cảnh để giảm bộ nhớ. Bố cục chữ, crop, điểm lấy nét, thu phóng và hiệu ứng dùng chung giữa xem trước và xuất. Hoà tan thật sự trộn khung hình cuối của cảnh trước với cảnh hiện tại; khung hình cảnh trước được giữ tĩnh trong thời gian chuyển.
- Lưu metadata dự án trên thiết bị và Blob media trong IndexedDB để khôi phục sau khi tải lại trang. Nếu lưu Blob thất bại, media hiện tại được giữ nguyên; nếu metadata không lưu được, ứng dụng báo rõ thay đổi có thể mất khi tải lại.
- Tùy chọn xuất 720p/1080p, 30/60 FPS và bitrate 5/8/12 Mbps; hiển thị ước tính dung lượng, cảnh báo cấu hình nặng và cảnh báo khi kết quả bitrate của MediaRecorder thấp đáng kể so với lựa chọn. Kết quả phân biệt FPS mục tiêu, FPS vẽ Canvas và FPS mã hóa WebM; FPS mã hóa không được đo trực tiếp trong ứng dụng. MP4 chưa được hỗ trợ.
- Trước khi khởi tạo MediaRecorder, ứng dụng lần lượt giải mã và dựng thử nội dung từng cảnh; ảnh/video thiếu, lỗi codec hoặc không dựng được sẽ dừng xuất với thông báo cảnh cụ thể, thay vì âm thầm xuất nền minh họa. Media được tải lại theo từng cảnh khi xuất để hạn chế bộ nhớ, nên bước kiểm tra có thể làm tăng thời gian bắt đầu. Xuất có thể hủy; nếu tab chuyển sang nền, ứng dụng giải thích và tự hủy để tránh ghi sai.
- Bộ xuất giữ các chunk WebM trong bộ nhớ cho tới khi ghép tệp. Dung lượng hiển thị chỉ ước tính phần video, chưa tính âm thanh/container; cấu hình nặng hoặc tệp dự kiến từ 128 MiB sẽ có khuyến nghị giảm tải. Đây là cảnh báo, không phải giới hạn dung lượng hay bảo đảm máy đủ bộ nhớ.
- Preview và export dùng cùng thiết lập chuyển cảnh; dữ liệu chuyển cảnh kiểu cũ vẫn được hỗ trợ.
- Mixer: âm lượng video nguồn theo cảnh, âm lượng nhạc nền và tổng, fade-in/fade-out, điểm cắt nhạc và ducking theo cảnh video. Preview có thể nghe bản phối; bộ nén giúp kiểm soát đỉnh khi xuất.
- Tự chọn codec WebM mà trình duyệt báo hỗ trợ. Không có bước chuyển mã MP4.
- Admin quản lý khuôn được xuất bản và phân quyền tài khoản qua Supabase.

## Tài khoản và quyền quản trị

Màn hình tài khoản dùng Supabase Auth; các tệp video vẫn chỉ xử lý trong trình duyệt. Để bật đăng ký/đăng nhập:

1. Tạo một dự án Supabase, rồi lấy Project URL và publishable key trong phần API của dự án.
2. Điền hai giá trị đó vào `supabase-config.js`. Chỉ dùng publishable key ở trình duyệt; không đưa `service_role` key hay mật khẩu cơ sở dữ liệu vào mã nguồn.
3. Chạy nội dung `supabase/setup.sql` một lần trong Supabase Dashboard → SQL Editor.
4. Trong Authentication → URL Configuration, đặt Site URL là website production và thêm đúng các URL mà ứng dụng dùng vào Redirect URLs. Local: `http://localhost:5173/account.html` cho xác nhận email và `http://localhost:5173/account.html?password-reset=1` cho khôi phục mật khẩu. Thay `localhost:5173` bằng origin production tương ứng; ưu tiên URL cụ thể thay vì wildcard rộng. Xem [tài liệu Redirect URLs của Supabase](https://supabase.com/docs/guides/auth/redirect-urls).
5. Trang chỉ cho đặt mật khẩu mới sau khi Supabase xác nhận phiên `PASSWORD_RECOVERY`; nếu liên kết lỗi hoặc hết hạn, người dùng có thể yêu cầu liên kết mới. Thời gian chờ gửi lại 60 giây chỉ áp dụng ở giao diện và chỉ bắt đầu khi Supabase chấp nhận yêu cầu; hãy cấu hình giới hạn gửi thực tế trong Supabase.
6. Đăng ký tài khoản trên trang Tài khoản và xác nhận email. Nếu chưa nhận được thư, màn hình xác nhận cho phép gửi lại sau thời gian chờ 60 giây kể từ khi Supabase chấp nhận yêu cầu; Supabase vẫn là nơi thực thi giới hạn gửi thực tế.
7. Để cấp quyền quản trị ban đầu, thay email trong câu lệnh sau rồi chạy trong SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where lower(email) = lower('email-cua-ban@example.com')
);
```

Sau đó đăng nhập lại. Tài khoản admin sẽ vào `admin.html`; các tài khoản khác vào phòng dựng. Vai trò `admin` không thể tự cấp từ trình duyệt; quyền chỉ được đổi bằng SQL của chủ dự án hoặc công cụ quản trị được bảo vệ.

8. Trong Supabase Dashboard → Authentication settings, đặt độ dài mật khẩu tối thiểu là 8 ký tự để khớp với kiểm tra bắt buộc ở giao diện. Thước đo độ mạnh và cảnh báo mật khẩu phổ biến trên trang chỉ mang tính hướng dẫn; Supabase Auth mới thực thi chính sách. Bật Leaked password protection nếu gói dự án hỗ trợ. Giao diện hiện không bắt buộc nhóm ký tự cụ thể; chỉ bật yêu cầu thêm chữ/số/ký hiệu khi đã cập nhật kiểm tra và hướng dẫn tương ứng. Xem [tài liệu bảo mật mật khẩu Supabase](https://supabase.com/docs/guides/auth/password-security).

Để bật quản lý khuôn và tài khoản, chạy thêm `supabase/admin-features.sql` trong SQL Editor. Trang admin sau đó cho phép thêm/sửa/xóa và xuất bản khuôn; xem tài khoản và đổi vai trò của người khác. Chỉ khuôn đã xuất bản mới xuất hiện trong phòng dựng. Các thao tác quản trị yêu cầu tài khoản có role `admin`, TOTP đã xác minh và phiên AAL2; sau khi cập nhật mã, chạy lại SQL này để áp dụng enforcement mới.

### Checklist bảo mật khi triển khai

- **CAPTCHA:** ứng dụng hỗ trợ Cloudflare Turnstile cho đăng nhập, đăng ký, khôi phục mật khẩu và gửi lại email. Tạo widget cho hostname production, điền site key công khai vào `turnstileSiteKey` trong `supabase-config.js`, rồi bật CAPTCHA trong Supabase Dashboard → Authentication → Bot and Abuse Protection và lưu Turnstile secret ở đó. Không đưa secret vào JavaScript hoặc Git. Để tắt CAPTCHA, để site key rỗng; nếu đã bật Supabase CAPTCHA, cấu hình cả hai phía trước khi phát hành. Xem [hướng dẫn CAPTCHA của Supabase](https://supabase.com/docs/guides/auth/auth-captcha).
- **Giới hạn Auth:** kiểm tra định kỳ các giới hạn trong Supabase Dashboard → Authentication → Rate Limits, gồm đăng nhập, đăng ký và các yêu cầu gửi email/khôi phục. Giới hạn cụ thể phụ thuộc cấu hình và gói Supabase; frontend không phải cơ chế rate limit đáng tin cậy. Tham khảo [tài liệu rate limits](https://supabase.com/docs/guides/auth/rate-limits).
- **Email:** bật xác nhận email theo chính sách tài khoản của dự án, kiểm tra template xác nhận và khôi phục cùng Redirect URLs. Với production, cấu hình SMTP riêng đã xác thực domain (SPF/DKIM) và kiểm tra giới hạn gửi email; SMTP mặc định của Supabase chỉ dành cho thử nghiệm. Không thể xác nhận trạng thái Dashboard chỉ từ mã nguồn. Xem [hướng dẫn SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
- **MFA admin:** Trang quản trị yêu cầu admin thiết lập TOTP lần đầu hoặc xác minh mã ở các lần đăng nhập sau. Hàm `is_current_user_admin()` chỉ cấp quyền khi JWT đạt `aal2`, phương thức xác thực mới nhất là `totp`, và tài khoản còn TOTP đã xác minh; RLS, RPC phân quyền và API tạo khuôn AI đều dựa vào kiểm tra phía server này. Chạy lại `supabase/admin-features.sql` sau khi cập nhật. Trong Supabase Dashboard → Authentication → Multi-Factor Authentication, bảo đảm xác minh TOTP không bị tắt. Ứng dụng không có đường bỏ qua MFA hoặc tự gỡ yếu tố đã xác minh; chuẩn bị quy trình khôi phục do chủ dự án quản lý và duy trì hơn một quản trị viên có thiết bị TOTP hoạt động. Xem [tài liệu Supabase MFA](https://supabase.com/docs/guides/auth/auth-mfa).
- **HTTP headers:** `vercel.json` thiết lập CSP, HSTS và chống nhúng trang. CSP cho phép các nguồn hiện dùng (Supabase, jsDelivr, Google Fonts và Turnstile); nếu đổi Supabase project hoặc thêm dịch vụ bên thứ ba, cập nhật allowlist và kiểm tra lại trên deployment.
- **Supabase JS:** dùng phiên bản `2.120.0` được ghim cùng SRI. Khi nâng cấp, lấy hash mới đúng với tệp UMD đã ghim và kiểm tra lại luồng Auth trước khi phát hành.

## Công cụ AI

Các giao diện AI hiện được ẩn và endpoint bị tắt mặc định. Khi muốn dùng lại, bỏ thuộc tính `hidden` khỏi khu vực AI trong `admin.html` và nút trợ lý trong `index.html`, rồi đặt `AI_FEATURES_ENABLED=true` trong Vercel. Trang quản trị có AI tạo khuôn edit từ mô tả; người quản trị xem lại và lưu thành bản nháp trước khi xuất bản. Phòng dựng có trợ lý gợi ý cách dựng và sửa chữ cho cảnh đang chọn. Cả hai yêu cầu đăng nhập; tính năng tạo khuôn chỉ dành cho admin. Mỗi tài khoản có tối đa 20 yêu cầu AI mỗi ngày theo UTC.

Để bật AI, chạy `supabase/ai-features.sql` trong Supabase SQL Editor sau `supabase/admin-features.sql`. Trong Vercel Project Settings → Environment Variables, thêm `OPENAI_API_KEY`, `SUPABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY` cho từng môi trường cần dùng. Có thể đặt `OPENAI_MODEL`; mặc định là `gpt-6-luna`. `SUPABASE_SERVICE_ROLE_KEY` chỉ được dùng phía máy chủ để chốt/hoàn quota; tuyệt đối không đặt trong `supabase-config.js`, JavaScript phía trình duyệt, GitHub hay chat. API keys chỉ được đọc trong function phía máy chủ tại `api/ai.js`. Cần dùng API key của OpenAI Platform; phí API được tính riêng theo mức sử dụng và khác với gói ChatGPT. Chỉ bật `AI_FEATURES_ENABLED=true` khi muốn cho phép endpoint gửi yêu cầu và phát sinh phí API.

Mỗi yêu cầu hợp lệ sẽ đặt trước một lượt quota nguyên tử. Lượt được tính khi AI trả về kết quả hợp lệ; lỗi phía OpenAI, timeout hoặc phản hồi không hợp lệ sẽ hoàn lượt qua RPC chỉ dành cho `service_role`. Yêu cầu sai, chưa đăng nhập hoặc không có quyền admin không đặt quota. Lượt được đặt trước nhưng tiến trình máy chủ bị dừng đột ngột có thể vẫn được tính.

Khi chạy local, dùng `vercel dev` để bật cả website lẫn `/api/ai`. Máy chủ tĩnh `python -m http.server` chỉ phục vụ tệp giao diện, nên endpoint AI sẽ không hoạt động khi dùng cách đó. Nội dung prompt và chat được gửi tới OpenAI để tạo phản hồi; endpoint yêu cầu không lưu phản hồi hội thoại.

## Kiểm thử

Chạy `npm test` (Node.js 20 trở lên) để kiểm tra thao tác cảnh, transition, mixer âm thanh, ước tính xuất, cảnh media không khả dụng và luồng quota AI bằng mock; các bài kiểm thử không gọi Supabase hoặc OpenAI thật. Chạy `npm run test:export` để kiểm tra bằng MediaRecorder thật trong Chrome đã cài trên máy: các cấu hình 720p/1080p và 30/60 FPS, ba tỷ lệ khung hình, phát hết tệp tải xuống, giải mã âm thanh nhạc nền, kiểm tra hoà tan qua pixel preview và WebM, từ chối đầu ra không giải mã được, xử lý lỗi recorder và hủy khi đang chuẩn bị media hoặc ghi. FPS giải mã được đo trong test khi phát lại tệp; đây không phải FPS mã hóa được ứng dụng báo cáo hay cam kết tốc độ trên thiết bị khác. Để kiểm tra RLS với tài khoản anon, user và admin trên Supabase local, áp dụng các SQL setup/migration theo thứ tự `setup.sql`, `admin-features.sql`, `projects.sql`, `ai-features.sql`, rồi chạy `supabase test db`. Các fixture trong `supabase/tests/rls.test.sql` được rollback và không dùng dữ liệu production. `app.js` vẫn điều phối giao diện và xuất video; logic cảnh, transition và quy tắc mixer thuần nằm trong `src/editor/scene-manager.js`, `src/renderer/transitions.js` và `src/renderer/audio-mixer.js`.

Để lưu dự án và media trực tuyến, chạy hoặc chạy lại `supabase/projects.sql` trong SQL Editor sau `setup.sql` và `admin-features.sql`. Migration bổ sung các cột snapshot khuôn, dung lượng audio, `audio_settings` cùng các cột âm lượng tương thích với dự án cũ. Khi đã đăng nhập, dự án và media thuộc tài khoản sẽ được lưu trong Supabase Storage riêng tư. Ứng dụng hiển thị tiến độ tải tệp, áp dụng ngân sách 500 MB phía trình duyệt, giữ tối đa 10 phiên bản dự án và SQL giới hạn mỗi object ở 100 MiB. Ngân sách tổng phía trình duyệt không thay thế quota phía máy chủ.

### Thư viện và dự án đã lưu

Thư viện giữ bản sao các khuôn đã tải thành công trong bộ nhớ trình duyệt. Khi chưa có bản cache, ứng dụng dùng các khuôn dựng sẵn; nếu Supabase tạm thời không truy cập được, khuôn đã lưu vẫn dùng được. Cache chỉ có trên thiết bị/trình duyệt đó.

Để dự án trực tuyến giữ nguyên thiết kế khuôn khi khuôn bị gỡ xuất bản hoặc xóa, chạy `supabase/projects.sql` sau `supabase/setup.sql` và `supabase/admin-features.sql`. Migration bổ sung `template_snapshot`, dung lượng audio, mixer, các cột âm lượng tương thích, bảng lịch sử có RLS và tự sao chép dữ liệu khuôn cho dự án cũ nếu khuôn tương ứng vẫn còn trong `public.templates`. Với dự án cũ đã mất khuôn, ứng dụng vẫn mở các cảnh đã lưu bằng giao diện dự phòng. Trang admin hỗ trợ xem trước khuôn, nhân bản khuôn, cảnh báo thay đổi chưa lưu và xác nhận xóa.

## Giới hạn

Xuất video phụ thuộc hỗ trợ Canvas capture stream, MediaRecorder và Web Audio của trình duyệt; Chrome/Edge bản mới thường phù hợp. Thời lượng, kích thước và tốc độ xuất tùy thiết bị. Dung lượng ước tính dựa trên bitrate video đã chọn, không gồm âm thanh/container; bitrate trung bình toàn tệp dùng thời lượng metadata WebM nếu có, nếu không dùng khoảng thời gian ghi thực tế rồi mới fallback sang timeline. `videoBitsPerSecond` của MediaRecorder là mức encoder báo, không phải phép đo bitrate video thuần sau mã hóa. Ứng dụng phân biệt FPS mục tiêu và FPS vẽ Canvas ước tính, nhưng ghi rõ FPS mã hóa WebM chưa được đo trực tiếp; API MediaRecorder không cung cấp số liệu đó. FPS giải mã trong bộ test là phép đo phát lại trên trình duyệt kiểm thử, không thay thế FPS mã hóa cho toàn bộ tệp. Ducking dựa trên cảnh video có âm lượng nguồn lớn hơn 0, không phân tích tín hiệu âm thanh; preview video vẫn tắt tiếng để tránh tự phát âm thanh. Ứng dụng dừng xuất nếu media đã chọn không thể khôi phục, giải mã hoặc phát; tệp WebM cũng phải giải mã được ít nhất khung hình đầu tiên trước khi được báo xuất thành công. Metadata thời lượng WebM có thể không khả dụng, nhưng lỗi giải mã không còn được coi là thời lượng ước tính hợp lệ.

Đây là ứng dụng phía trình duyệt kết hợp Supabase. Tài khoản và lưu dự án trực tuyến là tùy chọn; phần dựng và xuất WebM vẫn chạy trên thiết bị của người dùng. Xem trước và xuất dùng chung bộ dựng Canvas để hạn chế khác biệt hình ảnh; một số khác biệt nhỏ vẫn có thể đến từ khả năng giải mã media, font và mã hóa của trình duyệt. Ứng dụng chưa hỗ trợ xuất MP4.
