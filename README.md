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
- Chọn hiệu ứng riêng cho từng cảnh: None, Fade, Cut, Cross Dissolve, Zoom, Slide, Whip, Blur hoặc Glitch; chỉnh hướng, thời lượng 0,1–1,5 giây, easing và cường độ. Fade/Zoom/Slide/Whip/Blur/Glitch chạy ở cả đầu và cuối cảnh. Cross Dissolve vẫn xuất/preview đồng thời hai nguồn hình chuyển động trong đoạn overlap; khi dùng seek riêng lẻ hoặc media chưa sẵn sàng frame, bộ dựng có thể fallback sang khung hình Canvas đã chụp.
- Cắt điểm bắt đầu/kết thúc video nguồn; đoạn đã chọn lặp lại nếu dài hơn thời lượng cảnh.
- Hoàn tác/làm lại tối đa 50 thay đổi, nhân bản cảnh, kéo thả sắp xếp hoặc dùng Alt + ↑/↓.
- Timeline trực quan có thước thời gian và các track cảnh, lớp hình/video, âm thanh; clip lớp media được đặt theo thời gian toàn dự án, chọn clip sẽ mở cảnh tương ứng để chỉnh sửa. Có thể kéo sắp xếp cảnh và chỉnh thời lượng ngay trên track.
- Có thể thêm tối đa 12 clip ảnh/video/âm thanh độc lập trên toàn timeline, không gắn với một cảnh; chỉnh thời điểm, thời lượng, âm lượng, độ mờ và tốc độ phát. Khóa clip ngăn chỉnh sửa/xóa; ẩn chỉ tắt hình, mute tắt tiếng clip, còn solo chỉ phát âm thanh của các clip solo (kể cả audio các cảnh, video nguồn và nhạc nền đều bị tắt). Mỗi clip vẫn có hàng riêng; nhóm track tùy chỉnh và liên kết nhiều clip chưa được hỗ trợ. Các clip này được lưu cùng dự án, còn lớp media gắn với cảnh cũ vẫn giữ nguyên.
- Tối đa 16 keyframe mỗi cảnh điều khiển thu phóng, vị trí và độ mờ; có thể thêm điểm tại playhead và nội suy giữa các điểm. Ảnh có thêm preset lia/phóng. Mỗi cảnh có thể chọn Camera Shake, Zoom Impact, Flash, Impact Frame hoặc Motion Blur chạy theo các điểm nhấn nhạc đã phân tích. Bộ lọc màu, độ sáng và hiệu ứng chuyển động áp dụng đồng nhất cho xem trước và xuất.
- Hiển thị waveform nhạc nền và từng track âm thanh; waveform được giải mã tuần tự trên thiết bị, giới hạn tệp nguồn 100 MiB và bộ nhớ giải mã 128 MiB để tránh phân tích đồng thời nhiều tệp lớn.
- Nạp ảnh/video và nhạc nền trực tiếp từ thiết bị; kiểm tra kích thước, định dạng, nội dung và metadata trước khi dùng. Media được xử lý cục bộ theo mặc định; khi chủ động lưu dự án lên tài khoản, ảnh, video và nhạc sẽ được tải lên Supabase Storage.
- Xem trước theo dòng thời gian dùng chung bộ dựng Canvas với bộ xuất; MediaRecorder mã hóa WebM. Timeline Scheduler cung cấp clock theo một origin để mapping cảnh, scene source và clip độc lập; preview theo dõi drift/mốc frame, còn export tính deadline frame và số frame trễ. Media được chuẩn bị theo cảnh và nạp trước cảnh kế tiếp trong lúc ghi để hạn chế gián đoạn timeline. Bố cục chữ, crop, keyframe, chuyển động ảnh, bộ lọc và chuyển cảnh được dùng chung giữa xem trước và xuất. Trong lúc phát preview và export, Cross Dissolve tiếp tục dựng cảnh video outgoing và incoming theo thời gian của từng cảnh; khi chọn cảnh để seek riêng lẻ, fallback dùng khung hình Canvas đã chụp.
- Lưu metadata dự án trên thiết bị và lưu Blob ảnh/video/nhạc trong IndexedDB để có thể khôi phục sau khi tải lại trang. Nếu lưu Blob thất bại, media hiện tại được giữ nguyên; nếu metadata không lưu được, ứng dụng báo rõ thay đổi có thể mất khi tải lại.
- Tùy chọn xuất WebM hoặc MP4/H.264, 720p/1080p và 30/60 FPS; WebM nhận bitrate 5/8/12 Mbps. MP4 hỗ trợ hai chế độ: Quality dùng CRF/preset do người dùng chọn, còn Bitrate dùng VBR hoặc CBR với `-b:v`, `-maxrate` và `-bufsize`; chế độ này đồng bộ mục tiêu bitrate với tệp H.264. Các video và audio layer được đồng bộ theo Timeline Scheduler dùng chung cho Preview và Export: `start/end` xác định cửa sổ phát, video nguồn và clip độc lập dùng trim/speed để seek theo absolute timeline thay vì chạy tự do khỏi clock. Giới hạn WebM trung gian được điều chỉnh theo RAM trình duyệt là 128/200/256/300/400 MiB; FFmpeg kiểm tra giải mã toàn luồng trước khi đọc toàn bộ MP4 vào bộ nhớ JavaScript, giảm bản sao lớn còn sống trong bước kiểm tra. Đây vẫn là guard cấu hình, không thay thế phép đo RAM thiết bị. Có thể hủy xuất.
- Chỉnh âm lượng, fade-in/fade-out và tối đa 16 keyframe gain cho từng track âm thanh, gồm nhạc nền, video nguồn, lớp media theo cảnh và clip độc lập. Preview và export áp dụng cùng automation; bản phối thử phát nhạc, video nguồn và layer cùng lúc.
- Trộn âm thanh gốc trong video nguồn cùng nhạc nền tùy chọn khi xem thử và xuất.
- Tối đa 6 lớp ảnh/video/âm thanh bổ sung trên mỗi cảnh; video có thể chỉnh tốc độ và điểm cắt. Lớp hình ảnh phủ toàn khung; mỗi track có âm thanh được trộn vào bản phối và hỗ trợ waveform, fades cùng keyframe gain. Các lớp gắn với cảnh; track độc lập toàn dự án cho phép clip media chạy qua ranh giới cảnh.
- Ảnh tĩnh được chuẩn bị gần độ phân giải đầu ra (tối đa 1920 px cạnh dài trên thiết bị có trên 4 GiB RAM, 1280 px trên thiết bị yếu/không rõ RAM); cảnh báo chất lượng tính trên kích thước ảnh đã chuẩn bị.
- Chỉnh màu cho media chính gồm nhiệt độ, tint, exposure, contrast, highlights và shadows, kết hợp preset và độ sáng. Các điều chỉnh dùng Canvas CSS filters; highlights/shadows là xấp xỉ, chưa phải color curves hay xử lý màu theo không gian chuyên nghiệp.
- Hiệu ứng gaming theo beat có Camera Shake, Zoom Impact, Flash, Impact Frame và Motion Blur; tất cả được dựng chung giữa preview và export.
- Tạo phụ đề tự động từ nhạc nền bằng Whisper tiny chạy cục bộ, hoặc thêm/sửa phụ đề thủ công. Các dòng phụ đề được ghi trực tiếp lên hình và lưu cùng dự án.
- Phân tích nhạc nền bằng onset energy, ước lượng BPM và dựng beat grid; căn thời lượng cảnh theo mốc nhịp và kích hoạt hiệu ứng chuyển động ở từng cảnh. BPM/downbeat là kết quả ước lượng trên thiết bị, có thể chỉnh thủ công.
- Xuất bản khuôn công khai ngay lên thư viện cộng đồng. Chỉ cấu trúc cảnh, chữ và hiệu ứng được chia sẻ; không gồm tệp media riêng. Cần đăng nhập và xác nhận quyền chia sẻ.
- Hiển thị ước tính dung lượng, cảnh báo cấu hình nặng và bitrate WebM thấp. Kết quả phân biệt FPS mục tiêu, tốc độ vẽ Canvas và FPS mã hóa; FPS mã hóa không được đo trực tiếp trong ứng dụng.
- Trước khi ghi, ứng dụng giải mã và dựng thử nội dung từng cảnh; lỗi media chính sẽ dừng xuất với thông báo cảnh cụ thể. Tổng chunks MediaRecorder được giới hạn trước khi thêm vào bộ nhớ theo `deviceMemory` (128–400 MiB, hoặc 256 MiB khi không xác định); export dừng rõ ràng khi vượt ngưỡng, nhưng giới hạn này không đo RAM khả dụng thực tế.
- Bộ trộn có gain riêng, master gain và compressor/limiter trên bus đầu ra. Ducking điều chỉnh nhạc theo RMS đo từ âm thanh video/layer đang phát; đây là phát hiện mức tín hiệu, không phải nhận diện giọng nói. Có thể phân tích loudness nhạc theo K-weighting và gating EBU R128, rồi chuẩn hóa đến mục tiêu LUFS; true peak được ước lượng bằng nội suy 4× và gain bị giới hạn theo trần -1 dBTP.
- MP4/H.264 chuyển mã cục bộ bằng FFmpeg.wasm tải theo yêu cầu. Có chế độ Quality (CRF/preset) và chế độ Bitrate (VBR/CBR). Sau khi chuyển mã, ứng dụng kiểm tra H.264, yuv420p, kích thước, FPS và vị trí fast-start; nếu dự án có âm thanh, đầu ra bắt buộc có AAC với sample rate/kênh hợp lệ và thời lượng gần với timeline. FPS mã hóa được lấy từ metadata MP4 đã xác thực, không suy ra từ vòng lặp vẽ.
- Admin quản lý khuôn được xuất bản và phân quyền tài khoản qua Supabase.

