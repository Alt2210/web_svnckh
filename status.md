# Trạng thái chỉnh sửa website SVNCKH

## Xem trước Word và nhiều định dạng — 07/12/2026

- Thay bản Word dựng lại bằng HTML bằng bộ xem trực tiếp DOCX gốc, tách CSS trong Shadow DOM; có phóng to/thu nhỏ/vừa chiều rộng. Bản đọc cũ được giữ ở mục mở rộng riêng. Quy chế tại Tham gia chỉ tải bộ xem khi được mở.
- Thêm xem trước tài liệu đính kèm tin tức/sự kiện: DOCX, PDF, ảnh, TXT/CSV/Markdown/LOG. DOC cũ/định dạng chưa hỗ trợ và tệp lỗi có thông báo/tải gốc, không giả hiển thị thành công. Không gửi file qua dịch vụ xem bên ngoài và không đổi dữ liệu gốc.
- **78/78 test đạt dưới UTC**, không bỏ qua (30 root, 14 frontend, 34 backend); kiểm tra cả 3 DOCX gốc, lề/font/bảng, zoom, PDF/ảnh/Unicode text và fallback lỗi. Build Pages/TypeScript và whitespace đạt. Chi tiết: [DOCUMENT_PREVIEW.md](docs/DOCUMENT_PREVIEW.md).


## Sửa lỗi ngày hiệu lực qua nửa đêm Việt Nam — 07/12/2026

- Workflow đầu của bản checklist bị chặn khi Việt Nam đã sang ngày mới nhưng runner còn ngày UTC cũ. Đã sửa giới hạn ngày trên form duyệt/công bố và 3 RPC liên quan để dùng cùng lịch Asia/Ho_Chi_Minh.
- Migration 012 chỉ thay hàm/giữ quyền truy cập; đã chạy production sau backup và transaction đối chiếu dữ liệu gốc public/Auth/Storage, không sửa bản ghi đã lưu. Database QA được đặt UTC để tái hiện môi trường production/CI.
- Toàn bộ **76/76 test đạt dưới TZ=UTC**, không bỏ qua (28 root, 14 frontend, 34 backend); thêm ca biên 23:59:59/00:00 Việt Nam và đổi năm. Build Pages/TypeScript và whitespace đạt. Các số 75 ở mục trước là lần chạy local trước khi phát hiện lỗi timezone trên CI.


## Hoàn tất checklist Diễn đàn/CLB và xem trước Quy chế — 06/12/2026

- Đã đối chiếu từng mục trong [REQUIREMENTS_AUDIT.md](docs/REQUIREMENTS_AUDIT.md). Các phần CLB chính thức/liên kết, 34 tỉnh/thành phố, nhóm lĩnh vực, minh chứng/đầu mối/cố vấn/đồng ý Quy chế và khu vực công bố thành viên đã có, được giữ nguyên.
- Bổ sung thông báo Diễn đàn trước hero ở màn hình đầu trang chủ, tên/ngày/địa điểm/hạn nhận theo tài liệu. Đã ghim sự kiện thật lên đầu mục Sự kiện; carousel và trạng thái không giới hạn giữ nguyên.
- Trong sự kiện Diễn đàn, đổi nhãn tab thu form hiện tại thành Hồ sơ Diễn đàn; hồ sơ luồng cũ có nhãn riêng. Tên file trong ZIP phản biện có mã ẩn danh, gói CSV/hành chính tách riêng; giữ file và hồ sơ gốc.
- Bổ sung phần Xem trước Quy chế ngay ở mục Tham gia, cạnh nút xem/tải. Dùng chung bộ đọc tài liệu hiện có; nội dung 133 đoạn và 01 bảng phụ lục khớp DOCX gốc (so sánh văn bản sau chuẩn hóa khoảng trắng), DOCX tải xuống trùng SHA-256 bản người dùng chỉ định.
- Production chưa có CLB công bố đang hiệu lực, nên hiển thị thông báo chờ quyết định; không tự công nhận/công khai các CLB cũ.
- Kiểm chứng: 75/75 test đạt, không bỏ qua (28 root, 13 frontend, 34 backend); build Pages/TypeScript và whitespace đạt. Test bổ sung kiểm tra thông báo trước hero, nội dung Quy chế đến Điều 18, tab hồ sơ và ZIP có mã trong tên file nhưng không kèm ánh xạ/tệp hành chính. Không tạo dữ liệu QA trên production.


## Sự kiện không giới hạn đăng ký — 06/12/2026

- Đã thêm lựa chọn **Không giới hạn số lượng đăng ký** trong thông tin sự kiện Admin. Khi bật, trang công khai ẩn số chỗ, tỷ lệ và thanh tiến trình; đăng ký không bị đưa vào danh sách chờ do đầy chỗ. Sự kiện mới vẫn mặc định 50 chỗ nếu chưa bật.
- Migration 011 đã áp dụng production sau backup, trong transaction đối chiếu bản ghi gốc public/Auth/Storage. Đã bật không giới hạn cho Diễn đàn hiện tại, giữ số 50 làm cấu hình giới hạn cũ để Admin dùng lại khi tắt. Biểu mẫu, carousel và quy định tuyển chọn tối đa 20 nhóm giữ nguyên.
- Kiểm thử: **75/75 đạt, không bỏ qua** (28 root, 13 frontend, 34 backend), build Pages/TypeScript và whitespace đạt. SQL/RLS kiểm tra vượt số chỗ, chuyển lượt chờ giữ ID/thứ tự, quyền/hạn nhận, chuyển lại giới hạn, rollback và chạy lại migration; UI kiểm tra bật/tắt/lưu/mở lại và ẩn dòng số chỗ ở trang công khai.
- Chi tiết sử dụng: [UNLIMITED_EVENT_REGISTRATION.md](docs/UNLIMITED_EVENT_REGISTRATION.md). Các số 73 bên dưới là kết quả đợt trước.


## Đối chiếu lại DOCX gốc ngày 06/12/2026

- Đã đọc toàn bộ Kế hoạch, Thể lệ và Quy chế trong docs của workspace. Tên chính thức: **Diễn đàn “Sinh viên nghiên cứu khoa học” năm 2026**. Bảng đối chiếu nội dung và điều/mục nguồn: [FORUM_CONTENT_REVIEW.md](docs/FORUM_CONTENT_REVIEW.md).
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


Cập nhật ngày **06/12/2026**, theo giờ Việt Nam. Phạm vi: bản sửa và đợt kiểm thử local trong thư mục `main`.

Nhánh làm việc: **`feat/svnckh-forum-2026`**. Bản chức năng và status ban đầu đã được push với commit **`c78f340`**. Đợt QA sau đó đã chạy **68/68 test đạt** và sửa lỗi tải trùng minh chứng CLB; bộ test, bản sửa lỗi và báo cáo được đưa vào commit QA tiếp theo trên chính nhánh phụ này. Không tác động `main`, không deploy và không thay đổi dữ liệu Supabase thật.

Báo cáo cập nhật: [docs/LOCAL_QA_REPORT.md](docs/LOCAL_QA_REPORT.md). Các kết quả DOM/SQL cục bộ không được coi là đã nghiệm thu trình duyệt, Auth/Storage hoặc email thật.

