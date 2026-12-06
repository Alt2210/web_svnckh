# Kết quả kiểm thử SVNCKH trên local

## Xem trước Word và nhiều định dạng — 07/12/2026

- Thay bản Word dựng lại bằng HTML bằng bộ xem trực tiếp DOCX gốc, tách CSS trong Shadow DOM; có phóng to/thu nhỏ/vừa chiều rộng. Bản đọc cũ được giữ ở mục mở rộng riêng. Quy chế tại Tham gia chỉ tải bộ xem khi được mở.
- Thêm xem trước tài liệu đính kèm tin tức/sự kiện: DOCX, PDF, ảnh, TXT/CSV/Markdown/LOG. DOC cũ/định dạng chưa hỗ trợ và tệp lỗi có thông báo/tải gốc, không giả hiển thị thành công. Không gửi file qua dịch vụ xem bên ngoài và không đổi dữ liệu gốc.
- **78/78 test đạt dưới UTC**, không bỏ qua (30 root, 14 frontend, 34 backend); kiểm tra cả 3 DOCX gốc, lề/font/bảng, zoom, PDF/ảnh/Unicode text và fallback lỗi. Build Pages/TypeScript và whitespace đạt. Chi tiết: [DOCUMENT_PREVIEW.md](DOCUMENT_PREVIEW.md).


## Sửa lỗi ngày hiệu lực qua nửa đêm Việt Nam — 07/12/2026

- Workflow đầu của bản checklist bị chặn khi Việt Nam đã sang ngày mới nhưng runner còn ngày UTC cũ. Đã sửa giới hạn ngày trên form duyệt/công bố và 3 RPC liên quan để dùng cùng lịch Asia/Ho_Chi_Minh.
- Migration 012 chỉ thay hàm/giữ quyền truy cập; đã chạy production sau backup và transaction đối chiếu dữ liệu gốc public/Auth/Storage, không sửa bản ghi đã lưu. Database QA được đặt UTC để tái hiện môi trường production/CI.
- Toàn bộ **76/76 test đạt dưới TZ=UTC**, không bỏ qua (28 root, 14 frontend, 34 backend); thêm ca biên 23:59:59/00:00 Việt Nam và đổi năm. Build Pages/TypeScript và whitespace đạt. Các số 75 ở mục trước là lần chạy local trước khi phát hiện lỗi timezone trên CI.


## Hoàn tất checklist Diễn đàn/CLB và xem trước Quy chế — 06/12/2026

- Đã đối chiếu từng mục trong [REQUIREMENTS_AUDIT.md](REQUIREMENTS_AUDIT.md). Các phần CLB chính thức/liên kết, 34 tỉnh/thành phố, nhóm lĩnh vực, minh chứng/đầu mối/cố vấn/đồng ý Quy chế và khu vực công bố thành viên đã có, được giữ nguyên.
- Bổ sung thông báo Diễn đàn trước hero ở màn hình đầu trang chủ, tên/ngày/địa điểm/hạn nhận theo tài liệu. Đã ghim sự kiện thật lên đầu mục Sự kiện; carousel và trạng thái không giới hạn giữ nguyên.
- Trong sự kiện Diễn đàn, đổi nhãn tab thu form hiện tại thành Hồ sơ Diễn đàn; hồ sơ luồng cũ có nhãn riêng. Tên file trong ZIP phản biện có mã ẩn danh, gói CSV/hành chính tách riêng; giữ file và hồ sơ gốc.
- Bổ sung phần Xem trước Quy chế ngay ở mục Tham gia, cạnh nút xem/tải. Dùng chung bộ đọc tài liệu hiện có; nội dung 133 đoạn và 01 bảng phụ lục khớp DOCX gốc (so sánh văn bản sau chuẩn hóa khoảng trắng), DOCX tải xuống trùng SHA-256 bản người dùng chỉ định.
- Production chưa có CLB công bố đang hiệu lực, nên hiển thị thông báo chờ quyết định; không tự công nhận/công khai các CLB cũ.
- Kiểm chứng: 75/75 test đạt, không bỏ qua (28 root, 13 frontend, 34 backend); build Pages/TypeScript và whitespace đạt. Test bổ sung kiểm tra thông báo trước hero, nội dung Quy chế đến Điều 18, tab hồ sơ và ZIP có mã trong tên file nhưng không kèm ánh xạ/tệp hành chính. Không tạo dữ liệu QA trên production.