### Giai đoạn 3: xuất, phụ đề và chia sẻ

- Xuất MP4/H.264 cần trình duyệt hỗ trợ WebAssembly và bộ nhớ đủ cho cả tệp WebM tạm lẫn FFmpeg. FFmpeg Core được tải từ jsDelivr khi người dùng chọn MP4; bản phân phối dùng giấy phép GPL-2.0-or-later. Nếu bộ mã hóa H.264 không có trong core tải về, ứng dụng báo lỗi thay vì tạo tệp sai định dạng.
- Whisper tiny (mô hình Xenova, giấy phép Apache-2.0) và thư viện Transformers.js được tải từ Hugging Face/jsDelivr khi người dùng yêu cầu chép lời lần đầu. Tệp âm thanh được giải mã, xử lý và chép lời trong trình duyệt; nội dung âm thanh không được gửi lên máy chủ. Tính năng hiện chép lời từ nhạc nền của dự án, tối đa 15 phút; chất lượng và thời gian phụ thuộc thiết bị.
- Migration `supabase/stage-three.sql` bổ sung lưu phụ đề và chính sách xuất bản khuôn cộng đồng. Chạy sau `supabase/setup.sql`, `supabase/admin-features.sql` và `supabase/projects.sql`. Khuôn cộng đồng được công khai ngay khi đăng; chỉ người sở hữu được sửa hoặc xóa khuôn của mình.
- CSP trong `vercel.json` cho phép tải thư viện/mô hình và chạy worker WebAssembly cần thiết. Khi thay CDN hoặc nguồn mô hình, cập nhật allowlist tương ứng và kiểm tra lại trên deployment.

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