## Goal

### Trạng thái mới nhất: Admin 5 mục, Tin tức/Sự kiện và carousel

- Menu Admin và dropdown quản trị dùng chung đúng 5 mục: **Hồ sơ CLB, Sự kiện, Tin tức, Người dùng, Công bố thành viên**. Bỏ Diễn đàn khỏi dropdown chính; không còn mục chính “Biểu mẫu sự kiện” hay “Bài viết cũ”.
- Mỗi sự kiện có điều hướng riêng: Thông tin, Biểu mẫu, Người tham gia, Câu trả lời đăng ký. Diễn đàn 2026 có thêm lối xem hồ sơ nghiên cứu cũ bên trong sự kiện; giữ nguyên các bảng, mã hồ sơ và đường dẫn cũ để tương thích.
- Tin tức quản lý chung `news_posts` và `network_articles`, gồm cả bài đã viết bằng bộ soạn trước. Có thể sửa bài cũ từ cùng danh sách; không chuyển đổi/xóa bản ghi. Bài viết mang nhãn `kind=event` trước đây được phân loại là tin bài trên giao diện, không sửa giá trị cũ trong database.
- Công khai tách `/tin-tuc` và `/su-kien`, giữ bố cục bộ lọc/lưới và theme chung. Trang chủ có carousel sự kiện nổi bật và phần Tin tức riêng.
- Carousel chọn/sắp xếp/bỏ chọn trong **Admin → Sự kiện**, tối đa 5 sự kiện công khai đã công bố. Có nút chuyển và chọn slide, hỗ trợ phím mũi tên, không tự chạy. Ảnh/tiêu đề lấy từ sự kiện và chỉnh tại Thông tin sự kiện.
- Migration mới **010** tạo cấu hình thứ tự carousel, giữ sự kiện nổi bật cũ khi có thể. Database kiểm tra quyền admin, số lượng, mã trùng, trạng thái công bố/phạm vi; lưu lỗi rollback cấu hình cũ. Ghim độc lập với carousel. Không chạy migration lên database thật.
- Kiểm chứng: **73/73 test đạt, không bỏ qua**; build Pages/TypeScript và whitespace đạt. Chạy thêm kiểm tra dropdown/luồng tích hợp sau khi đồng bộ menu. Không push/merge/deploy.
- QA mới: **http://127.0.0.1:5191**, API **54331**, gồm dữ liệu giả để thử 3 slide và bài viết ở cả hai schema. Phiên QA cũ 5190/54330 và dữ liệu trong bộ nhớ được giữ nguyên. Ghi nhận trước đợt rà theme ở trên: chưa xác nhận trực quan bản Admin mới qua Chrome: công cụ gặp cửa sổ bị thu nhỏ, không lấy được trạng thái để tiếp tục; DOM/SSR đã kiểm tra.
- File bổ sung: `lib/admin-navigation.ts`, `components/EventWorkspaceNav.tsx`, `components/FeaturedEventsCarousel.tsx`, `pages/EventHighlightsEditor.tsx`, `lib/event-highlights.ts`, migration 010. Các file trang/router/service, checklist QA và báo cáo được cập nhật.

Kiểm thử tiếp cho cấu trúc mới (không bổ sung tính năng):

- [ ] Kiểm tra trực quan desktop/mobile: menu 5 mục, dropdown, carousel 0/1/5 slide, nút/phím và thứ tự sau tải lại.
- [ ] Trên staging riêng, thử hai admin lưu đồng thời, thêm sự kiện thứ 6, sự kiện chưa công bố/riêng tư/bị hủy và ghim trong khi đổi carousel.
- [ ] Kiểm tra các bài cũ/ảnh/tệp/snapshot và hồ sơ Diễn đàn/CLB còn đọc/sửa đúng quyền trước/sau migration, cùng các URI cũ.
- [ ] Thử từ từng sự kiện: sửa thông tin/ảnh, sửa form giữ câu hỏi cũ, xem đúng câu trả lời/người tham gia, CSV và ZIP không trộn sự kiện.

### Cập nhật tích hợp TRK95 và bố cục Tin tức – Sự kiện

Cập nhật form theo yêu cầu tiếp theo: các câu hỏi cùng một khối trắng liên tục, bỏ card riêng từng câu; phần nhóm cũng bỏ khung lồng. Mẫu Diễn đàn khôi phục đề tài/lĩnh vực, giới thiệu tùy chọn, 02–03 câu hỏi Hội đồng, nhóm 01–03 sinh viên, tóm tắt IEEE 02–04 trang, xác nhận giảng viên và cam kết. Thành viên có đủ ngành học, năm học, CLB tùy chọn cùng các trường/ảnh đã có. Nút bổ sung mẫu chỉ nối trường còn thiếu, không thay mã/cấu hình/thứ tự câu hỏi cũ. Không thay SQL hoặc dữ liệu production; chỉ bổ sung schema form trong bản QA riêng để xem thử, giữ nguyên các câu hỏi đã có.

- Đã đọc báo cáo `docs/Bao_cao_web_svnckh_2026-12-06.md`, đối chiếu commit `4d1f3930be3711a5c02263917de908a8af8d6f51` và tích hợp chọn lọc trên nhánh hiện tại.
- Danh sách dùng bộ lọc trái, lưới ảnh ba cột, tìm kiếm/chủ đề/loại nội dung/ngày Việt Nam, sắp xếp và phân trang. Giữ kiểu chữ và màu xanh chung; bỏ banner Diễn đàn riêng trên trang chủ và masthead sự kiện lớn.
- Diễn đàn nằm trong danh sách sự kiện. Admin có mẫu tạo bản nháp; khi công bố, đường dẫn Diễn đàn mở sự kiện tương ứng. Hồ sơ cũ giữ đường truy cập và dữ liệu.
- Ghim sự kiện đưa lên đầu danh sách; nổi bật chọn nội dung trang chủ. Hai trạng thái độc lập, chỉ có một nội dung nổi bật giữa tin mới và sự kiện.
- Tích hợp form tùy chỉnh của TRK95, mặc định là đăng ký tham gia. Gửi form và đăng ký/chờ chỗ cùng transaction; gửi lại không nhân đôi lượt đăng ký. Admin xem câu trả lời, CSV và ZIP.
- Bảng tin mới dùng `news_posts`, tiếp tục đọc bài/tư liệu cũ; tệp form mới dùng bucket riêng. Nối lại hồ sơ cá nhân và quản lý người dùng, kiểm tra trường/đơn vị đã lưu.
- Thêm migration 008–009, giữ nguyên 001–007. Không chạy SQL vào Supabase thật, không push/merge/deploy đợt tích hợp này.
- Kiểm chứng: **71/71 test đạt**, không bỏ qua; TypeScript/build Pages/whitespace đạt. Các test SQL và render liên quan được chạy lại sau sửa cuối. Chrome desktop đã xem trực quan và thử tìm kiếm/áp dụng/xóa bộ lọc.
- File chính: `ContentPages.tsx`, `NewsManagementPage.tsx`, `EventFormBuilder.tsx`, `EventSubmissionsPage.tsx`, `EventManagementPage.tsx`, `EventsPage.tsx`, `ForumInfoPage.tsx`, `LandingPage.tsx`, `event-content.service.ts`, `content-catalog.ts`, `content.css`, migration 008–009 và `tests/`.
- Xem thử riêng ở `http://127.0.0.1:5190/#/su-kien` (API 54330), giữ phiên QA cũ 5187/54329. Hướng dẫn: `docs/LOCAL_MANUAL_QA.md`.

