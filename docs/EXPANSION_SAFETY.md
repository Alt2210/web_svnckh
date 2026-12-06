# Triển khai bổ sung SVNCKH — bảo toàn dữ liệu hiện có

## Production đã cập nhật ngày 06/12/2026

- Đã áp dụng migration 005–010 vào Supabase thật qua Management API trong một transaction, sau khi thử trên bản phục hồi public cục bộ. Kiểm tra trong transaction xác nhận dữ liệu gốc public/Auth/Storage không thay đổi; lỗi sẽ rollback.
- Backup riêng tại thư mục workspace .local-backups, ngoài Git: bảng public, Auth users/identities, Storage metadata/bytes, cấu trúc hàm/policy/constraint/index/grant. Có đối chiếu sau triển khai. Đây là bản xuất dữ liệu/metadata, không phải pg_dump toàn cluster; chưa thử phục hồi toàn bộ dịch vụ Auth/Storage vào project khác.
- Theo xác nhận của chủ dự án: chuyển đúng 6 sự kiện có nhãn [DEMO] về draft, giữ bản ghi, chi tiết và bản sao lưu. Không xóa dữ liệu. Những sự kiện này không còn được khách đọc qua public API.
- Đã tạo sự kiện thật Diễn đàn SVNCKH 2026, ID 8fb3dd9a-923e-4ec9-852e-a4255843614c, published/public; 50 chỗ theo xác nhận, Admin chỉnh tại Thông tin sự kiện. Nhận hồ sơ đến trước 00:00 ngày 11/12/2026 giờ Việt Nam (hết ngày 10/12).
- Biểu mẫu được mở với 12 trường/cụm trường của forumRegistrationTemplate, gồm nhóm 01–03 người, lĩnh vực, câu hỏi Hội đồng, PDF và cam kết. Chưa có hồ sơ thật nào được nộp trong quá trình triển khai.
- Carousel đã chọn Diễn đàn tại vị trí 1. Chỉnh ở Admin → Sự kiện → mở Carousel sự kiện nổi bật; tối đa 5 sự kiện. Một slide không hiện nút chuyển. Admin có thể sửa ảnh/tiêu đề qua thông tin sự kiện.
- Kiểm chứng production: public key đọc đúng 1 sự kiện thật và 1 carousel item; đọc được hai bảng tin rỗng, không lỗi schema. SQL đọc dưới quyền admin hiện có đạt; RPC lưu carousel thử trong transaction rollback đạt. Đã quan sát trực tiếp Chrome trên trang chủ và trang Sự kiện có carousel, trang chi tiết hiện 0/50 chỗ. Frontend main 2d96693 deploy Pages thành công.
- Đối chiếu sau cùng: các bản ghi gốc của 18 bảng Auth/public/Storage giữ nguyên, trừ status/updated_at của 6 DEMO đã được duyệt. Các thay đổi bổ sung gồm sự kiện Diễn đàn, event_access, cấu hình carousel và audit log tương ứng. Không nhập nội dung/tài khoản QA vào production.
- Cần test tiếp: Admin đăng nhập thật chỉnh số chỗ/carousel; người dùng thật tự kiểm tra đăng ký và tải tệp theo quy trình vận hành. SMTP/email kết quả và worker chưa được xác nhận gửi thật. Chưa nghiệm thu trên điện thoại thật; chưa thực hiện restore toàn project trên staging.


## Cấu hình carousel (migration 010)

Migration 010 thêm `event_highlights` với tối đa 5 vị trí, policy đọc công khai tách policy admin và RPC ghi cấu hình có kiểm tra quyền/khóa transaction. Khi chưa có cấu hình, có thể mang sự kiện nổi bật cũ sang bảng cấu hình mới; không chuyển đổi hoặc xóa bài viết/hồ sơ/snapshot/tệp. Các RPC cũ được giữ tương thích; ghim có RPC độc lập để không ghi đè carousel bằng trạng thái giao diện cũ. Tin bài ở cả hai schema được đọc chung và chỉ phân loại trên giao diện.

Chưa áp dụng migration 010 vào Supabase thật. Cần thử trên staging sau kiểm chứng backup và các bước đối chiếu schema bên dưới. QA mới chạy ở 5191/54331, không reset phiên QA cũ đang có dữ liệu RAM.

## Bổ sung khi tích hợp TRK95

