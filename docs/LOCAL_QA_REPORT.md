# Kết quả kiểm thử SVNCKH trên local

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