Các mục kiểm thử tiếp của đợt tích hợp:

- [ ] Kiểm tra mobile thật, nhiều chiều rộng, ảnh bìa/PDF thật và in/tải tài liệu.
- [ ] Đối chiếu lịch sử migration/schema/policy/bucket staging với bản TRK95 gốc; nếu bản đó đã chạy, kiểm tra xung đột tên policy `forum_upload` với migration 005 trước khi triển khai.
- [ ] Thử form, đăng ký/chờ/hủy, công bố/gỡ bài, ghim/nổi bật, tải tài liệu, CSV và hai ZIP trên staging; thử bằng tài khoản khác để kiểm tra dữ liệu riêng.
- [ ] Kiểm tra dữ liệu và file cũ trước/sau migration trên bản sao phục hồi, đặc biệt tệp TRK95 đã lưu ở `forum-private`.
- [ ] Kiểm tra email xác minh/khôi phục, PKCE, JWT, Storage/signed URL và SMTP thật trên môi trường thử riêng.

Hoàn thiện các phần chỉnh sửa theo tài liệu SVNCKH: Tin tức – Sự kiện, thông tin và hồ sơ Diễn đàn 2026, hồ sơ CLB theo Quy chế và công bố thành viên; bảo toàn dữ liệu, minh chứng và lịch sử đã có.

Giai đoạn tiếp theo tập trung **kiểm thử và xác minh các phần đã triển khai**, sửa lỗi nếu kiểm thử phát hiện. Không mở rộng tính năng hoặc đưa các phân hệ ngoài phạm vi trở lại dự án.

## Missions

| Nhiệm vụ | Nội dung đã triển khai | Trạng thái |
| --- | --- | --- |
| Trang chủ và điều hướng | Đổi menu Sự kiện; thông báo Diễn đàn ở đầu; liên kết tin bài, Quy chế và danh sách thành viên | Có mã nguồn cục bộ; chờ kiểm thử trực quan |
| Tin tức – Sự kiện | Danh sách, chi tiết, soạn bài, xem trước, nháp/công bố, ghim, đường dẫn tùy chọn, ảnh và PDF; giữ nội dung giới thiệu cũ | Có mã nguồn; chờ UAT trình duyệt và Storage |
| Thông tin Diễn đàn | Điều kiện, lĩnh vực, quyền lợi, lịch, tài liệu xem/tải, mẫu xác nhận giảng viên để in/lưu PDF | Có mã nguồn; chờ kiểm tra hiển thị, in và tải thực tế |
| Hồ sơ Diễn đàn | Nháp, nhóm 1–3 sinh viên, một người trình bày, câu hỏi, minh chứng từng người, cam kết, gửi/bổ sung, phiên bản và lịch sử | Đã kiểm thử nghiệp vụ cục bộ; chờ UAT luồng đầy đủ |
| Quản trị và xét chọn Diễn đàn | Rà soát, yêu cầu bổ sung, tải bài theo mã, nhập phiếu phản biện, bảng điểm, ghi điểm Hội đồng, chọn tối đa 20 nhóm, dự bị và phản hồi tham dự | Đã kiểm thử quy tắc backend; chờ UAT theo vai trò |
| Hồ sơ CLB | Chính thức/liên kết, danh mục tỉnh/lĩnh vực, thời điểm thành lập, đầu mối, cố vấn, minh chứng, tán thành Quy chế và snapshot | Đã kiểm thử dữ liệu cũ/mới trên PGlite; chờ UAT giao diện |
| Công bố thành viên | Danh sách công khai tối thiểu, quyết định thay đổi tư cách, đề nghị tạm dừng/rút tên và kiểm tra báo trước 15 ngày | Đã kiểm thử quy tắc cục bộ; chờ UAT công khai/phân quyền |
| Thông báo email | Hàng đợi, trạng thái gửi và worker backend có cơ chế chống xử lý/gửi lặp | Đã kiểm thử giả lập; chưa gửi thư thật |
| Bảo toàn dữ liệu | Migration bổ sung, giữ migration cũ; snapshot, tệp mới không ghi đè; công cụ backup và hướng dẫn khôi phục | Đã kiểm thử tính bảo toàn trên dữ liệu thử; chưa backup/restore dữ liệu thật |

Quy tắc thời hạn đã chốt: nhận hồ sơ mới đến hết **10/12/2026**, đóng từ **00:00 ngày 11/12/2026, GMT+7**. Hồ sơ được yêu cầu bổ sung có **một lần gửi lại trong 24 giờ từ yêu cầu**, kể cả qua thời điểm đóng nhận mới.

## Các file liên quan

Các đường dẫn trong bảng tính từ thư mục `main`.

| Nhóm | File/thư mục |
| --- | --- |
| Router và điều hướng | `frontend/src/App.tsx`, `frontend/src/components/PortalLayout.tsx`, `HeaderAccount.tsx`, `ProtectedRoute.tsx` |
| Xác thực và đích quay lại | `frontend/src/pages/AuthPage.tsx`, `frontend/src/contexts/AuthContext.tsx`, `frontend/src/lib/auth-destination.ts` |
| Trang chủ và nội dung cũ | `frontend/src/pages/LandingPage.tsx`, `frontend/src/features/landing/ActivityCarousel.tsx`, `frontend/src/lib/legacy-activities.ts` |
| Tin bài | `frontend/src/pages/NewsPage.tsx`, `frontend/src/components/ArticleBody.tsx`, `frontend/src/services/content.service.ts` |
| Sự kiện hiện hữu | `frontend/src/pages/EventsPage.tsx`, `EventManagementPage.tsx` |
| Diễn đàn | `frontend/src/pages/ForumInfoPage.tsx`, `ForumApplicationsPage.tsx`, `ForumAdminPage.tsx`, `frontend/src/lib/forum.ts`, `frontend/src/services/forum.service.ts` |
| Hồ sơ CLB | `frontend/src/features/applications/ClubApplicationForm.tsx`, `ClubRegistrationFields.tsx`, `ApplicationHistory.tsx`, `MembershipChangeForm.tsx` |
| Quản trị, danh bạ và dữ liệu CLB | `frontend/src/pages/ApplicationAdminPage.tsx`, `DirectoryPage.tsx`, `frontend/src/services/clubs.service.ts`, `admin.service.ts`, `directory.service.ts`, `frontend/src/lib/club-registration.ts`, `frontend/src/types/domain.ts` |
| Tài liệu công khai | `frontend/src/pages/DocumentPage.tsx`, `frontend/src/data/documents.json`, `frontend/public/documents/ke-hoach.docx`, `the-le.docx`, `quy-che.docx` |
| Giao diện | `frontend/src/styles/expansion.css`, `frontend/src/main.tsx`; tái sử dụng các stylesheet hiện có |
| Migration bổ sung | `backend/supabase/migrations/202612060005_forum_content.sql`, `202612060006_club_extensions.sql`, `202612060007_forum_mail_queue.sql` |
| Công cụ backend | `backend/scripts/backup-data.mjs`, `backend/scripts/send-forum-mail.mjs` |
| Kiểm thử bổ sung | `backend/tests/expansion.test.mjs`, `backend/tests/forum-mail.test.mjs`, `frontend/tests/forum.test.mjs`, `tests/public-render.test.mjs` |
| Kiểm thử hồi quy | Các bài test sẵn có trong `backend/tests/`, `frontend/tests/`, `tests/architecture.test.mjs` |
| Hướng dẫn và triển khai | [docs/EXPANSION_SAFETY.md](docs/EXPANSION_SAFETY.md), `README.md`, `docs/ARCHITECTURE.md`, `docs/SIMPLE_APPLICATIONS.md`, `docs/SUPABASE_SETUP.md`, `.github/workflows/deploy-pages.yml` |