- Migration `202612060008_event_forms_content.sql` tích hợp schema của TRK95 theo cách bổ sung; migration 009 tách ghim/nổi bật và gộp form với đăng ký chỗ. Không sửa các migration 001–007, không áp dụng SQL thật trong đợt này.
- Dữ liệu `network_articles`, hồ sơ Diễn đàn/CLB và file cũ được giữ. Bảng tin TRK95 `news_posts` được đọc song song; bảng đã tồn tại không bị tạo lại. Bucket mới `event-submission-files` tách tệp form khỏi tệp Diễn đàn; tải tệp TRK95 cũ thử lại bucket `forum-private` dưới RLS có sẵn.
- Trên staging, cần đối chiếu lịch sử migration trước khi chọn thứ tự. Nếu migration TRK95 gốc `202612060001_news_forum_submissions.sql` đã chạy, kiểm tra policy `forum_upload` của nó có trùng tên với migration 005 hay không. Không chạy nguyên bộ migration cũ lên project đang có dữ liệu chỉ vì Git đã revert.
- Trường hợp nền đã có 001–007 của nhánh này: kiểm chứng backup/restore rồi thử thêm 008–009 trên staging trước khi đưa frontend lên production. Chưa xác minh nền schema production, chưa triển khai.
- Test local đã so sánh toàn bộ bản ghi public và metadata Storage trước/sau áp dụng lại 008–009. Điều này không thay thế sao lưu bytes tệp và kiểm chứng phục hồi của project thật.

Ngày chuẩn bị: 06/12/2026. Bản sửa hiện ở máy cục bộ, chưa commit/push, chưa triển khai và chưa áp dụng SQL trên Supabase thật.

## Những gì đã được chuẩn bị

