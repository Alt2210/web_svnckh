# SVNCKH-NET

## Bản bổ sung đang chuẩn bị (06/12/2026)

Mã nguồn cục bộ đã có Tin tức – Sự kiện, thông tin/hồ sơ Diễn đàn 2026, mở rộng hồ sơ CLB, danh sách thành viên và hàng đợi email. Các bảng mới tách riêng, migration 001–004 giữ nguyên; chưa áp dụng lên Supabase thật và chưa publish. Không triển khai frontend mới trước khi backup/restore thử và áp dụng migration 005 → 006 → 007. Xem [thay đổi, sao lưu và vận hành](docs/EXPANSION_SAFETY.md).

Nhận mới Diễn đàn đến hết ngày 10/12/2026 (giờ Việt Nam); bổ sung một lần trong 24 giờ kể từ yêu cầu. Route công khai `/#/su-kien`, hồ sơ `/#/dien-dan/2026/ho-so`, thành viên `/#/thanh-vien`. Admin có các tab CLB, Diễn đàn, Tin tức, Sự kiện thường và Công bố thành viên.

## Nền tảng trước đợt bổ sung

Các phần mô tả bản rút gọn dưới đây ghi nhận baseline trước đợt bổ sung. Những route đã được khôi phục và chức năng mới được mô tả trong tài liệu mở rộng phía trên.

Bản rút gọn tập trung hồ sơ CLB ở một trang riêng `/#/clb` và một trang admin duyệt/quản lý hồ sơ. Các màn hoạt động được giữ code nhưng ngắt kết nối. Migration 003 đã được người dùng áp dụng và kiểm tra qua API; không chạy lại. Xem [luồng hồ sơ rút gọn](docs/SIMPLE_APPLICATIONS.md).

React + TypeScript nằm trong `frontend/`; backend Supabase (Auth, PostgreSQL RPC/RLS, Storage) nằm trong `backend/`. Dự án dùng npm workspaces với một lockfile tại `main`.

Cấu trúc frontend/backend đã được tích hợp để triển khai từ `main`. Không cần chạy lại migration hoặc thay đổi project Supabase. Bản demo: https://svnckh.tainangviet.vn/.

## Cấu trúc

```text
main/
├── frontend/
│   ├── src/
│   │   ├── pages/                   # Các màn hình React
│   │   ├── components/              # Thành phần giao diện
│   │   ├── contexts/                # Trạng thái phiên cho React
│   │   ├── hooks/                   # Trạng thái tải dữ liệu
│   │   ├── services/                # API dữ liệu theo chức năng
│   │   ├── integrations/supabase/   # Khởi tạo SDK trình duyệt
│   │   ├── features/landing/        # Carousel, biểu tượng, scroll motion
│   │   ├── lib/                     # Router, CSV, thời gian, lỗi
│   │   ├── types/
│   │   ├── styles/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── public/                      # Ảnh, font, logo, tài liệu
│   ├── tests/                       # URL xác thực và CSV
│   └── package.json
├── backend/
│   ├── supabase/
│   │   ├── migrations/              # Schema, RPC, RLS, Storage policies
│   │   └── bootstrap-admin.sql
│   ├── tests/                       # Phân quyền và luồng nghiệp vụ SQL
│   └── package.json
├── tests/                           # Kiểm tra ranh giới kiến trúc
├── docs/
├── .github/workflows/
├── .env.example
├── package.json
└── package-lock.json
```

## Chạy cục bộ

Dùng Node.js 24 như CI. Các lệnh cũ vẫn chạy từ thư mục `main`:

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run build:pages
npm.cmd run preview
```

Vite mặc định tại `http://127.0.0.1:5173/`. `build` xuất `frontend/dist/`; `build:pages` xuất `frontend/dist-pages/`, dùng base `/` cho custom domain và các hash route hiện tại. Các lệnh trên không publish. Workflow Pages chỉ tự triển khai khi push lên `main`; nhánh refactor đã cập nhật đường dẫn artifact cho cấu trúc mới.

## Phân chia trách nhiệm

Trang React gọi hàm trong `frontend/src/services/`, nhận dữ liệu hoặc lỗi rồi cập nhật UI. Service sử dụng SDK tại `integrations/supabase/client.ts`. Trang/component/context không tự viết query, gọi RPC hay truy cập Storage. Service vẫn là mã frontend chạy bằng quyền phiên hiện tại; không giữ secret key và không thay thế kiểm tra backend.

Quy tắc xác minh email, MFA, trạng thái tài khoản, quyền CLB, xét duyệt, sức chứa và danh sách chờ nằm trong `backend/supabase/migrations/`. Backend thật hiện tại là Supabase, không cần thêm máy chủ Express. **Không chạy lại migration vì đổi thư mục.**

Các nhóm chức năng hiện tại gồm tài khoản/MFA, hồ sơ cá nhân, CLB/minh chứng, tiếp nhận/xét duyệt, quản trị/audit và hoạt động/đăng ký/điểm danh/phản hồi/CSV. Refactor giữ chức năng và giao diện hiện tại.

## Cấu hình và kiểm chứng

`.env.local` hiện tại ở `main` tiếp tục được dùng để giữ cấu hình máy. Vite chỉ lấy biến `VITE_` cho trình duyệt; các biến này chỉ chứa URL và publishable/anon key. Không đưa secret/service-role key vào `VITE_` hoặc commit `.env.local`, `.admin-credentials.local`.

`npm test` chạy kiểm tra kiến trúc, test frontend và 18 test backend trong PostgreSQL bộ nhớ (PGlite). Các test không sửa Supabase thật. Build và test không thay thế UAT trên trình duyệt, SMTP, Storage HTTP hoặc thiết bị thật.

Xem [kiến trúc](docs/ARCHITECTURE.md), [frontend](frontend/README.md), [backend](backend/README.md) và [thiết lập Supabase](docs/SUPABASE_SETUP.md).

## Tạm bỏ MFA cho admin

Migration `backend/supabase/migrations/202611160004_admin_password_only.sql` cho phép vai trò admin dùng phiên mật khẩu (`aal1`). Admin không còn màn nhập mã TOTP trong giao diện hiện hành. Vẫn kiểm tra vai trò thực tế, email đã xác minh, tài khoản active và cấm tự duyệt hồ sơ. Reviewer/approver riêng vẫn cần MFA. Không xóa factor đã liên kết; muốn bật lại yêu cầu MFA cho admin, tạo migration khôi phục điều kiện aal2 và bổ sung lại giao diện xác thực. Không chạy lại migration 004 đã áp dụng.