Tài liệu yêu cầu và checklist gốc nằm tại `../docs/` của workspace, **ngoài Git root `main`**. Các bản Word cần hiển thị trên web đã được sao chép vào `frontend/public/documents/`; không chỉnh sửa nội dung bản gốc.

## Trạng thái hiện tại

- Bản chức năng đã được push lên nhánh phụ ở commit `c78f340`. Đợt QA bổ sung kiểm thử tương tác và sửa lỗi QA-01; bộ thay đổi được cập nhật lên chính nhánh phụ theo yêu cầu chủ dự án.
- Chưa áp dụng migration 005–007 lên Supabase thật; chưa chạy migration cũ, bootstrap admin hoặc thao tác thay đổi dữ liệu thật.
- Frontend mới sử dụng các bảng/RPC mới. Không coi bản mới đã sẵn sàng dùng đầy đủ với backend hiện chưa có các migration bổ sung.
- Chưa deploy website mới, chưa gửi email thật và chưa chạy công cụ backup ở chế độ lấy dữ liệu thật.
- Đã lưu ZIP mã nguồn trước chỉnh sửa trong `.local-backups/` ở gốc workspace. Đây **không phải** backup database/Storage thật.
- Thư mục `main/supabase/` chưa được Git theo dõi đã tồn tại trước đợt sửa; không tự thêm nó vào commit cùng các thay đổi mới.
- Workflow hiện chỉ tự deploy khi push vào `main`; có cả chế độ chạy thủ công. Push lên nhánh phụ không tự kích hoạt deploy theo cấu hình hiện tại.

Kết quả kiểm chứng gần nhất trong đợt triển khai ngày 06/12/2026:

| Kiểm tra | Kết quả |
| --- | --- |
| Kiến trúc và kết xuất HTML công khai | 5/5 đạt |
| Frontend | 13/13 đạt |
| Backend trên PGlite/giả lập HTTP | 34/34 đạt |
| Tổng kiểm thử tự động trước QA tương tác | **52/52 đạt** |
| Tổng kiểm thử mới nhất, gồm QA tương tác | **68/68 đạt, không fail/skip** |
| TypeScript | Đạt |
| `npm.cmd run build:pages` | Đạt |
| `git diff --check` | Không ghi nhận lỗi |
| Checksum migration 001–004 | Không đổi so với ZIP trước sửa |
| Checksum ba bản Word trong public | Giống nguyên byte với tài liệu nguồn |

Đã chạy lại toàn bộ `npm.cmd test` và build Pages sau sửa lỗi QA-01: 21 test gốc repository, 13 frontend và 34 backend đều đạt. TypeScript trong build và `git diff --check` đều đạt. Chi tiết 15 kịch bản tương tác nằm trong báo cáo QA; không thay thế UAT trên production.

## Lỗi và giới hạn đã biết

| Nội dung | Tình trạng / ảnh hưởng |
| --- | --- |
| QA-01: tải trùng PDF sau lưu nháp CLB | Đã tái hiện tăng từ 1 lên 2 tệp khi bấm gửi; đã sửa và có test hồi quy. Lần kiểm tra cuối không còn test/TypeScript/build thất bại. |
| Kết nối công cụ trình duyệt | Lần kiểm tra trước báo `The browser access host is unavailable`; chưa nghiệm thu trực quan desktop/mobile. Đây là trở ngại công cụ, chưa xác định là lỗi website. |
| Auth/Storage trên dịch vụ thật | Có kiểm thử DOM → service → SQL/RLS cục bộ với Auth/Storage transport giả lập. Chưa xác nhận GoTrue, Storage HTTP, callback, URL ký hoặc dữ liệu thật. |
| Backend chưa áp dụng migration mới | Các chức năng mới có thể báo thiếu bảng/RPC nếu chạy frontend mới với backend cũ. Cần kiểm chứng bộ frontend/schema đồng bộ trên staging. |
| Email và backup thật | Worker chỉ qua giả lập, công cụ backup mới chạy chế độ khô. Chưa xác minh gửi/nhận thư, backup hoàn chỉnh hoặc restore thực tế. |
| Bản tóm tắt ẩn danh | Tên file tải được đổi theo mã; hệ thống không tự xóa mọi danh tính trong nội dung/metadata PDF. Cần kiểm tra thao tác rà soát đã có. |
| Kiểm tra minh chứng | Có kiểm tra loại/dung lượng tệp; tính hợp lệ chữ ký, thẻ sinh viên và nội dung hồ sơ vẫn do BTC rà soát. Chưa tích hợp quét mã độc tự động. Không đưa việc xây chức năng này vào danh sách việc tiếp theo của tài liệu này. |
| Văn bản và mẫu giảng viên | Các chỗ trống số/ngày văn bản gốc được giữ nguyên. Mẫu giảng viên mới có nhãn tham khảo; cần kiểm tra hiển thị/in để tránh người dùng hiểu nhầm thành văn bản đã ban hành. |

## Kết quả QA tương tác đã hoàn thành

- [x] Các luồng khách, tài liệu, điều hướng, trang lỗi và chặn admin.
- [x] Tin bài: xem trước, nháp/công bố/gỡ, ảnh/PDF, slug, tìm kiếm và phân trang.
- [x] Diễn đàn: nhóm, minh chứng, nháp/gửi/bổ sung, snapshot, phản biện, điểm Hội đồng, xét chọn và phản hồi tham dự.
- [x] CLB chính thức/liên kết, quyết định công nhận, danh bạ và đề nghị thay đổi tư cách.
- [x] Sự kiện: nháp/công bố, đăng ký/chờ/hủy/chuyển lượt, điểm danh, CSV, phản hồi, kết thúc/hủy.
- [x] Mất upload giữa chừng: thử lại giữ ID và tệp thành công, không tạo bản nháp/tệp trùng.
- [x] Tài khoản: đăng ký, xác minh, đăng nhập, cooldown, reset/khôi phục và profile khóa trong Auth mô phỏng.
- [x] Sửa và kiểm thử hồi quy QA-01; dùng chính đường dẫn file upload cho minh chứng tương ứng.

Các ô hoàn thành trên chỉ áp dụng cho DOM/SQL test local. Các mục nghiệm thu dịch vụ và thiết bị thật bên dưới vẫn cần thực hiện.