## Sự kiện không giới hạn đăng ký — 06/12/2026

- Đã thêm lựa chọn **Không giới hạn số lượng đăng ký** trong thông tin sự kiện Admin. Khi bật, trang công khai ẩn số chỗ, tỷ lệ và thanh tiến trình; đăng ký không bị đưa vào danh sách chờ do đầy chỗ. Sự kiện mới vẫn mặc định 50 chỗ nếu chưa bật.
- Migration 011 đã áp dụng production sau backup, trong transaction đối chiếu bản ghi gốc public/Auth/Storage. Đã bật không giới hạn cho Diễn đàn hiện tại, giữ số 50 làm cấu hình giới hạn cũ để Admin dùng lại khi tắt. Biểu mẫu, carousel và quy định tuyển chọn tối đa 20 nhóm giữ nguyên.
- Kiểm thử: **75/75 đạt, không bỏ qua** (28 root, 13 frontend, 34 backend), build Pages/TypeScript và whitespace đạt. SQL/RLS kiểm tra vượt số chỗ, chuyển lượt chờ giữ ID/thứ tự, quyền/hạn nhận, chuyển lại giới hạn, rollback và chạy lại migration; UI kiểm tra bật/tắt/lưu/mở lại và ẩn dòng số chỗ ở trang công khai.
- Chi tiết sử dụng: [UNLIMITED_EVENT_REGISTRATION.md](UNLIMITED_EVENT_REGISTRATION.md). Các số 73 bên dưới là kết quả đợt trước.


## Đối chiếu lại DOCX gốc ngày 06/12/2026

- Đã đọc toàn bộ Kế hoạch, Thể lệ và Quy chế trong docs của workspace. Tên chính thức: **Diễn đàn “Sinh viên nghiên cứu khoa học” năm 2026**. Bảng đối chiếu nội dung và điều/mục nguồn: [FORUM_CONTENT_REVIEW.md](FORUM_CONTENT_REVIEW.md).
- Đồng bộ tên ở thông tin sự kiện thật, carousel (dùng cùng dữ liệu sự kiện), trang thông tin/fallback, hồ sơ, tiêu đề tài liệu và mẫu tạo sự kiện. Bổ sung mô tả chính xác về RIVF, CYTAST, đối tượng, hồ sơ, xét chọn, lịch dự kiến, quyền lợi và hai đầu mối liên hệ.
- Bỏ giờ 20:00 không có trong DOCX. Mốc cuối phần lịch có giờ cụ thể là 18:45; Gala buổi tối, chưa ấn định giờ kết thúc. Trang chi tiết và Admin ghi rõ ý nghĩa này. Không đổi hạn nhận hồ sơ đã được chủ dự án xác nhận.
- Sự kiện giữ cùng ID, 50 chỗ theo chỉ dẫn và quyền Admin quản lý; biểu mẫu 12 trường/cụm trường cùng carousel giữ nguyên. Nêu rõ cấu hình chỗ không thay kết quả tuyển chọn tối đa 20 nhóm/thư mời của BTC. Transaction sửa metadata có sao lưu và kiểm tra các trường không liên quan.
- Kiểm chứng: toàn bộ 73/73 test đạt (26 root, 13 frontend, 34 backend), không bỏ qua; build Pages/TypeScript và whitespace đạt. Lần chạy chọn lọc trước đó có lỗi do thứ tự phiên đăng nhập giữa các ca; lần chạy toàn bộ theo thứ tự đã đạt. Không dùng dữ liệu QA trên production.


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


## Cập nhật 06/12/2026: đồng nhất giao diện Admin