Chạy `npm test` (Node.js 20 trở lên) để kiểm tra các mô-đun dựng và luồng quota AI bằng mock; các bài kiểm thử không gọi Supabase, OpenAI hoặc FFmpeg thật. Chạy `npm run test:export` để kiểm tra MediaRecorder trong Chromium: kích thước WebM, phát lại, âm thanh nhạc nền, Cross Dissolve giữa hai video chuyển động, lỗi MediaRecorder/FFmpeg và hủy xuất. Suite cũng có tích hợp MP4 H.264 thực tế cho VBR, CBR, Quality/CRF, track âm thanh độc lập, nhiều media layer và hủy trong lúc chuyển mã FFmpeg.

Bài A/V 30 giây dùng tín hiệu âm thanh tại giây 27 và điểm cắt hình; sai lệch đầu ra phải dưới 150 ms. Một bộ kiểm tra bổ sung khảo sát đồng bộ với nguồn WebM tổng hợp 30/60 FPS ở tốc độ 0,5×/1×/2× và có video layer. Các ngưỡng 80 ms ở 1× và 120 ms khi đổi tốc độ chỉ là mục tiêu khảo sát, chưa phải gate CI hay tiêu chuẩn chính thức. Các bài đã chạy trên Chrome và Edge, nhưng không chứng minh kết quả trên mọi thiết bị hoặc codec. Trên PowerShell, chạy riêng bằng Edge với `$env:PLAYWRIGHT_BROWSER_CHANNEL='msedge'; npm run test:export -- --grep='late audio cue aligned'`. FPS giải mã trong test không thay thế benchmark encoder trên mọi thiết bị.

GitHub Actions chạy `npm test`, `npm run test:export` và benchmark smoke 1080p60 12 giây khi có pull request vào `main` hoặc push lên `main`; xem trạng thái ở tab Checks. Nếu E2E thất bại, workflow lưu screenshot, video và trace Playwright làm artifact. Một lần chạy xanh chứng minh test đã chạy và đạt trên runner Ubuntu/Chrome đó, không chứng minh tính ổn định qua nhiều lần chạy hay nhiều hệ điều hành. Có thể chạy benchmark dài 96, 300 hoặc 360 giây thủ công từ Actions; JSON kết quả được lưu thành artifact. Benchmark trên runner dùng chung của GitHub không thay thế phép đo trên máy thật hoặc thiết bị RAM thấp.