- Trang chủ có thông báo Diễn đàn ở đầu, chuyên mục Sự kiện, bài viết nội bộ, liên kết Quy chế và danh sách thành viên.
- Trang thông tin Diễn đàn, tài liệu gốc để tải, bản đọc trực tuyến có bảng và mẫu xác nhận giảng viên để in/lưu PDF. Mẫu mới được ghi rõ là mẫu tham khảo theo Thể lệ, không giả làm văn bản đã được BTC ban hành.
- Hồ sơ Diễn đàn riêng: nháp, nhóm 1–3 sinh viên, đúng một người trình bày, 2–3 câu hỏi, ảnh từng người, PDF, cam kết, phiên bản và lịch sử.
- Nhận mới đến trước `2026-12-11T00:00:00+07:00`, nghĩa là hết ngày 10/12. Bổ sung một lần, trong 24 giờ kể từ yêu cầu, có thể qua giờ đóng nhận mới theo chỉ dẫn của chủ dự án.
- Admin rà soát, tải bài theo mã, nhập phiếu độc lập đã nhận ngoài hệ thống, cảnh báo chênh lệch quá 1,0, ghi điểm theo biên bản và xét chọn tối đa 20 nhóm. Bảng điểm không tự đoán cách gộp ba phiếu hoặc xử lý đồng điểm.
- Các trường CLB mới nằm ở bảng bổ sung; chính thức/liên kết có điều kiện riêng. Tỉnh/thành được đối chiếu [danh sách 34 đơn vị trên Cổng Thông tin điện tử Chính phủ](https://xaydungchinhsach.chinhphu.vn/chi-tiet-34-don-vi-hanh-chinh-cap-tinh-tu-12-6-2025-119250612141845533.htm). Không tự đổi giá trị tỉnh/lĩnh vực cũ.
- Công bố thành viên và quyết định bằng dữ liệu tối thiểu; đề nghị tạm dừng/rút tên có văn bản và hạn báo trước 15 ngày. Công bố một quyết định mới có thể thay đổi quyền/tư cách theo thao tác chủ động của admin; việc chạy migration không làm điều này với các CLB cũ.
- Hàng đợi email riêng, trạng thái gửi trong admin, worker backend chưa được chạy. Không có email thật nào được gửi trong quá trình phát triển.

## Dữ liệu được giữ thế nào

1. Bốn migration 001–004 được giữ nguyên. Các file 005–007 là migration mới, mỗi file có transaction; không chạy lại các migration cũ.
2. Migration mới không cập nhật/xóa/backfill hồ sơ CLB, tài khoản, vai trò, sự kiện, minh chứng, lịch sử hoặc phiên bản cũ. Không chuyển dữ liệu thật vào bảng mẫu.
3. Các trigger chỉ áp dụng khi có thao tác ghi mới trong tương lai. Hồ sơ CLB trước thời điểm cài phần mở rộng vẫn đọc được và giữ hợp đồng dữ liệu cũ nếu chưa bổ sung. CLB tạo sau thời điểm cài đặt phải có thông tin theo Quy chế, kể cả khi gọi RPC cũ trực tiếp.
4. Tệp cũ không bị ghi đè hoặc xóa. Tệp bổ sung dùng đường dẫn ngẫu nhiên mới. Phiên bản hồ sơ đã gửi lưu snapshot và không bị sửa khi bổ sung.
5. Thư mục `supabase/` chưa được Git theo dõi đã có từ trước được giữ nguyên. Không dùng nó thay cho đường dẫn migration chuẩn `backend/supabase/migrations/`.
6. Đã có bản ZIP mã nguồn trước chỉnh sửa trong `.local-backups/` ở thư mục gốc workspace. **ZIP này là bản dự phòng mã nguồn, không phải bản sao cơ sở dữ liệu/Storage thật.**

Kiểm thử PGlite nạp dữ liệu cũ gồm tài khoản, CLB, PDF, hồ sơ đã nộp và snapshot; so sánh toàn bộ bản ghi các bảng cũ trước/sau các migration mới. Kiểm thử này không thay cho backup và restore thử trên môi trường thật.

## Sao lưu trước khi áp dụng lên hệ thống thật

Chuẩn bị bản sao database và toàn bộ file Storage, cùng từ một project. Database backup đơn thuần chỉ chứa metadata của Storage, không thay thế bản sao bytes của các tệp.

Đã chuẩn bị `backend/scripts/backup-data.mjs`. Mặc định chạy ở chế độ khô, không gọi mạng. Khi vận hành được cho phép, đặt các biến backend bằng cơ chế secret của máy vận hành (không commit, không đưa vào `VITE_`):

- `SVNCKH_DATABASE_URL`: connection string cùng project, dành cho `pg_dump`.
- `SVNCKH_SUPABASE_URL`: URL Supabase của project.
- `SVNCKH_SERVICE_KEY`: service key chỉ nằm ở backend.

Máy cần `pg_dump` tương thích phiên bản PostgreSQL của project. Công cụ dùng quyền đọc để dump, liệt kê và tải tệp, không sửa dữ liệu nguồn. Không đưa mật khẩu vào đối số lệnh hay log.

```powershell
node backend/scripts/backup-data.mjs
# Chỉ khi đã chuẩn bị đúng cấu hình và được phép sao lưu:
node backend/scripts/backup-data.mjs --backup
```

Đầu ra nằm ngoài thư mục frontend/public, tại `.local-backups/data-<thời gian>/`: `database.dump`, các tệp Storage, manifest SHA-256 và cờ `complete.json`. Không có cờ hoàn tất nghĩa là backup còn thiếu; không dùng bản đó làm căn cứ triển khai. Giữ thư mục này riêng tư vì có dữ liệu cá nhân. Script chưa được chạy ở chế độ backup thật.

Giảm/tạm dừng thao tác ghi trong thời gian sao lưu để database dump và file Storage nhất quán. Khôi phục thử ở project độc lập, kiểm tra số hồ sơ, quyết định, phiên bản và tải lại tệp mẫu. Không thử restore đè lên project đang dùng.

## Thứ tự áp dụng sau khi backup đã được kiểm chứng

1. Thử trên project staging với dữ liệu đã bảo vệ. Áp dụng 005 → 006 → 007 sau 004, mỗi file một lần. Không chạy bootstrap-admin và không tạo lại tài khoản người dùng.
2. So sánh số lượng/bản ghi các bảng cũ trước và sau, kiểm tra quyền Auth/Storage. Phần mở rộng thêm bảng/bucket/hàm/policy/trigger mới; không thay nội dung các hàm nghiệp vụ cũ.
3. Triển khai frontend cùng bộ schema mới. Frontend mới gọi các RPC mới, vì vậy không đưa frontend này lên production khi chưa có các migration bổ sung.
4. Thử luồng người nộp/BTC bằng dữ liệu thử trên staging, đủ nộp/bổ sung/xét chọn, tin bài, CLB chính thức/liên kết, tệp riêng tư và danh sách công khai.
5. Chỉ công bố dữ liệu thành viên cũ khi admin chọn CLB và ghi quyết định cụ thể. Không tự công khai cả bảng CLB hoặc minh chứng.

Nếu frontend mới có lỗi, khôi phục bản frontend trước từ Git/ZIP; giữ nguyên bảng và tệp mới để điều tra. Không dùng `DROP`, `TRUNCATE` hoặc restore ghi đè để hoàn tác nhanh. Bản ghi cũ đã được người dùng chủ động cập nhật trong vận hành phải xử lý theo lịch sử và quyết định tương ứng.

## Email nghiệp vụ

SMTP xác minh tài khoản và email kết quả là hai luồng riêng. Hàng đợi mới chỉ được tạo bởi các thay đổi hồ sơ sau khi áp dụng 007; không tự gửi thư cho các hồ sơ lịch sử.

Worker `backend/scripts/send-forum-mail.mjs` dùng API Resend theo [hướng dẫn gửi email](https://resend.com/docs/api-reference/emails/send-email), nhận thêm `SVNCKH_RESEND_KEY` và `SVNCKH_MAIL_FROM` (sender đã xác minh). Gửi nội dung plain text tới email đã xác minh của tài khoản nộp hồ sơ, kèm nhận xét và liên kết mở hồ sơ. Không gửi ảnh/thẻ sinh viên hoặc danh tính chuyên gia qua thư.

```powershell
node backend/scripts/send-forum-mail.mjs
# Chỉ ở máy backend được cấu hình, sau kiểm thử email:
node backend/scripts/send-forum-mail.mjs --send
```

Mỗi lần chạy xử lý tối đa 20 jobs. Đặt lịch ở backend sau khi kiểm thử; không chạy trong GitHub Pages/frontend. Việc tạo lịch chưa được thực hiện. Worker claim từng job bằng khóa hàng và mã phiên, tránh hai worker xử lý cùng lượt. Dùng [Idempotency-Key của Resend](https://resend.com/docs/dashboard/emails/idempotency-keys), giữ nguyên nội dung/sender khi retry. Tự retry tối đa 5 lần trong cửa sổ 23 giờ từ lần thử đầu; không tự retry quá cửa sổ 24 giờ của nhà cung cấp để tránh gửi lặp trong trường hợp không rõ kết quả. Job hết giới hạn cần người vận hành đối chiếu log Resend trước khi quyết định tiếp.

Trạng thái `pending/sending/failed` không được hiển thị thành đã gửi. Trước mốc kết quả 14/12, kiểm tra cả nhóm được chọn, dự bị và không được chọn. Worker hiện chỉ qua kiểm thử giả lập HTTP, chưa gửi thư thật.

## Giới hạn và phần cần vận hành tiếp

- Kênh điều khiển trình duyệt không khả dụng trong lần làm việc này; chưa nghiệm thu trực quan desktop/mobile hoặc thao tác Auth/Storage thật. Có kiểm tra kết xuất HTML độc lập không dùng dữ liệu thật.
- Cần kiểm tra thực tế SMTP, sender/Resend, worker và thời hạn lưu dữ liệu theo chính sách đơn vị. Không tự chọn chính sách lưu/xóa ảnh thẻ sinh viên.
- Phản biện kín dùng bản tóm tắt được BTC rà soát cả nội dung và metadata. Hệ thống đổi tên bản tải theo mã, **không tuyên bố tự xóa mọi danh tính trong PDF**. Chuyên gia nhận bài và gửi phiếu ngoài hệ thống; không cần cấp admin cho chuyên gia.
- MIME/dung lượng/loại tệp được kiểm tra theo cấu hình, nhưng chưa tích hợp dịch vụ quét mã độc hoặc xác minh chữ ký/thẻ tự động. Rà soát nghiệp vụ vẫn do BTC thực hiện.
- Hệ thống quản trị thành viên nội bộ CLB, thư viện học liệu, chuyên gia/cố vấn, quản lý dự án tổng quát và các mục P2 còn lại không được tự đưa trở lại phạm vi đợt gấp.
- Mẫu xác nhận giảng viên mới là bản tham khảo theo Thể lệ; các văn bản gốc giữ nguyên chỗ trống số/ngày, không tự điền thông tin ban hành.

## Kiểm tra cục bộ

Từ `main`: `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run build:pages`.

Kiểm thử dùng PGlite/giả lập HTTP và server render, không sửa Supabase thật, không đăng ký tài khoản thật và không gửi email thật. Build không tự publish. Các giới hạn vận hành ở trên cần được kiểm tra trước khi mở nhận hồ sơ trên bản triển khai mới.

Kết quả trước đợt QA tương tác ngày 06/12/2026: **52/52 kiểm thử đạt** (5 kiến trúc/kết xuất công khai, 13 frontend, 34 backend); kiểm tra TypeScript và build Pages thành công; `git diff --check` không có lỗi. SHA-256 xác nhận bốn migration 001–004 giữ nguyên so với ZIP trước sửa và ba bản Word trong public giống nguyên byte với tài liệu nguồn. Chưa chạy backup dữ liệu thật, migration thật, mail worker ở chế độ gửi hoặc triển khai ra ngoài.


Cập nhật sau QA local: 68/68 test đạt, TypeScript/build đạt; đã sửa lỗi PDF minh chứng bị upload lại khi gửi sau lưu nháp. Xem [LOCAL_QA_REPORT.md](LOCAL_QA_REPORT.md) để phân biệt kiểm thử DOM/SQL giả lập với các bước trình duyệt và dịch vụ thật còn lại. Không có migration hoặc thao tác dữ liệu thật nào được chạy.