- Goal: rà giao diện Admin trực tiếp trên Chrome, thống nhất với theme portal hiện có; không thêm tính năng hoặc chỉnh dữ liệu nghiệp vụ.
- Missions đã hoàn thành: thay tab xanh lá bằng điều hướng xanh của portal; đồng bộ cỡ chữ, khoảng cách, input/select, nút, bảng và trạng thái rỗng. Danh sách sự kiện dùng bảng quản trị thay thẻ ảnh lớn; cấu hình carousel thu gọn bằng details có sẵn. Ô tìm CLB và phân trang Admin dùng lại lớp giao diện hiện có. Đặt các ô tải tệp trước nút lưu thông tin sự kiện.
- File liên quan: PortalLayout.tsx, EventManagementPage.tsx, EventHighlightsEditor.tsx, ApplicationAdminPage.tsx, ForumAdminPage.tsx, DirectoryPage.tsx, styles/portal.css và tests/local-workflows.test.mjs.
- Trạng thái: đã xem trực quan desktop trên Chrome cho Hồ sơ CLB, Sự kiện, Tin tức (cả mở bộ soạn), Người dùng và Công bố thành viên; kiểm tra mở/đóng cấu hình carousel. Đã xác nhận ô tìm CLB sau chỉnh sửa. Chỉ dùng dữ liệu giả tại QA 5191/54331; không ghi Supabase thật, không push/deploy.
- Kiểm thử: chạy chọn lọc 4 luồng UI/service/SQL cô lập: quản trị sự kiện, người tham gia, hủy sự kiện, tích hợp biểu mẫu–carousel–tin tức–CSV/ZIP; 4/4 luồng đạt (Node báo 5 pass gồm test cha, 13 ca ngoài phạm vi được bỏ qua chủ động). Selector test được đổi từ card sang hàng bảng tương ứng. Lần chạy đầu lỗi selector cũ; đã sửa và chạy lại đạt. Kết quả 73/73 ở mục trước thuộc lần chạy toàn bộ trước đợt giao diện này.
- Build Pages/TypeScript và git diff --check: đạt.
- Lỗi còn biết: chưa phát hiện lỗi ở phạm vi vừa kiểm tra.
- Cần làm tiếp (chỉ test): kiểm tra hiển thị trên điện thoại thật, các bảng nhiều dòng/tên dài; kiểm tra các trạng thái rỗng/đang tải/lỗi và quyền người dùng trên staging riêng; kiểm tra backup/restore trước khi áp dụng migration vào môi trường thật.


## Cập nhật: tổ chức Admin và carousel tối đa 5 sự kiện

Toàn bộ bộ test: **73/73 đạt, 0 lỗi, 0 bỏ qua** (26 root, 13 frontend, 34 backend). Build Pages/TypeScript và whitespace đạt. Các con số 71/68 bên dưới là đợt trước.

- SQL/RLS: chọn 5 sự kiện và giữ thứ tự; từ chối thứ 6, mã trùng, người dùng thường/khách; thao tác lỗi giữ cấu hình cũ; ghim không đổi thành viên/thứ tự carousel; sự kiện hủy bị ẩn khỏi carousel công khai; bỏ chọn hết được phép.
- Kiểm chứng dữ liệu: áp dụng lại 008–010 và so sánh toàn bộ bản ghi public cùng metadata Storage có sẵn, không phát hiện thay đổi dữ liệu. Chưa thay thế kiểm tra backup/restore thật.
- DOM: đúng 5 mục quản trị, form đi theo sự kiện; chọn/lưu carousel trong Admin; gộp và mở sửa bài của bộ soạn cũ cùng bài mới; giữ `kind` gốc trong DB; đăng ký, danh sách chờ, CSV/ZIP trong đúng sự kiện.
- SSR: carousel có cấu trúc và nút chọn tối đa 5 slide; hàm lấy slide giữ thứ tự và chỉ lấy sự kiện công khai đã công bố; tách trang tin/sự kiện, phân loại bài cũ ở Tin tức. Hồi quy toàn bộ các luồng hiện hữu đạt.
- Sau khi dùng chung cấu hình menu cho dropdown và thanh Admin, chạy thêm ca DOM tích hợp kiểm tra cả hai menu đúng 5 liên kết; kết quả ghi trong `.admin-dropdown-test.log` (log local được Git ignore).
- QA mới dùng 5191/54331 để giữ dữ liệu của các phiên QA trước. Không truy cập/ghi Supabase thật, không gửi email, không push hoặc deploy. Có 3 sự kiện và bài viết giả ở hai schema để xem thử.
- Ghi nhận trước đợt rà theme ở trên: chưa xác nhận trực quan đợt Admin mới: Chrome đang bị thu nhỏ và công cụ CUA không khôi phục được trạng thái; không coi DOM/SSR là kiểm tra hiển thị trên trình duyệt/mobile thật.