## Các mục cần làm tiếp — chỉ kiểm thử phần đã có

Danh sách dưới đây là checklist QA/UAT. Không phải backlog tạo tính năng. Nếu phát hiện lỗi, ghi rõ bước tái hiện, kết quả mong đợi/thực tế, môi trường và file liên quan; sửa trong phạm vi hiện có rồi kiểm thử lại phần bị ảnh hưởng.

### 1. Bảo toàn dữ liệu và môi trường kiểm thử

- [ ] Kiểm tra công cụ backup đã có trên môi trường được phép: database và Storage cùng project, đủ tệp, checksum/manifest hợp lệ; không ghi dữ liệu cá nhân vào public hoặc Git.
- [ ] Khôi phục bản sao vào project thử độc lập, xác minh hồ sơ/phiên bản/quyết định và tải lại tệp mẫu. Không restore đè production.
- [ ] Thử migration 005 → 006 → 007 sau 004 trên staging. So sánh bản ghi, số lượng và checksum dữ liệu cũ trước/sau; xác minh hồ sơ cũ vẫn đọc được.
- [ ] Kiểm tra quyền của trigger/RPC/RLS và bucket trên Supabase thật của môi trường thử; không chỉ dựa vào PGlite.

Việc chuẩn bị hoặc dùng môi trường ngoài máy chỉ thực hiện khi được cho phép; tài liệu này không tự cho phép áp dụng SQL hay ghi dữ liệu production.

### 2. Giao diện, điều hướng và xác thực

- [ ] Kiểm tra desktop/mobile: banner đầu trang, menu Sự kiện, tab admin, bảng, form, ảnh xem trước và tài liệu; không tràn hoặc che nội dung.
- [ ] Kiểm tra link trang chủ → Diễn đàn → hồ sơ; URL cũ, mở trực tiếp, tải lại trang và quay lại danh sách.
- [ ] Thử đăng nhập/đăng ký/xác minh email rồi quay lại đúng hồ sơ Diễn đàn hoặc CLB; thử liên kết lỗi/hết hạn và trình duyệt không cho lưu storage.
- [ ] Kiểm tra bàn phím, nhãn form, trạng thái đang tải/lỗi/rỗng và thông báo khi thiếu dữ liệu hoặc mất mạng.

### 3. Hồ sơ và xét chọn Diễn đàn

- [ ] Thử nháp, mở lại, gửi và bổ sung cho nhóm 1/3 sinh viên; xác minh nhóm 4 người, trùng người, thiếu minh chứng hoặc cam kết bị chặn đúng.
- [ ] Thử chọn/thay người trình bày; kiểm tra hai hồ sơ dùng cùng email hoặc mã sinh viên/trường, kể cả khi gửi đồng thời.
- [ ] Thử upload ảnh/PDF đúng/sai loại, quá 10 MB, tải lỗi giữa chừng và gửi lại; xác minh không mất dữ liệu đã lưu, không ghi đè tệp cũ.
- [ ] Kiểm tra thời điểm trước/đúng/sau 00:00 ngày 11/12/2026 theo GMT+7; hạn bổ sung 24 giờ, hết hạn và yêu cầu bổ sung lần hai.
- [ ] Kiểm tra snapshot/lịch sử trước và sau bổ sung; không thay đổi phiên bản đã nộp.
- [ ] Thử các vai trò khách, người nộp A/B và BTC: URL/API/Storage trực tiếp không làm lộ hồ sơ hoặc ảnh của người khác.
- [ ] Tải thử bài theo mã; kiểm tra tên file, phiên bản và nội dung gói tải. Xác minh quy trình rà soát nội dung/metadata, không kèm ảnh/thẻ hoặc bảng đối chiếu danh tính.
- [ ] Thử nhập phiếu, trọng số, chênh lệch đúng 1,0 và lớn hơn 1,0, phiếu thứ ba, xung đột trường, điểm Hội đồng và thứ tự bảng điểm.
- [ ] Thử giới hạn 20 nhóm, danh sách dự bị, xác nhận/từ chối tham dự và thay thế theo quyết định BTC; không tự chuyển lượt theo thứ tự nộp.

### 4. Tin tức – Sự kiện và hồ sơ CLB

- [ ] Thử soạn/xem trước/lưu nháp/công bố/gỡ bài, ghim, slug trùng hoặc không hợp lệ, ảnh bìa mới, ảnh trong bài và PDF đính kèm.
- [ ] Xác minh bài/tệp nháp không công khai; kiểm tra link tải ký, nội dung có ký tự HTML và các thẻ giới thiệu cũ vẫn mở đúng.
- [ ] Kiểm thử hồi quy sự kiện hiện hữu: tạo/sửa/công bố, đăng ký/hủy/chờ, quản lý người tham gia, điểm danh và CSV.
- [ ] Thử hồ sơ CLB chính thức/liên kết: trường bắt buộc tương ứng, quyết định thành lập, một năm học, đầu mối, cố vấn và đồng ý Quy chế.
- [ ] Mở hồ sơ CLB cũ có tỉnh/lĩnh vực tự do, xem minh chứng/snapshot; thử bổ sung và nộp lại trên dữ liệu thử, xác minh lịch sử giữ nguyên.
- [ ] Xác minh duyệt liên kết không cấp quyền chính thức; gọi API trực tiếp không vượt được điều kiện xét duyệt.
- [ ] Kiểm tra danh bạ/bộ lọc/công bố quyết định, không lộ liên hệ cá nhân hoặc minh chứng; chưa công nhận không vào danh sách chính thức.
- [ ] Thử đề nghị tạm dừng/rút tên, văn bản xác nhận, mốc báo trước 15 ngày, quyết định có hiệu lực và quyền sau thay đổi tư cách.

### 5. Email, tài liệu và kiểm tra kết thúc

- [ ] Với cấu hình và địa chỉ thử được phép, kiểm tra xác minh/khôi phục tài khoản và email nghiệp vụ đã có: tiếp nhận, bổ sung, được chọn/dự bị/không được chọn.
- [ ] Kiểm tra trạng thái chờ/đang gửi/lỗi/đã gửi, retry, hai worker, mất kết nối sau khi nhà cung cấp nhận thư và chống gửi trùng. Không gửi hàng loạt tới người dùng thật để thử.
- [ ] Kiểm tra thư đến đúng người, đúng mã/nhận xét, không lộ danh tính chuyên gia hoặc ảnh/thẻ; liên kết trong thư trở lại đúng hồ sơ.
- [ ] Mở/tải ba tài liệu gốc, kiểm tra bảng và tiếng Việt; in/lưu PDF mẫu giảng viên, kiểm tra ngắt trang và vùng ký; kiểm tra liên kết mẫu IEEE.
- [ ] Sau khi có sửa lỗi từ UAT, chạy lại kiểm thử liên quan và các lệnh kiểm tra dự án; ghi kết quả mới, không dùng kết quả cũ thay cho lần kiểm chứng mới.

```powershell
# Chạy từ thư mục main khi kiểm chứng mã nguồn hoặc sau sửa lỗi:
npm.cmd test
npm.cmd run typecheck
npm.cmd run build:pages
git diff --check
```

## Lưu ý trước khi push nhánh phụ