Benchmark WebM 1080p60 96 giây trên Windows 11/Core 5 120U/16 GiB với workload tổng hợp mới đã xuất và giải mã toàn bộ tệp thành công: Canvas báo 56,6 FPS, nhưng playback chỉ trình bày 3.737 frame (38,95 FPS), dưới mục tiêu 60 FPS. Thời gian ghi là 96,6 giây; tổng thời gian gồm hai lượt xác thực đầy đủ là 293 giây. Peak lấy mẫu: 2.204,7 MiB Chrome working set, 1.617,7 MiB private bytes và 57 MiB JS heap. Lấy mẫu JS mỗi 250 ms đạt khoảng cách tối đa 274,6 ms; lấy mẫu tiến trình mỗi giây có khoảng cách tối đa 2.294 ms. Đây là một lần chạy cục bộ trên thiết bị 16 GiB, chưa phải kết quả CI hay thử nghiệm thiết bị RAM thấp. Kết quả JSON và thông tin workload: [benchmark-96s-complex-webm.json](./test/export/benchmark-96s-complex-webm.json).

Benchmark WebM 1080p60 trong 360 giây trước đó trên cùng máy đạt 59,9 FPS Canvas và không trễ deadline, nhưng dùng ảnh tĩnh tổng hợp 64×48 nên không đại diện tải media nhiều lớp. Giữ kết quả lịch sử tại [benchmark-360s-1080p60-webm.json](./test/export/benchmark-360s-1080p60-webm.json); không so sánh trực tiếp hai lần chạy như một phép đo A/B vì workload khác nhau.

Mỗi cảnh trong dự án có thể dài tối đa 30 giây; tối đa 12 cảnh cho tổng thời lượng 6 phút. Khuôn cộng đồng vẫn giới hạn 12 cảnh và 8 giây mỗi cảnh. `npm run benchmark:export` chạy benchmark Chromium riêng ở 1080p60; mặc định xuất WebM trong 96 giây, còn `EXPORT_BENCHMARK_SECONDS` chọn thời lượng từ 2 đến 360 giây và `EXPORT_BENCHMARK_FORMAT` chọn WebM hoặc MP4. Fixture gồm video tổng hợp có âm thanh, nhiều video media element và layer, tốc độ phát khác nhau, bộ lọc màu và Cross Dissolve. Benchmark đo thời gian ghi, giai đoạn FFmpeg, xác thực đầu ra, tổng thời gian, kích thước, throughput, FPS vẽ/mã hóa nếu có và số frame được trình bày khi phát lại toàn bộ tệp. Heap JS được lấy mẫu mỗi 250 ms; bộ nhớ tiến trình Chrome mỗi giây; JSON ghi số mẫu và khoảng cách lấy mẫu lớn nhất. Bộ nhớ có thể bỏ lỡ spike ngắn và không bao gồm đầy đủ GPU memory; WebM không cung cấp FPS mã hóa trực tiếp. Kết quả có thể lưu bằng `EXPORT_BENCHMARK_RESULT_PATH`; không có ngưỡng pass/fail vì kết quả phụ thuộc thiết bị. Fixture tổng hợp không chứng minh hiệu năng với media/codec thực tế, video 10–20 phút hoặc máy RAM thấp. Để kiểm tra RLS với tài khoản anon, user và admin trên Supabase local, áp dụng SQL theo thứ tự `setup.sql`, `admin-features.sql`, `projects.sql`, `stage-three.sql`, `ai-features.sql`, rồi chạy `supabase test db`. Các fixture được rollback và không dùng dữ liệu production.

Để lưu dự án và media trực tuyến, chạy hoặc chạy lại `supabase/projects.sql` trong SQL Editor sau `setup.sql` và `admin-features.sql`. Migration bổ sung các cột snapshot khuôn, dung lượng audio, `audio_settings`, điểm nhấn nhạc, track độc lập `timeline_clips` cùng các cột âm lượng tương thích với dự án cũ. Fade và keyframe âm lượng lưu trong JSONB cảnh/track, không cần migration schema riêng. Khi đã đăng nhập, dự án và media thuộc tài khoản sẽ được lưu trong Supabase Storage riêng tư. Ứng dụng hiển thị tiến độ tải tệp, áp dụng ngân sách 500 MB phía trình duyệt, giữ tối đa 10 phiên bản dự án và SQL giới hạn mỗi object ở 100 MiB. Ngân sách tổng phía trình duyệt không thay thế quota phía máy chủ.

### Thư viện và dự án đã lưu