## Cập nhật form liền mạch và giữ trường theo Thể lệ

- Đã xem trên Chrome: câu hỏi cùng một khối trắng, chia mục bằng tiêu đề/đường kẻ; không còn card cho từng câu.
- Mẫu Diễn đàn có đề tài/lĩnh vực, 02–03 câu hỏi, thông tin nhóm 01–03 người, tóm tắt IEEE 02–04 trang, xác nhận giảng viên, minh chứng và cam kết. Bổ sung ngành học/năm học/CLB tùy chọn vào phần thành viên; giữ các trường liên hệ và ảnh hiện hữu.
- Kiểm thử mẫu xác nhận bổ sung không thay câu hỏi cũ và dùng lại không tạo trùng. Ca DOM mới đọc câu trả lời cũ (đề tài, ngành/năm/CLB, câu hỏi riêng), kiểm tra đủ trường/tệp và đổi số thành viên mà không ghi lại dữ liệu đã lưu: đạt.
- Luồng tích hợp sự kiện/form/xuất CSV–ZIP hiện hữu được chạy chọn lọc lại: đạt. Build Pages, TypeScript, ca render/mẫu và whitespace đạt. Đây là kiểm thử chọn lọc cho đợt UI; kết quả toàn bộ 71 test bên dưới thuộc đợt tích hợp trước.
- Không sửa SQL hoặc dữ liệu Supabase thật trong đợt UI. Chỉ nối các trường còn thiếu vào form của bản QA riêng cổng 54330; không xóa trường/câu trả lời cũ.

## Cập nhật: tích hợp TRK95 và UI Tin tức – Sự kiện

Đã đối chiếu commit `4d1f3930be3711a5c02263917de908a8af8d6f51` và báo cáo `Bao_cao_web_svnckh_2026-12-06.md`. Toàn bộ bộ test mới: **71/71 đạt, 0 lỗi, 0 bỏ qua** (24 root, 13 frontend, 34 backend). Số 68 bên dưới là đợt trước.

Các ca bổ sung đã kiểm chứng:

- Migration 001–009 chạy trên PGlite cô lập. Áp dụng lại 008–009 và so sánh toàn bộ bản ghi public/metadata Storage có sẵn: không thay đổi dữ liệu.
- Ghim/nổi bật độc lập; người dùng thường không thao tác được; đổi nội dung nổi bật không bỏ ghim trước đó.
- Form bắt buộc/lựa chọn/cam kết, chưa đăng nhập, chặn RPC cũ bỏ qua form. Form và đăng ký chỗ cùng transaction; gửi lại giữ mã và một lượt; đầy thì chờ, hủy chuyển lượt.
- Đóng đăng ký làm rollback câu trả lời, kể cả với người đã có lượt đăng ký; ca SQL liên quan đã được chạy lại sau sửa cuối.
- DOM tích hợp: admin dùng mẫu/mở form/ghim/nổi bật, tạo tin kèm ảnh; hai người điền form; admin xem hai bản ghi, xuất CSV/ZIP hành chính.
- Sửa lối đăng nhập từ sự kiện/form để quay lại đúng sự kiện sau đăng nhập; chỉ nhận mã UUID trong danh sách đích nội bộ, không nhận URL ngoài. Đã chạy lại ca render và luồng DOM tích hợp cho thay đổi này.
- Lưu trường/đơn vị trong hồ sơ cá nhân và hiển thị đúng ở quản lý người dùng.
- Tìm kiếm/phân trang/loại nội dung với bài cũ và mới; lọc ngày Việt Nam, ưu tiên ghim, sắp xếp. Bài tin có cùng tên Diễn đàn không che mất sự kiện; ca render/lọc đã chạy lại sau sửa cuối.
- Hồi quy các luồng CLB, Diễn đàn, Auth mô phỏng và sự kiện hiện hữu; build Pages (gồm TypeScript), cú pháp script QA và `git diff --check` đạt. Migration 001–007 không đổi so với HEAD.