- Bản chức năng đã push ở `c78f340` trên nhánh phụ. Các file QA và sửa lỗi bổ sung được đưa vào commit tiếp theo trên cùng nhánh phụ theo yêu cầu chủ dự án.
- Khi có chỉ dẫn tiếp tục, chỉ đưa mã nguồn, migration bổ sung, kiểm thử và tài liệu liên quan vào commit; loại trừ secret, dữ liệu backup, output build và file có sẵn không thuộc đợt sửa.
- Không merge vào `main`, kích hoạt workflow thủ công hoặc áp dụng migration thật chỉ vì đã push nhánh phụ.

## Chuẩn bị đưa lên main ngày 06/12/2026

- Toàn bộ test mới nhất: 73/73 đạt, không bỏ qua; build Pages/TypeScript đạt.
- Chỉ đưa mã nguồn, migration và tài liệu QA lên Git. Dữ liệu sự kiện/tin tức/tài khoản giả nằm trong database QA ở bộ nhớ, không được xuất hay đưa vào website thật. Không đưa .env, bootstrap-admin.sql hoặc bản backup lên Git.
- Không chạy migration lên Supabase thật và không thay đổi/xóa sự kiện, tin tức thật. Workflow main tự build/test rồi deploy Pages. Các chức năng phụ thuộc migration 008–010 cần được vận hành database riêng.
# Cập nhật 07/12/2026 — ảnh bìa, PDF và footer

- Goal: dùng ảnh bìa và hai PDF Diễn đàn mới do người quản trị cung cấp; cập nhật thông tin footer.
- Missions: thay ảnh bìa sự kiện thật; chuyển toàn bộ liên kết xem/tải Kế hoạch và Thể lệ sang PDF; tên Trung tâm một dòng trên desktop, email `tainangviet.twd@gmail.com` ở dòng dưới. Màn hình nhỏ cho phép tên xuống dòng để không tràn ngang.
- Các file liên quan: `frontend/public/assets/forum-2026-cover.jpg`, `frontend/public/documents/{ke-hoach,the-le}.pdf`, `DocumentContent.tsx`, `DocumentPage.tsx`, `EventCover.tsx`, `LandingPage.tsx`, các liên kết sự kiện và CSS.
- Trạng thái dữ liệu: đã lưu dự phòng bản ghi Diễn đàn trước khi cập nhật. Chỉ đổi ảnh bìa; dữ liệu sự kiện khác giữ nguyên. PDF sao chép nguyên byte từ `docs`; Word gốc vẫn được giữ lại. Không hiển thị bản đọc HTML cũ bên dưới PDF mới.
- Cần kiểm tra tiếp: xem/tải cả hai PDF trên web thật; ảnh bìa tại carousel, danh sách và chi tiết; footer desktop/mobile và liên kết email. Không cần thêm tính năng mới.
# Cập nhật 07/12/2026 — banner trang chủ theo sự kiện được ghim

- Goal: quản lý banner bằng Admin và tự ẩn khi sự kiện kết thúc.
- Missions: thay banner Diễn đàn cố định bằng sự kiện công khai được ghim; lấy tiêu đề, thời gian, địa điểm, hạn đăng ký và liên kết từ sự kiện. Ghim nhiều sự kiện thì chọn ngày bắt đầu sớm nhất trong số sự kiện chưa kết thúc; không có sự kiện phù hợp thì không hiện banner.
- Các file liên quan: `EventAnnouncement.tsx`, `lib/event-banner.ts`, `LandingPage.tsx`, `ContentPages.tsx`, `EventManagementPage.tsx`, `tests/event-banner.test.mjs`, `tests/public-render.test.mjs`.
- Trạng thái hiện tại: dùng nút Ghim/Bỏ ghim sẵn có trong Admin → Sự kiện, độc lập với carousel; tự ẩn tại `ends_at` ngay khi trang còn mở, hoặc khi dữ liệu sự kiện đã hủy/đã kết thúc được tải lại. Khi trở lại tab, trang lấy lại cấu hình. Dùng chung một lần tải dữ liệu cho banner và nội dung trang chủ. Không thay đổi dữ liệu hay schema.
- Kiểm tra: selector loại sự kiện nháp, riêng tư, bỏ ghim, hủy, đã kết thúc và thời gian lỗi; kiểm tra đúng mốc kết thúc và chuyển sự kiện tiếp theo; test giao diện tự ẩn không cần tải lại và cập nhật nội dung theo sự kiện.
- Cần test tiếp trên web thật: Ghim/Bỏ ghim, sửa thông tin sự kiện, kiểm tra banner tự ẩn theo giờ kết thúc. Không cần tạo tính năng mới.
# Cập nhật 09/12/2026 — khôi phục xác minh email hết hạn

- Goal: người dùng mở link cũ/hết hạn có thể nhận link xác minh mới từ màn hình đăng nhập.
- Missions: thêm Gửi lại email xác minh tại đăng nhập; kiểm tra email đầu vào; dùng lại giới hạn 60 giây/chống gửi đồng thời; giải thích lỗi link hết hạn/đã sử dụng, hướng dẫn phân biệt xác minh với quên mật khẩu.
- Các file liên quan: `AuthPage.tsx`, `auth.service.ts`, `lib/auth-callback.ts`, `styles/portal.css`, `frontend/tests/navigation.test.mjs`, `tests/local-workflows.test.mjs`.
- Trạng thái: log xác minh ngày 09/12 có lỗi link hết hạn; tài khoản được báo đã xác minh qua `/verify` lúc 15:33. Không tự xác minh tài khoản, không đổi mật khẩu hoặc tăng hạn dùng token (đang 1 giờ). Link cũ đã dùng không dùng lại được.
- Kiểm tra: local UI phải gửi đúng yêu cầu resend, giữ form/đích đến, không tạo phiên hay tự xác minh, khóa gửi lặp trong thời gian chờ; callback xóa lỗi/token khỏi URL.
- Cần test tiếp: người dùng đăng nhập lại sau xác minh; thử đường gửi lại từ màn hình đăng nhập bằng hộp thư thử được phép sử dụng. Không cần tạo tính năng mới.
# Local QA 10/12/2026 — xem hồ sơ Admin và ZIP

- Goal: xem đầy đủ câu trả lời theo biểu mẫu đã nộp và tệp trong một trang; ZIP hành chính dễ tra cứu.
- Missions: form chỉ đọc theo snapshot, preview tệp riêng tư ngay trong hồ sơ, Excel nhiều sheet/phân trang, ZIP có trang bắt đầu và bản hồ sơ HTML, mẫu QA để thử nhanh.
- Các file liên quan: `SubmissionFormReview`, `PrivateAttachment`, `ClubSubmittedForm`, `LegacyForumReview`, `DocumentPreview`; các trang Admin hồ sơ; `lib/submission-review.ts`, `lib/submission-package.ts`; `scripts/dev-qa.mjs`, `scripts/seed-admin-review-qa.mjs`; kiểm thử và `docs/ADMIN_SUBMISSION_REVIEW_QA.md`.
- Trạng thái: chỉ thay đổi working tree local. Chưa commit/push. Không chạy migration hoặc truy cập dữ liệu thật cho yêu cầu này. QA dùng dữ liệu giả trong bộ nhớ, chỉ bind 127.0.0.1.
- Lỗi/giới hạn: định dạng đặc thù/DOC cũ/tệp có mật khẩu chưa có bộ chuyển đổi, ghi rõ trong hướng dẫn. Xem Excel là giá trị đã lưu, không chạy macro. Chưa xác nhận trực quan do công cụ chụp bị xét duyệt tự động từ chối khi Chrome ở YouTube ngoài phạm vi.
- Cần làm tiếp: người dùng test theo checklist trong tài liệu QA; kiểm tra bố cục desktop/mobile, nhiều trang/sheet, file lỗi, quyền xem, file ZIP sau giải nén. Không yêu cầu thêm tính năng mới.