Thư viện giữ bản sao các khuôn đã tải thành công trong bộ nhớ trình duyệt. Khi chưa có bản cache, ứng dụng dùng các khuôn dựng sẵn; nếu Supabase tạm thời không truy cập được, khuôn đã lưu vẫn dùng được. Cache chỉ có trên thiết bị/trình duyệt đó.

Để dự án trực tuyến giữ nguyên thiết kế khuôn khi khuôn bị gỡ xuất bản hoặc xóa, chạy `supabase/projects.sql` sau `supabase/setup.sql` và `supabase/admin-features.sql`. Migration bổ sung `template_snapshot`, dung lượng audio, mixer, các cột âm lượng tương thích, bảng lịch sử có RLS và tự sao chép dữ liệu khuôn cho dự án cũ nếu khuôn tương ứng vẫn còn trong `public.templates`. Với dự án cũ đã mất khuôn, ứng dụng vẫn mở các cảnh đã lưu bằng giao diện dự phòng. Trang admin hỗ trợ xem trước khuôn, nhân bản khuôn, cảnh báo thay đổi chưa lưu và xác nhận xóa.

## Giới hạn

Xuất video phụ thuộc hỗ trợ Canvas capture stream, MediaRecorder và Web Audio của trình duyệt; Chrome/Edge bản mới thường phù hợp. Thời lượng, kích thước và tốc độ xuất tùy thiết bị. Dung lượng ước tính dựa trên bitrate video đã chọn, không gồm âm thanh/container. Chế độ MP4 Quality dùng CRF thay vì đảm bảo bitrate cố định; chế độ Bitrate truyền mục tiêu VBR/CBR vào FFmpeg. Bitrate trung bình toàn tệp được tính theo thời lượng tệp đã xác thực nếu có, nếu không dùng khoảng thời gian ghi rồi mới fallback sang timeline. `videoBitsPerSecond` của MediaRecorder là mức encoder báo, không phải phép đo bitrate video thuần sau mã hóa. Ứng dụng phân biệt FPS mục tiêu và FPS vẽ Canvas ước tính; MP4 được kiểm tra FPS từ metadata, còn WebM không có phép đo encoded FPS trực tiếp qua API MediaRecorder. FPS giải mã trong bộ test là phép đo phát lại trên trình duyệt kiểm thử, không thay thế FPS mã hóa cho mọi thiết bị. Timeline Scheduler dùng chung cho Preview/Export và seek layer theo trim/speed, nhưng seek gần ranh giới vẫn có thể lệch vài frame do giới hạn HTMLMediaElement. MP4 được metadata-probe và full-stream probe trước khi tải; WebM phát toàn bộ tới `ended` để xác thực. Bước xác thực có trạng thái riêng và có thể hủy cùng export; timer seek MP4 được dọn khi Promise kết thúc. Tổng Blob chunks của MediaRecorder bị dừng ở giới hạn cấu hình 128–400 MiB tùy `deviceMemory` (256 MiB nếu không xác định). Đây chỉ giới hạn dung lượng chunks được giữ trong JavaScript; Blob event hiện tại, bộ đệm mã hóa, Canvas/GPU và FFmpeg.wasm có thể làm tổng RAM cao hơn, nên không phải phép đo hay bảo đảm mức RAM tối đa. Ducking theo RMS phản hồi mức tín hiệu video/layer đang phát, không nhận diện giọng nói; preview video được định tuyến qua Web Audio khi bật nghe thử. Ước lượng true peak cho chuẩn hóa EBU R128 dùng nội suy 4× và là giới hạn gần đúng, không thay thế phép đo ITU true-peak chuyên dụng. Ứng dụng dừng xuất nếu media chính đã chọn không thể khôi phục, giải mã hoặc phát; đầu ra WebM/MP4 phải giải mã được ít nhất khung hình đầu tiên trước khi được báo xuất thành công.

Đây là ứng dụng phía trình duyệt kết hợp Supabase. Tài khoản và lưu dự án trực tuyến là tùy chọn; phần dựng, xuất WebM/MP4 và phân tích media chạy trên thiết bị. Xem trước và xuất dùng chung bộ dựng Canvas để hạn chế khác biệt hình ảnh; một số khác biệt nhỏ vẫn có thể đến từ khả năng giải mã media, font và mã hóa của trình duyệt. MP4/H.264 và Whisper có thể cần tải tài nguyên lớn, bộ nhớ và năng lực xử lý phù hợp; WebM vẫn là lựa chọn nhẹ hơn. Khi chủ động lưu dự án trực tuyến, media và phụ đề được gửi tới Supabase Storage/Database theo cấu hình dự án.