Đã xem trực quan trên **Chrome desktop** qua cửa sổ trình duyệt: bộ lọc trái/lưới ba cột, tìm “Diễn đàn” + áp dụng còn một kết quả, xóa bộ lọc về danh sách. Kênh browser riêng báo host không khả dụng; đã dùng Computer Use với Chrome. Chưa coi là nghiệm thu mobile hoặc tất cả thao tác trên trình duyệt thật.

Không chạy migration vào Supabase thật, không gửi thư thật, không push/merge/deploy. QA riêng dùng `5190/54330`, giữ phiên thử cũ của người dùng. Các bước staging/backup/Storage/email/Auth thật còn lại nằm trong `status.md`. Chưa xác minh production có migration TRK95 gốc hay chưa.

Ngày thực hiện: **06/12/2026**, giờ Việt Nam. Nhánh làm việc: `feat/svnckh-forum-2026`. Mã nền đã push trước đợt QA: `c78f340`.

Đã chạy lại toàn bộ bộ test sau khi sửa lỗi phát hiện trong đợt này: **68/68 test đạt, không có test bỏ qua hoặc thất bại**. TypeScript, build Pages và kiểm tra whitespace đều đạt. Con số này gồm cả test đơn vị, kiểm thử nghiệp vụ và test cha; không có nghĩa là 68 thao tác người dùng độc lập.

## Môi trường và mức độ kiểm thử

- Kiểm thử tương tác React bằng jsdom + React Testing Library + user-event. Đây là DOM giả lập, không phải Chrome/Edge đang hiển thị thật.
- Luồng được chạy qua component/router/AuthContext và các service Supabase của ứng dụng, không thay service bằng kết quả thành công cố định.
- Các request SDK được chuyển tới transport chỉ dùng trong test. Transport thực thi migration/RPC/RLS trên **PGlite trong bộ nhớ**, với tài khoản và dữ liệu giả `@local.invalid`.
- Auth là mô phỏng dùng cho test; không kiểm tra chữ ký JWT, GoTrue, SMTP, PKCE server hoặc dịch vụ Supabase Auth thật.
- Tệp được giữ trong bộ nhớ; metadata và quyền đọc/ghi được kiểm tra bằng SQL/RLS. Adapter Storage không thay thế việc kiểm tra Storage HTTP thật, cơ chế URL ký thật, giải mã ảnh hoặc render PDF thật.
- Transport từ chối mọi origin ngoài địa chỉ loopback giả lập. Không đọc credential production, không ghi dữ liệu Supabase thật và không gửi email thật.
- Không có Docker/Supabase CLI/pg_dump khả dụng trong kiểm tra môi trường này; chưa chạy được toàn bộ stack Supabase thật trên local.
- Công cụ điều khiển trình duyệt vẫn trả về `The browser access host is unavailable`; chưa xác nhận trực quan bố cục desktop/mobile.

Do user-event đặt FileList ở thuộc tính DOM trong khi jsdom đọc FileList nội bộ, test harness có phần đồng bộ cách lấy file vào FormData. Riêng form có input file `required`, test xác minh file đã chọn rồi thực thi validation ứng dụng/backend; không coi đây là kiểm chứng native file validation của trình duyệt thật. Các điều chỉnh này chỉ nằm trong mã test.

## Kết quả theo nhóm chức năng