## Local QA — thống nhất đầu mối hồ sơ Diễn đàn

- Goal: bỏ điều hướng trùng lặp, dùng Đăng ký làm đầu vào; tổng hợp đủ hồ sơ đã nộp.
- Missions: bỏ tab/liên kết quản trị riêng của luồng cũ; tổng hợp hai nguồn chỉ đọc, giữ nguyên hồ sơ và tệp gốc, không gom theo tài khoản hoặc tính bản nháp.
- Các file liên quan: `EventWorkspaceNav.tsx`, `EventManagementPage.tsx`, `EventSubmissionsPage.tsx`, `ForumInfoPage.tsx`, `lib/forum.ts`, `services/forum-intake.service.ts`, `tests/forum-intake.test.mjs`.
- Trạng thái: chỉ local QA, chưa commit/push và không migration. Kiểm thử tổng hợp hai nguồn, tệp cũ, bảo toàn dữ liệu và RLS đã đạt.
- Lỗi/giới hạn: đường dẫn lịch sử vẫn giữ để truy cập/xử lý hồ sơ cũ; không còn liên kết riêng trên menu quản trị sự kiện.
- Cần làm tiếp: test danh sách đủ 3 hồ sơ mẫu sau khi khởi động lại QA, mở tệp cũ, xuất ZIP/CSV và kiểm tra điều hướng Đăng ký. Chỉ kiểm tra các phần đã có.

## Local QA — bản sao dữ liệu thật 10/12/2026

- Goal: kiểm thử giao diện quản trị bằng dữ liệu hiện có, giữ nguyên nguồn thật.
- Missions: xuất chỉ đọc dữ liệu nghiệp vụ và tệp sang thư mục dự phòng ngoài Git; nạp bản sao vào PGlite/Storage local qua `--snapshot`; giữ riêng tài khoản QA và thông tin đăng nhập thật.
- Các file liên quan: `scripts/load-private-qa-snapshot.mjs`, `scripts/dev-qa.mjs`, `docs/ADMIN_SUBMISSION_REVIEW_QA.md`; bản sao và công cụ xuất/đối chiếu ở `.local-backups` ngoài repository.
- Trạng thái: QA local dùng bản sao, 6 hồ sơ đã nộp trong danh sách tổng hợp; 3 bản nháp cũ giữ riêng. Đã kiểm tra số dòng, 40 checksum tệp, câu trả lời gốc và RLS bằng service thực tế. Không ghi database thật, không commit/push.
- Lỗi/giới hạn: bản sao tại một thời điểm, không đồng bộ trực tiếp. Auth và gửi email vẫn mô phỏng; mật khẩu/phiên đăng nhập/quyền quản trị thật không được sao chép. Thay đổi thử chỉ tồn tại trong bộ nhớ của phiên QA.
- Cần làm tiếp: test mở hồ sơ/tệp, kiểm tra ZIP/CSV đủ 6 hồ sơ và thao tác xét duyệt trên bản sao; khởi động lại để phục hồi dữ liệu QA ban đầu. Không bổ sung tính năng mới.

## Kiểm thử bản chuẩn bị phát hành 00:00 ngày 11/12/2026 (giờ Việt Nam)

- Goal: phát hành các sửa đổi giao diện và tổng hợp hồ sơ lên `main` theo xác nhận của người dùng; không đưa bản sao dữ liệu thật lên Git.
- Missions: bỏ liên kết hồ sơ cũ còn sót trên chi tiết sự kiện; giữ một đầu vào Đăng ký; phân trang đầy đủ nguồn hồ sơ mới và cũ, báo lỗi khi một nguồn tải thất bại; kiểm tra bản triển khai.
- Các file liên quan: các thành phần/trang/service đã liệt kê ở trên; thêm `EventsPage.tsx`, `services/event-content.service.ts`, `frontend/tests/forum.test.mjs`.
- Trạng thái kiểm thử: `npm test` đạt 82/82 (34 kiểm thử cấp repository, 14 frontend, 34 backend); `npm run build:pages` đạt, bao gồm TypeScript. Kiểm thử giới hạn dùng 1.209 hồ sơ qua nhiều trang và lỗi nguồn sau khi hết lượt retry. Đối chiếu bản sao thật: 6 hồ sơ đã nộp, 40 checksum tệp, câu trả lời gốc không đổi và RLS chặn tài khoản khác.
- Phát hành: người dùng đã chọn `main`, mốc 00:00 ngày 11/12/2026 +07:00. Chuẩn bị một commit cố định; tác vụ Windows chỉ đẩy commit đó, không force push, dừng nếu `origin/main` đã thay đổi. Thông tin lịch và kết quả được lưu riêng trong `.local-backups` ngoài repository. Máy cần hoạt động và có mạng; lịch không đồng nghĩa đã triển khai thành công.
- Lỗi/giới hạn: chưa có bằng chứng kiểm tra trực quan bằng Chrome cho bản này; UI được kiểm thử qua React/JSDOM. Định dạng chưa hỗ trợ và giới hạn 25 MB giữ như tài liệu QA. Không gửi email thật khi kiểm thử; SMTP chấp nhận thư không chứng minh Gmail đã đưa vào Inbox. Không cam kết bao phủ mọi tổ hợp đầu vào.
- Cần làm tiếp: lúc phát hành kiểm tra kết quả push và GitHub Actions/Pages; sau triển khai kiểm tra chỉ đọc trang sự kiện, danh sách hồ sơ và mở tệp trong tài khoản Admin được phép. Không tạo tính năng mới hoặc dữ liệu thử trên production.

## Local QA 11/12/2026 — Admin bổ sung giấy tờ, lĩnh vực, Excel

