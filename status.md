# Trạng thái chỉnh sửa website SVNCKH

Cập nhật ngày **06/12/2026**, theo giờ Việt Nam. Phạm vi: bản sửa và đợt kiểm thử local trong thư mục `main`.

Nhánh làm việc: **`feat/svnckh-forum-2026`**. Bản chức năng và status ban đầu đã được push với commit **`c78f340`**. Đợt QA sau đó đã chạy **68/68 test đạt** và sửa lỗi tải trùng minh chứng CLB; bộ test, bản sửa lỗi và báo cáo được đưa vào commit QA tiếp theo trên chính nhánh phụ này. Không tác động `main`, không deploy và không thay đổi dữ liệu Supabase thật.

Báo cáo cập nhật: [docs/LOCAL_QA_REPORT.md](docs/LOCAL_QA_REPORT.md). Các kết quả DOM/SQL cục bộ không được coi là đã nghiệm thu trình duyệt, Auth/Storage hoặc email thật.

## Goal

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