| STT | Kịch bản đã chạy | Kết quả và bằng chứng chính |
| --- | --- | --- |
| 1 | Khách, trang chủ, Diễn đàn, tài liệu, link cũ và trang không tồn tại | Đạt: xem nội dung, gọi in mẫu, mở bài cũ, chuyển hướng link hoạt động, trang 404; vào hồ sơ riêng phải đăng nhập |
| 2 | Đăng nhập và phân quyền điều hướng | Đạt: sai mật khẩu có lỗi; đúng mật khẩu quay lại hồ sơ Diễn đàn; tài khoản thường bị chặn vào admin |
| 3 | Tin bài | Đạt: xem trước đề mục/danh sách, HTML không được thực thi; lưu nháp, ảnh/PDF, xuất bản theo slug, tải tệp ký và gỡ công khai; khách không đọc được nháp |
| 4 | Người nộp hồ sơ Diễn đàn | Đạt: thêm tối đa 3 sinh viên, xóa thành viên, kiểm tra hồ sơ thiếu, 4 nhóm tệp, lưu nháp, gửi và khóa chỉnh sửa sau gửi |
| 5 | BTC và xét chọn Diễn đàn | Đạt: yêu cầu bổ sung, gửi phiên bản mới, giữ snapshot cũ, tải bài theo mã/phiên bản, nhập 3 phiếu, cảnh báo chênh lệch quá 1,0, ghi điểm Hội đồng, lựa chọn, xác nhận tham dự và cô lập hồ sơ người khác |
| 6 | CLB chính thức | Đạt sau sửa lỗi QA-01: nhập thông tin theo Quy chế, lưu nháp/PDF, gửi không tải trùng, admin ghi quyết định, đổi tư cách và xuất hiện trong danh bạ |
| 7 | Đề nghị tạm dừng/rút tên | Đạt: ngày quá gần bị backend từ chối, nhận đề nghị đủ thời gian, lưu văn bản và ghi quyết định sau khi mô phỏng đủ 15 ngày; CLB tạm dừng rời danh sách có hiệu lực |
| 8 | CLB liên kết | Đạt: nộp với điều kiện tối thiểu tương ứng, được tiếp nhận nhưng không bị cấp tư cách chính thức; hiển thị ở nhóm liên kết |
| 9 | Quản trị sự kiện | Đạt: tạo nháp, lịch/hình thức/link/sức chứa, công bố và mở màn người tham gia; chưa đến giờ không cho điểm danh |
| 10 | Đăng ký, danh sách chờ và tổng kết sự kiện | Đạt: đủ chỗ thì chờ, hủy làm chuyển lượt, điểm danh đúng thời gian, xuất CSV, nhập phản hồi sau kết thúc và đánh dấu kết thúc |
| 11 | Hủy sự kiện | Đạt: nhập lý do, đổi trạng thái, giữ bản ghi sự kiện. Các test SQL sẵn có kiểm tra thêm lịch sử đăng ký và quyền thao tác |
| 12 | Upload lỗi giữa chừng | Đạt: cố ý làm upload thứ ba lỗi; thử lại giữ đúng ID bản nháp và đủ 4 tệp, không tải lại các tệp đã thành công |
| 13 | Khóa tài khoản | Đạt: profile bị khóa không vượt được ProtectedRoute và RPC, dù transport còn nhận diện session; mở lại tài khoản giả sau test |
| 14 | Bộ lọc và phân trang | Đạt: 14 tin giả được chia 12/2, tìm theo tiêu đề, lọc chuyên mục; danh bạ lọc đúng tên/tỉnh/lĩnh vực và trạng thái rỗng |
| 15 | Đăng ký, xác minh, cooldown, khôi phục và đặt lại mật khẩu | Đạt trong Auth mô phỏng: chặn email chưa xác minh, nút gửi lại tạm dừng, đăng nhập sau xác minh, đổi mật khẩu/đăng xuất và yêu cầu khôi phục. Không gửi thư thật |

Các bài test nghiệp vụ đã có cũng được chạy lại, gồm: giới hạn 20 nhóm, người trình bày trùng, hạn nhận và bổ sung, snapshot cũ, tránh xung đột phản biện, trọng số/phiếu thứ ba, quyền trên API, CLB liên kết, bảo toàn bản ghi qua migration, claim email và chống xử lý/gửi lặp.

## Lỗi đã tái hiện và sửa

**QA-01 — PDF minh chứng CLB được upload lại khi gửi sau lưu nháp.**