- Goal: Admin hỗ trợ chỉnh thông tin và giấy tờ; phân nhóm theo lĩnh vực; xuất bảng ba cột theo mẫu người dùng.
- Missions: RPC chỉ Admin, khóa phiên bản chống ghi đè, audit trước/sau và upload đúng chủ hồ sơ; hỗ trợ nguồn sự kiện và Diễn đàn cũ, giữ mã/ngày nộp/trạng thái/cam kết/tệp cũ. Lọc lĩnh vực, tìm kiếm và XLSX có trang danh sách, từng lĩnh vực, ba cột; xuất theo bộ lọc.
- Các file liên quan: `AdminIntakeEditor.tsx`, `EventSubmissionsPage.tsx`, `services/intake-admin.service.ts`, `services/forum-intake.service.ts`, `lib/intake-export.ts`, `lib/styled-xlsx.ts`, migration `202612110013_admin_intake_edits.sql`; type hồ sơ, helper SQL QA, `tests/admin-intake-edit.test.mjs`, kiểm thử UI và tài liệu QA.
- Trạng thái: chỉ local QA với bản sao thật lưu riêng. `npm test` đạt 83/83, `npm run build:pages` đạt, đối chiếu bản sao 6 hồ sơ và 40 tệp đạt. Không thêm dependency xuất Excel; thư viện thử có cảnh báo đã được gỡ. Không commit/push, không migrate hoặc sửa dữ liệu production cho phần bổ sung này.
- Lỗi/giới hạn: giao diện mới cần migration 013 trước khi triển khai production. Cam kết không được Admin xác nhận thay. Giấy tờ tối đa 10 MB, theo định dạng trường. Chưa xác nhận bố cục bằng Excel/LibreOffice desktop; XLSX đã đọc lại bằng SheetJS để kiểm tra sheet/dòng, gộp ô, Unicode, nội dung dài, xuống dòng và chuỗi công thức dạng văn bản.
- Cần làm tiếp: người dùng test bổ sung PDF/ảnh, hai tab ghi đè, lọc/search đúng số hồ sơ và xem ba cột trong Excel. Chỉ kiểm tra các phần vừa có; chưa phát hành trước khi test local.

### Điều chỉnh theo ảnh mẫu Excel và tối giản tải hồ sơ

- Mẫu Excel mở trang ba cột theo lĩnh vực trước, danh sách chung sau. Bổ sung đủ nhãn thông tin cá nhân theo ảnh, giữ trường sinh viên đã thu, để trống thông tin chưa có; không xuất mã thuộc tính thô/UUID vào cột cá nhân. Nền trắng, chữ tiêu đề đen và dải hồ sơ vàng.
- Giao diện có một nút Tải hồ sơ, mở ba lựa chọn theo mục đích: Bảng tổng hợp, Hồ sơ đầy đủ, Tài liệu gửi Hội đồng. Bỏ nút CSV riêng và các tên ZIP kỹ thuật trên thanh thao tác; giữ bộ lọc và chức năng tải cũ tương ứng.
- Kiểm tra: bài tích hợp sửa hồ sơ/XLSX đạt, kiểm thử UI chọn tải/đóng lựa chọn/lọc và gói Hội đồng đạt (5 đạt, 15 kịch bản ngoài nhóm được bỏ qua có chủ đích), build Pages đạt. Dữ liệu nguồn không đổi, chưa push hoặc migrate production.
- Cần test tiếp: mở Excel desktop kiểm tra các nhãn, trang đầu và ngắt dòng; dùng nút Tải hồ sơ khi có bộ lọc. Không thêm chức năng mới.

## Phát hành Admin ngày 11/12/2026 theo yêu cầu đẩy main

- Goal: đưa chỉnh sửa/bổ sung hồ sơ Admin, lọc lĩnh vực, mẫu Excel và bố cục đã test lên website thật.
- Missions: kiểm thử toàn bộ, sao lưu schema/dữ liệu nghiệp vụ và Storage metadata, áp dụng migration cộng thêm, push đúng các file tính năng và kiểm tra GitHub Actions/Pages.
- Các file liên quan: migration 013, AdminIntakeEditor, ApplicationAdminPage, EventSubmissionsPage, intake-admin service, intake-export/styled-xlsx/intake-download-name, stylesheet và các kiểm thử/tài liệu QA.
- Kiểm thử: 84/84 đạt (35 repository, 15 frontend, 34 backend), build Pages đạt. Đã sửa thông báo duyệt CLB bị mất khi danh sách tải lại; phản hồi được giữ ở trang cha. Tên file kiểm tra đúng giờ Việt Nam qua 00:00, ba loại có tên riêng và dấu giờ hợp lệ trên Windows.
- Migration: đã áp dụng 013 trên production sau backup riêng. Giao dịch xác nhận tất cả hàng public/Storage hiện có không đổi; có RPC và hai policy upload chỉ Admin, RLS cho lịch sử. Sau áp dụng vẫn 24 event_submissions, 9 forum_applications, 218 storage objects; lịch sử sửa Admin ban đầu trống. Không chỉnh hồ sơ, không xóa/di chuyển tệp hoặc đổi hạn đăng ký trong quá trình phát hành.
- Trạng thái code: chuẩn bị commit/push main sau khi migration thành công. Không stage `.env`, bản sao dữ liệu, thư mục supabase không thuộc thay đổi này hoặc tài liệu người dùng chưa theo dõi.
- Cần làm tiếp: theo dõi build/deploy của commit phát hành; kiểm tra chỉ đọc asset giao diện mới sau triển khai. Kiểm tra trực quan Excel desktop và cột Hồ sơ trên thiết bị thật. Không tạo dữ liệu thử hoặc gửi email thật trên production.

## Local QA — chỉnh Excel theo phản hồi ảnh sau phát hành

- Goal: chỉ hiển thị thông tin đã đăng ký, bỏ các mục trống và khắc phục cột bị chia thành nhiều mảnh.
- Missions: bỏ nhãn không có câu trả lời, bỏ phần tự thêm về tính mới và thành tích; giữ nguyên đoạn văn gốc, tự xuống dòng bằng định dạng ô, gộp dọc ô dài và căn cùng hàng cho ba cột. Tách tiếp chỉ khi vượt giới hạn ký tự của ô Excel.
- Các file liên quan: `frontend/src/lib/intake-export.ts`, `frontend/src/lib/styled-xlsx.ts`, `tests/admin-intake-edit.test.mjs`, tài liệu QA.
- Trạng thái: chỉ local; kiểm thử xuất XLSX đạt, build Pages đạt. Đối chiếu bản sao 6 hồ sơ thật: đoạn giới thiệu/câu hỏi nằm nguyên trong ô, không thêm mục ngoài hồ sơ, dữ liệu nguồn và bản sao không đổi. Chưa commit/push; không migration hay ghi production.
- Cần test tiếp: tải lại Excel từ QA, mở trong Excel/LibreOffice để kiểm tra ô gộp và xuống dòng ở ba cột. Chỉ kiểm tra phần đã chỉnh.

## Chuẩn bị phát hành phần chỉnh Excel theo ảnh

- Goal: đẩy sửa mục trống và bố cục Excel lên main theo yêu cầu người dùng.
- Trạng thái kiểm tra: 84/84 kiểm thử chung đạt; build Pages đạt. Ca DOCX dùng thời gian chờ riêng 10 giây khi máy chạy nhiều kiểm thử, vẫn kiểm tra nội dung và chức năng phóng to. Đối chiếu 6 hồ sơ trong bản sao riêng đã đạt.
- Phạm vi commit: bộ xuất Excel, hỗ trợ ô gộp dọc, kiểm thử hồi quy và tài liệu. Không migration, không ghi dữ liệu production, không đổi tệp gốc. Loại trừ các file riêng chưa theo dõi và thay đổi App.tsx ngoài phạm vi.
- Cần làm tiếp: theo dõi Actions của commit phát hành, kiểm tra asset công khai và tải lại Excel từ website sau deploy. Không tạo thêm dữ liệu thử.