1. Mở hồ sơ CLB mới, nhập đủ thông tin và chọn PDF.
2. Bấm lưu nháp: có 1 metadata minh chứng.
3. Bấm gửi hồ sơ mà không chọn tệp mới: trước sửa, số minh chứng tăng thành 2.

Nguyên nhân: input file vẫn giữ lựa chọn sau lần upload thành công; bước gửi đọc lại cùng tệp đó. Đã sửa bằng cách xóa lựa chọn file sau khi upload thành công. Test hồi quy so sánh số minh chứng trước/sau gửi; hiện giữ nguyên 1 tệp.

Đồng thời, `uploadClubDocument` trả về chính đường dẫn vừa tải lên. Hồ sơ CLB và đề nghị thay đổi tư cách dùng đường dẫn này, thay vì suy ra từ phần tử cuối danh sách minh chứng. Cách này tránh phụ thuộc vào thứ tự danh sách và các lần upload khác.

File sửa lỗi:

- `frontend/src/services/clubs.service.ts`
- `frontend/src/features/applications/ClubApplicationForm.tsx`
- `frontend/src/features/applications/MembershipChangeForm.tsx`

Không sửa migration hoặc dữ liệu đã có để xử lý lỗi này.

## Lệnh và kết quả kiểm chứng cuối

Chạy từ `main`:

```powershell
npm.cmd test
npm.cmd run build:pages
git diff --check
```

| Bộ kiểm tra | Kết quả |
| --- | --- |
| Test ở gốc repository | 21/21: 4 kiến trúc, 1 kết xuất HTML, 15 kịch bản tương tác và 1 test cha |
| Frontend | 13/13 |
| Backend | 34/34 |
| Tổng | **68/68 đạt; 0 fail, 0 skip** |
| TypeScript | Đạt, được chạy trong build Pages |
| Build Pages | Đạt |
| Whitespace | Đạt |

Chỉ chạy riêng kiểm thử tương tác:

```powershell
node --test tests/local-workflows.test.mjs
```

Các file test mới: `tests/local-workflows.test.mjs`, `tests/helpers/local-supabase.mjs`. Thư viện kiểm thử thêm vào devDependencies và lockfile: jsdom, React Testing Library, user-event. Không thêm tính năng sản phẩm mới.

## Phần vẫn cần kiểm tra, không được coi là đã đạt

- Bố cục, animation, cuộn, bàn phím và thao tác trên trình duyệt/thiết bị thật; kiểm tra ảnh, font và PDF thực tế.
- Supabase Auth/GoTrue thật: email callback, PKCE server, refresh/thu hồi phiên, SMTP và liên kết khôi phục thực tế.
- Supabase Storage HTTP thật: upload bytes, MIME/dung lượng, policy thực tế, URL ký/hết hạn và tải trên trình duyệt.
- Resend thật: sender, thư đến hộp thư, lỗi nhà cung cấp và retry thực tế. Test hiện dùng HTTP giả lập.
- Backup/restore database và file thật trên project thử độc lập; chưa chạy công cụ backup thật.
- Áp dụng migration bổ sung và UAT trên staging có schema/frontend đồng bộ. Không dùng production làm nơi tạo dữ liệu test.

Đây là các bước kiểm chứng phần đã có, không phải đề xuất tạo tính năng mới. Bộ test, bản sửa lỗi và báo cáo được chuẩn bị để cập nhật lên nhánh phụ theo yêu cầu chủ dự án. Không merge vào main, không deploy và không thay đổi dữ liệu thật.

## Chuẩn bị đưa lên main ngày 06/12/2026

- Toàn bộ test mới nhất: 73/73 đạt, không bỏ qua; build Pages/TypeScript đạt.
- Chỉ đưa mã nguồn, migration và tài liệu QA lên Git. Dữ liệu sự kiện/tin tức/tài khoản giả nằm trong database QA ở bộ nhớ, không được xuất hay đưa vào website thật. Không đưa .env, bootstrap-admin.sql hoặc bản backup lên Git.
- Không chạy migration lên Supabase thật và không thay đổi/xóa sự kiện, tin tức thật. Workflow main tự build/test rồi deploy Pages. Các chức năng phụ thuộc migration 008–010 cần được vận hành database riêng.
