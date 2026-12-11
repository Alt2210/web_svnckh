import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import {createElement} from 'react';
import {createLocalSupabase,LOCAL_API,TEST_PASSWORD} from './helpers/local-supabase.mjs';

test('local UI → application services → isolated SQL/RLS workflows',{timeout:300000},async t=>{
 const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://127.0.0.1:5187/#/',pretendToBeVisual:true});
 for(const key of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','HTMLTextAreaElement','HTMLFormElement','HTMLAnchorElement','Element','Node','Event','MouseEvent','SubmitEvent','HashChangeEvent','MutationObserver','File','Blob','FileReader','FormData','localStorage','sessionStorage','history','location','getComputedStyle'])Object.defineProperty(globalThis,key,{configurable:true,writable:true,value:typeof dom.window[key]==='function'&&key==='getComputedStyle'?dom.window[key].bind(dom.window):dom.window[key]});
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;globalThis.BroadcastChannel=undefined;
 // user-event exposes selected files on the DOM property; jsdom's native FormData
 // reads an internal FileList instead. Mirror browser serialization in this test harness.
 const NativeFormData=window.FormData;
 class DOMFormData extends NativeFormData{constructor(form,submitter){super(form,submitter);if(form)for(const input of form.querySelectorAll('input[type=file][name]')){this.delete(input.name);for(const file of input.files||[])this.append(input.name,file);}}}
 globalThis.FormData=DOMFormData;window.FormData=DOMFormData;
 window.scrollTo=()=>{};window.print=()=>{};window.matchMedia=query=>({matches:query.includes('prefers-reduced-motion'),media:query,addEventListener(){},removeEventListener(){}});
 globalThis.ResizeObserver=class{observe(){}disconnect(){}};
 const opened=[],downloads=[],blobs=new Map();let printed=0;
 window.open=url=>{opened.push(url);return null;};window.print=()=>{printed++;};
 URL.createObjectURL=blob=>{const url='blob:local-qa/'+crypto.randomUUID();blobs.set(url,blob);return url;};URL.revokeObjectURL=()=>{};
 const nativeClick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download){downloads.push({name:this.download,url:this.href});return;}nativeClick.call(this);};
 const qa=await createLocalSupabase();const originalFetch=globalThis.fetch;globalThis.fetch=qa.fetch;window.fetch=qa.fetch;
 const server=await createServer({configFile:false,root:fileURLToPath(new URL('../frontend',import.meta.url)),cacheDir:fileURLToPath(new URL('../node_modules/.vite-ui-tests',import.meta.url)),optimizeDeps:{noDiscovery:true,include:[]},esbuild:{jsx:'automatic'},server:{middlewareMode:true,hmr:false},appType:'custom',define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(LOCAL_API),'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':JSON.stringify('local-public-test-key'),'import.meta.env.VITE_SUPABASE_ANON_KEY':'""','import.meta.env.BASE_URL':'"/"'}});
 const {render,screen,waitFor,act,cleanup,within,configure,fireEvent}=await import('@testing-library/react');
 configure({getElementError:(message,container)=>new Error(message.slice(0,800)+'\nCurrent route: '+location.hash+'\nUI start: '+container.textContent.slice(0,900)+'\nUI end: '+container.textContent.slice(-2000))});
 const user=(await import('@testing-library/user-event')).default.setup({document:window.document});
 const {default:App}=await server.ssrLoadModule('/src/App.tsx');
 const {Router}=await server.ssrLoadModule('/src/lib/navigation.tsx');
 const {AuthProvider}=await server.ssrLoadModule('/src/contexts/AuthContext.tsx');
 const {database}=await server.ssrLoadModule('/src/integrations/supabase/client.ts');
 const services={
  forum:await server.ssrLoadModule('/src/services/forum.service.ts'),
  clubs:await server.ssrLoadModule('/src/services/clubs.service.ts'),
  admin:await server.ssrLoadModule('/src/services/admin.service.ts'),
  events:await server.ssrLoadModule('/src/services/events.service.ts'),
  directory:await server.ssrLoadModule('/src/services/directory.service.ts'),
 };
 render(createElement(Router,null,createElement(AuthProvider,null,createElement(App))));
 await screen.findByRole('link',{name:'Đăng nhập'},{timeout:15000});
 async function route(path){await act(async()=>{history.replaceState(null,'','#'+path);window.dispatchEvent(new HashChangeEvent('hashchange'));});}
 async function heading(name){return screen.findByRole('heading',{level:1,name},{timeout:6000});}
 async function fill(label,value){const input=screen.getByLabelText(label);if(['date','datetime-local','time'].includes(input.type)){fireEvent.change(input,{target:{value}});return;}await user.clear(input);if(value)await user.type(input,value);}
 async function login(email,next='',password=TEST_PASSWORD){await route('/dang-nhap'+(next?'?next='+next:''));await heading('Chào mừng trở lại.');await fill('Email cá nhân',email);await fill(/^Mật khẩu/,password);await user.click(screen.getByRole('button',{name:/^Đăng nhập/}));await waitFor(()=>assert.ok(!screen.queryByRole('heading',{name:'Chào mừng trở lại.'})),{timeout:6000});}
 async function logout(){await route('/');if((await database().auth.getSession()).data.session){const summary=await screen.findByLabelText(/^Tài khoản QA/);await user.click(summary);await user.click(screen.getByRole('button',{name:'Đăng xuất'}));}await screen.findByRole('link',{name:'Đăng nhập'});}
 const scenario=(name,fn)=>t.test(name,{skip:Boolean(process.env.LOCAL_QA_GROUP&&!new RegExp(process.env.LOCAL_QA_GROUP).test(name))},fn);
 const pdf=()=>new File(['%PDF-1.4\nLocal QA fixture\n%%EOF'],'evidence.pdf',{type:'application/pdf'});
 const png=()=>new File([new Uint8Array([137,80,78,71,13,10,26,10])],'portrait.png',{type:'image/png'});
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'});
 let articleId,forumId,clubId,eventId;
 try{
  await scenario('guest: landing, forum, documents, legacy article and protected routes',async()=>{
   await screen.findByRole('link',{name:/Xem tất cả sự kiện/});
   assert.ok(screen.getAllByRole('link',{name:'Sự kiện'}).length>=1);
   await route('/su-kien/dien-dan-svnckh-2026');await heading('Diễn đàn “Sinh viên nghiên cứu khoa học” năm 2026');
   assert.ok(screen.getByText(/hết ngày 10\/12\/2026/));
   await route('/tai-lieu/the-le');await heading('Thể lệ tham dự Diễn đàn “Sinh viên nghiên cứu khoa học” năm 2026');assert.equal(screen.getByRole('link',{name:'Tải bản PDF gốc'}).getAttribute('href'),'/documents/the-le.pdf');
   await user.click(screen.getByRole('button',{name:'In / Lưu PDF'}));assert.equal(printed,1);
   await route('/tai-lieu/xac-nhan-giang-vien');await heading('Xác nhận của giảng viên hướng dẫn');assert.ok(screen.getByText(/Mẫu tham khảo/));
   await route('/tin-tuc/knowledge-to-value');await heading('Từ tri thức đến giá trị');assert.ok(screen.getByRole('link',{name:/nguồn tham khảo/}));
   await route('/hoat-dong');await heading('Sự kiện');
   await route('/duong-dan-khong-ton-tai');await heading('Không tìm thấy trang');
   await route('/dien-dan/2026/ho-so');await heading('Chào mừng trở lại.');assert.match(location.hash,/next=forum/);
  });
  await scenario('auth confirmation: expired-link recovery resends from login without confirming or signing in',async()=>{
   await route('/dang-nhap?next=forum');await heading('Chào mừng trở lại.');
   await user.click(screen.getByRole('button',{name:'Gửi lại email xác minh'}));await screen.findByText(/Nhập địa chỉ email hợp lệ/);
   const address='needs-confirmation@local.invalid';
   const signup=await database().auth.signUp({email:address,password:TEST_PASSWORD});assert.equal(signup.error,null);
   await fill('Email cá nhân',address);await fill(/^Mật khẩu/,TEST_PASSWORD);await user.click(screen.getByRole('button',{name:/^Đăng nhập/}));
   await screen.findByText('Bạn cần xác minh email trước khi đăng nhập.');
   const before=qa.authMail.length;await user.click(screen.getByRole('button',{name:'Gửi lại email xác minh'}));
   await screen.findByText(/Nếu địa chỉ này còn cần xác minh/);
   assert.equal(qa.authMail.length,before+1);assert.deepEqual(qa.authMail.at(-1),{type:'resend',email:address});
   assert.ok(screen.getByRole('button',{name:/Gửi lại email xác minh sau/}).disabled);
   assert.equal((await database().auth.getSession()).data.session,null);assert.equal(qa.users.get(address).verified,false);
   assert.ok(screen.getByLabelText(/^Mật khẩu/).value,'resend does not erase the login form');
   assert.match(location.hash,/next=forum/);
  });
  await scenario('auth: invalid password, valid login, return destination and admin protection',async()=>{
   await fill('Email cá nhân','owner@local.invalid');await fill(/^Mật khẩu/,'wrong-password');await user.click(screen.getByRole('button',{name:/^Đăng nhập/}));
   await screen.findByText('Email hoặc mật khẩu không đúng.');
   await fill(/^Mật khẩu/,TEST_PASSWORD);await user.click(screen.getByRole('button',{name:/^Đăng nhập/}));await waitFor(()=>assert.equal(location.hash,'#/su-kien/dang-ky/8fb3dd9a-923e-4ec9-852e-a4255843614c'));
   await route('/admin/tin-tuc/luu-tru');await heading('Không có quyền truy cập');
   await logout();await login('admin@local.invalid');await heading('Quản lý & duyệt hồ sơ');
  });
  await scenario('news: preview, draft privacy, publish with image/PDF, slug and unpublish',async()=>{
   await route('/admin/tin-tuc/luu-tru');await heading('Quản lý Tin tức – Sự kiện');await user.click(screen.getByRole('button',{name:'Soạn bài mới'}));
   await fill('Tiêu đề','Bài kiểm thử local SVNCKH');await fill(/Đường dẫn tùy chọn/,'bai-kiem-thu-local');await fill('Mô tả ngắn','Mô tả chỉ dành cho kiểm thử cục bộ.');
   await fill(/^Nội dung/,'## Đề mục thử nghiệm\n\n- Nội dung thứ nhất\n- Nội dung thứ hai\n\n<script>window.bad=true</script>');
   await user.click(screen.getByRole('button',{name:'Xem trước nội dung'}));assert.ok(screen.getByRole('heading',{name:'Đề mục thử nghiệm'}));assert.equal(document.querySelector('script'),null);
   await user.upload(screen.getByLabelText('Ảnh bìa'),png());await user.upload(screen.getByLabelText('Văn bản PDF đính kèm'),pdf());
   assert.equal(screen.getByLabelText('Ảnh bìa').files.length,1);
   assert.ok(new FormData(screen.getByLabelText('Ảnh bìa').form).get('cover')?.size,'DOM FormData must include the selected file');
   await user.click(screen.getByRole('button',{name:'Lưu nháp / Gỡ công khai'}));await screen.findByText(/Đã lưu bản nháp/);
   articleId=(await qa.sql("select id from public.network_articles where slug='bai-kiem-thu-local'")).rows[0].id;
   await logout();await route('/tin-tuc/bai-kiem-thu-local');await waitFor(()=>assert.ok(screen.queryByRole('alert')));
   await login('admin@local.invalid');await route('/admin/tin-tuc/luu-tru');await user.click(await screen.findByRole('button',{name:/Bài kiểm thử local SVNCKH/}));
   await user.click(await screen.findByRole('button',{name:'Lưu và công bố'}));await screen.findByText('Đã công bố bài viết.');
   await logout();await route('/tin-tuc/bai-kiem-thu-local');await heading('Bài kiểm thử local SVNCKH');assert.equal(document.querySelector('script'),null);
   await user.click(screen.getByRole('button',{name:'evidence.pdf ↗'}));await waitFor(()=>assert.ok(opened.some(url=>url.includes('/object/sign/article-files/'))));
   await login('admin@local.invalid');await route('/admin/tin-tuc/luu-tru');await user.click(await screen.findByRole('button',{name:/Bài kiểm thử local SVNCKH/}));
   await user.click(await screen.findByRole('button',{name:'Lưu nháp / Gỡ công khai'}));await screen.findByText(/Đã lưu bản nháp/);await logout();await route('/tin-tuc/bai-kiem-thu-local');await waitFor(()=>assert.ok(screen.queryByRole('alert')));
  });
  await scenario('forum applicant: member limits, validation, files, draft, submit and immutable version',async()=>{
   await login('owner@local.invalid');await route('/dien-dan/2026/ho-so');await heading('Hồ sơ Diễn đàn “Sinh viên nghiên cứu khoa học” năm 2026');await user.click(await screen.findByRole('button',{name:'Tạo hồ sơ Diễn đàn'}));
   await screen.findByLabelText('Tên đề tài');await user.click(screen.getByRole('button',{name:'+ Thêm sinh viên'}));await user.click(screen.getByRole('button',{name:'+ Thêm sinh viên'}));
   assert.equal(screen.getAllByLabelText('Họ và tên').length,3);assert.equal(screen.queryByRole('button',{name:'+ Thêm sinh viên'}),null);
   await user.click(screen.getAllByRole('button',{name:'Xóa sinh viên này'}).at(-1));await user.click(screen.getAllByRole('button',{name:'Xóa sinh viên này'}).at(-1));
   await fill('Tên đề tài','Đề tài QA Diễn đàn local');await user.selectOptions(screen.getByLabelText('Lĩnh vực'),'Khoa học dữ liệu');
   await fill('Câu hỏi 1 gửi Hội đồng','Làm thế nào đánh giá mô hình?');await fill('Câu hỏi 2 gửi Hội đồng','Cần cải thiện bộ dữ liệu thế nào?');
   await fill('Họ và tên','Sinh viên QA');await fill('Trường / học viện / cao đẳng','Trường Sinh viên QA');await fill('Ngành học','Khoa học máy tính');await fill('Năm học','3');await fill('Email','student@local.invalid');await fill('Mã sinh viên','QA2026');
   await user.click(screen.getByRole('button',{name:'Gửi hồ sơ xét chọn'}));await screen.findByRole('alert');
   for(const label of ['Ảnh chân dung','Ảnh thẻ sinh viên còn hiệu lực'])await user.upload(screen.getByLabelText(label,{exact:false}),png());
   await user.upload(screen.getByLabelText('Tóm tắt mở rộng ẩn danh (PDF)',{exact:false}),pdf());await user.upload(screen.getByLabelText('Xác nhận giảng viên có chữ ký (PDF)',{exact:false}),pdf());
   for(const checkbox of screen.getAllByRole('checkbox'))await user.click(checkbox);
   await user.click(screen.getByRole('button',{name:'Lưu nháp'}));await screen.findByText('Đã lưu nháp.');
   forumId=(await qa.sql("select id from public.forum_applications where payload->>'title'='Đề tài QA Diễn đàn local'")).rows[0].id;
   assert.equal((await qa.sql('select count(*)::int as n from public.forum_documents where application_id=$1',[forumId])).rows[0].n,4);
   await user.click(screen.getByRole('button',{name:'Gửi hồ sơ xét chọn'}));await screen.findByText(/Đã tiếp nhận hồ sơ. Việc nộp/);
   assert.equal(screen.getByLabelText('Tên đề tài').matches(':disabled'),true);assert.equal((await qa.sql('select version from public.forum_applications where id=$1',[forumId])).rows[0].version,1);
  });
  await scenario('forum reviewer: one revision, anonymous download, independent scores and selection',async()=>{
   await logout();await login('admin@local.invalid');await route('/admin/dien-dan');await heading('Hồ sơ Diễn đàn 2026');await user.click(await screen.findByRole('button',{name:'Xem hồ sơ →'}));
   await screen.findByLabelText('Kết quả');await user.selectOptions(screen.getByLabelText('Kết quả'),'need_revision');await fill('Nhận xét gửi người nộp / căn cứ quyết định','Bổ sung kết quả bước đầu trong tóm tắt.');await user.click(screen.getByRole('button',{name:'Lưu kết quả'}));await screen.findByText(/Đã lưu kết quả/);
   await logout();await login('owner@local.invalid');await route('/dien-dan/2026/ho-so');await user.click(await screen.findByRole('button',{name:/Đề tài QA Diễn đàn local/}));await screen.findByLabelText('Tên đề tài');
   await fill('Tên đề tài','Đề tài QA Diễn đàn đã bổ sung');await user.upload(screen.getByLabelText('Tóm tắt mở rộng ẩn danh (PDF)',{exact:false}),new File(['%PDF-1.4\nRevision 2\n%%EOF'],'revision.pdf',{type:'application/pdf'}));
   await user.click(screen.getByRole('button',{name:'Gửi bổ sung'}));await screen.findByText(/Đã tiếp nhận hồ sơ. Việc nộp/);
   const versions=(await qa.sql('select snapshot from public.forum_versions where application_id=$1 order by version',[forumId])).rows;assert.equal(versions.length,2);assert.notEqual(versions[0].snapshot.payload.title,versions[1].snapshot.payload.title);
   await logout();await login('admin@local.invalid');await route('/admin/dien-dan');await user.click(await screen.findByRole('button',{name:'Xem hồ sơ →'}));await screen.findByLabelText('Kết quả');
   await fill('Nhận xét gửi người nộp / căn cứ quyết định','Đã rà soát đầy đủ thành phần và ẩn danh.');await user.click(screen.getByLabelText(/Đã kiểm tra hồ sơ đầy đủ/));await user.click(screen.getByRole('button',{name:'Lưu kết quả'}));await screen.findByText(/Đã lưu kết quả/);
   await user.click(screen.getByRole('button',{name:/Tải bài phản biện/}));await waitFor(()=>assert.ok(downloads.some(d=>/^DD26-.*-v2\.pdf$/.test(d.name))));
   async function enterScore(name,school,value){await fill('Chuyên gia phản biện',name);await fill('Trường/đơn vị chuyên gia',school);for(const label of ['Tính mới (25%)','Phương pháp (25%)','Kết quả bước đầu (20%)','Khả thi (15%)','Rõ ràng và câu hỏi (15%)'])await fill(label,String(value));await fill('Nhận xét độc lập','Nhận xét chuyên môn không ghi danh tính.');const confirmed=screen.getByLabelText(/BTC đã kiểm tra: khác trường/);if(!confirmed.checked)await user.click(confirmed);await user.click(screen.getByRole('button',{name:'Ghi nhận phiếu'}));await screen.findByText(name+' · '+value.toFixed(2)+'/5');}
   await enterScore('Chuyên gia QA A','Trường Chuyên gia A',5);await enterScore('Chuyên gia QA B','Trường Chuyên gia B',1);await screen.findByText(/Hai điểm tổng lệch quá 1,0/);
   await enterScore('Chuyên gia QA C','Trường Chuyên gia C',3);
   await fill('Điểm 1–5','4');await fill('Căn cứ / biên bản','Điểm xếp hạng theo biên bản Hội đồng QA.');await user.click(screen.getByRole('button',{name:'Ghi điểm xếp hạng'}));await screen.findByText('Đã ghi điểm Hội đồng.');
   await user.selectOptions(screen.getByLabelText('Kết quả'),'selected');await fill('Nhận xét gửi người nộp / căn cứ quyết định','Hội đồng chọn nhóm tham dự Diễn đàn.');await user.click(screen.getByRole('button',{name:'Lưu kết quả'}));await screen.findByText(/Đã lưu kết quả/);
   await logout();await login('owner@local.invalid');await route('/dien-dan/2026/ho-so');await user.click(await screen.findByRole('button',{name:/Đề tài QA Diễn đàn đã bổ sung/}));await user.click(await screen.findByRole('button',{name:'Nhóm xác nhận tham dự'}));await screen.findByText('Đã ghi nhận phản hồi của nhóm.');
   assert.equal((await qa.sql('select response from public.forum_applications where id=$1',[forumId])).rows[0].response,'accepted');
   await logout();await login('other@local.invalid');await route('/dien-dan/2026/ho-so');await heading('Hồ sơ Diễn đàn “Sinh viên nghiên cứu khoa học” năm 2026');assert.equal(screen.queryByRole('button',{name:/Đề tài QA Diễn đàn/}),null);
   await assert.rejects(()=>services.forum.loadForum(forumId));
  });
  await scenario('official club: complete draft, evidence, submit, admin recognition and directory',async()=>{
   await logout();await login('owner@local.invalid');await heading('Hồ sơ câu lạc bộ');await user.click(await screen.findByRole('button',{name:'Nộp hồ sơ mới'}));await screen.findByLabelText('Tên câu lạc bộ');
   await fill('Tên câu lạc bộ','CLB QA Chính thức');await fill('Tên viết tắt','QA');await fill('Trường / đơn vị chủ quản','Đại học QA');await user.selectOptions(screen.getByLabelText('Tỉnh / thành phố'),'Hà Nội');await user.selectOptions(screen.getByLabelText('Nhóm lĩnh vực'),'Kỹ thuật – Công nghệ');
   await fill('Giới thiệu và hoạt động tiêu biểu','Câu lạc bộ nghiên cứu khoa học với dữ liệu chỉ dành cho QA local.');await fill('Năm thành lập','2024');await fill('Khoảng hoạt động liên tục / năm học','Năm học 2024–2025 đến nay');await user.click(screen.getByLabelText('CLB hoạt động liên tục tối thiểu một năm học'));
   await fill('Họ và tên','Chủ nhiệm QA');await fill('Chức vụ trong Ban Chủ nhiệm','Chủ nhiệm');await fill('Email đầu mối','clubcontact@local.invalid');await fill('Tên giảng viên / nhà khoa học cố vấn','Giảng viên QA');await fill('Đơn vị cố vấn','Đại học QA');await fill('Cơ cấu Ban Chủ nhiệm và kế hoạch hoạt động','Ban Chủ nhiệm có ba người, tổ chức seminar nghiên cứu mỗi tháng.');await user.click(screen.getByLabelText(/Tôi tán thành/));
   await user.selectOptions(screen.getByLabelText('Loại minh chứng'),'establishment');await user.upload(screen.getByLabelText(/Minh chứng PDF/),pdf());await user.click(screen.getByRole('button',{name:'Lưu nháp'}));await screen.findByText(/Đã lưu nháp/);
   clubId=(await qa.sql("select id from public.clubs where name='CLB QA Chính thức'")).rows[0].id;
   const savedFiles=(await qa.sql('select count(*)::int as n from public.club_documents where club_id=$1',[clubId])).rows[0].n;
   await user.click(screen.getByRole('button',{name:'Gửi hồ sơ xét duyệt'}));await screen.findByText(/Đã gửi hồ sơ. Bạn có thể/);
   assert.equal((await qa.sql('select count(*)::int as n from public.club_documents where club_id=$1',[clubId])).rows[0].n,savedFiles,'Submitting an already saved attachment must not upload it again');
   await logout();await login('admin@local.invalid');await heading('Quản lý & duyệt hồ sơ');const row=await screen.findByRole('row',{name:/CLB QA Chính thức/});await user.click(within(row).getByRole('button',{name:'Xem hồ sơ →'}));
   await screen.findByLabelText('Kết quả');await fill('Nhận xét / căn cứ','Công nhận theo quyết định CYTAST dùng cho QA.');await fill('Số quyết định','QD-QA-001');await fill('Ngày hiệu lực',today);await user.click(screen.getByRole('button',{name:'Xác nhận kết quả'}));await screen.findByText(/Đã ghi nhận kết quả/);
   assert.equal((await qa.sql('select membership from public.clubs where id=$1',[clubId])).rows[0].membership,'recognized');await route('/thanh-vien');await heading('Thành viên Mạng lưới');await screen.findByRole('heading',{name:'CLB QA Chính thức'});
  });
  await scenario('membership changes: signed evidence, fifteen-day notice and withdrawal decision',async()=>{
   await logout();await login('owner@local.invalid');await user.click(await screen.findByRole('button',{name:/CLB QA Chính thức/}));await screen.findByRole('heading',{name:'Đề nghị tạm dừng / rút khỏi Mạng lưới'});
   await fill('Ngày đề nghị hiệu lực',today);await fill('Lý do','Đề nghị tạm dừng có xác nhận cho QA.');await user.upload(screen.getByLabelText(/Văn bản có xác nhận/),pdf());
   // jsdom's native validity check has the same internal FileList limitation as FormData.
   // Verify the selected file, then exercise the actual application/server validation.
   assert.equal(screen.getByLabelText(/Văn bản có xác nhận/).files.length,1);screen.getByRole('button',{name:'Gửi đề nghị'}).form.noValidate=true;
   await user.click(screen.getByRole('button',{name:'Gửi đề nghị'}));await screen.findByText('Cần thông báo trước ít nhất 15 ngày.');
   await fill('Ngày đề nghị hiệu lực',new Date(Date.now()+16*86400000).toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}));await user.click(screen.getByRole('button',{name:'Gửi đề nghị'}));await screen.findByText(/Đã gửi đề nghị. Tư cách hiện tại/);
   await qa.sql("update public.club_membership_requests set effective_at=current_date,created_at=now()-interval '16 days' where club_id=$1",[clubId]);
   await logout();await login('admin@local.invalid');await route('/admin/thanh-vien');await heading('Công bố quyết định thành viên');await screen.findByRole('option',{name:/CLB QA Chính thức/});await user.selectOptions(screen.getByLabelText('CLB'),clubId);await user.selectOptions(screen.getByLabelText('Quyết định'),'suspended');await fill('Số văn bản/quyết định','QD-QA-TAMDUNG');await fill('Ngày hiệu lực',today);await user.click(screen.getByLabelText(/Tôi được phân công ghi nhận/));await user.click(screen.getByRole('button',{name:'Ghi nhận và công bố'}));await screen.findByText(/Đã ghi nhận và công bố/);
   assert.equal((await qa.sql('select membership from public.clubs where id=$1',[clubId])).rows[0].membership,'suspended');await route('/thanh-vien');await heading('Thành viên Mạng lưới');await waitFor(()=>assert.equal(screen.queryByRole('heading',{name:'CLB QA Chính thức'}),null));
  });
  await scenario('associate club: minimum registration, approval and no official-only privileges',async()=>{
   await logout();await login('owner@local.invalid');await user.click(await screen.findByRole('button',{name:'Nộp hồ sơ mới'}));await screen.findByLabelText('Tên câu lạc bộ');
   await fill('Tên câu lạc bộ','CLB QA Liên kết');await fill('Trường / đơn vị chủ quản','Đại học QA');await user.selectOptions(screen.getByLabelText('Tỉnh / thành phố'),'Huế');await user.selectOptions(screen.getByLabelText('Nhóm lĩnh vực'),'Liên ngành / Khác');await fill('Giới thiệu và hoạt động tiêu biểu','Nhóm mới thành lập, sử dụng dữ liệu giả cho kiểm thử local.');await user.selectOptions(screen.getByLabelText('Tư cách đăng ký'),'associate');
   await fill('Họ và tên','Chủ nhiệm Liên kết QA');await fill('Chức vụ trong Ban Chủ nhiệm','Chủ nhiệm');await fill('Email đầu mối','associate@local.invalid');await user.click(screen.getByLabelText(/Tôi tán thành/));await user.upload(screen.getByLabelText(/Minh chứng PDF/),pdf());await user.click(screen.getByRole('button',{name:'Gửi hồ sơ xét duyệt'}));await screen.findByText(/Đã gửi hồ sơ. Bạn có thể/);
   const associateId=(await qa.sql("select id from public.clubs where name='CLB QA Liên kết'")).rows[0].id;
   await logout();await login('admin@local.invalid');const row=await screen.findByRole('row',{name:/CLB QA Liên kết/});await user.click(within(row).getByRole('button',{name:'Xem hồ sơ →'}));await screen.findByLabelText('Kết quả');await fill('Nhận xét / căn cứ','Tiếp nhận liên kết theo quyết định dùng cho QA.');await fill('Số quyết định','QD-QA-LINK');await fill('Ngày hiệu lực',today);await user.click(screen.getByRole('button',{name:'Xác nhận kết quả'}));await screen.findByText(/Đã ghi nhận kết quả/);
   assert.equal((await qa.sql('select membership from public.clubs where id=$1',[associateId])).rows[0].membership,'not_recognized');
   await route('/thanh-vien');await heading('Thành viên Mạng lưới');await user.selectOptions(screen.getByLabelText('Tư cách'),'associate');await screen.findByRole('heading',{name:'CLB QA Liên kết'});
  });
  await scenario('events admin: create draft, publish and participant management routes',async()=>{
   await logout();await login('admin@local.invalid');await route('/admin/su-kien/tao');await heading('Tạo hoạt động');await screen.findByLabelText('Tên hoạt động');
   await fill('Tên hoạt động','Hội thảo QA Local');await fill('Nội dung & đối tượng phù hợp','Hội thảo kiểm thử local dành cho sinh viên nghiên cứu khoa học.');await user.selectOptions(screen.getByLabelText('Hình thức'),'online');await fill(/Link tham gia trực tuyến/,'https://meet.local.invalid/qa');
   const {localDateInput}=await server.ssrLoadModule('/src/lib/events.ts');
   for(const [label,hours]of [['Bắt đầu chương trình',48],['Kết thúc chương trình',50],['Mở đăng ký',-1],['Đóng đăng ký',47]])await fill(label,localDateInput(new Date(Date.now()+hours*3600000).toISOString()));
   await fill(/Số chỗ xác nhận/,'1');await user.click(screen.getByRole('button',{name:'Lưu bản nháp'}));await heading('Chỉnh sửa hoạt động');await route('/admin/su-kien');await heading('Tổ chức hoạt động');
   await user.click(await screen.findByRole('button',{name:'Công bố hoạt động'}));await screen.findByText('Đã công bố hoạt động.');eventId=(await qa.sql("select id from public.events where title='Hội thảo QA Local'")).rows[0].id;
   await user.click(screen.getByRole('link',{name:'Người tham gia'}));await heading('Người tham gia & tổng kết');assert.equal(screen.queryByRole('button',{name:'Xác nhận tham dự'}),null);
  });
  await scenario('events participants: capacity, waitlist, cancellation, promotion, check-in, feedback and CSV',async()=>{
   await logout();await login('owner@local.invalid');await route('/hoat-dong/'+eventId);await heading('Hội thảo QA Local');await user.click(await screen.findByRole('button',{name:'Đăng ký tham gia'}));await screen.findByText('Đăng ký thành công. Chỗ của bạn đã được xác nhận.');
   await logout();await login('other@local.invalid');await route('/hoat-dong/'+eventId);await user.click(await screen.findByRole('button',{name:'Tham gia danh sách chờ'}));await screen.findByText(/Bạn đã vào danh sách chờ/);
   await logout();await login('owner@local.invalid');await route('/hoat-dong/'+eventId);await user.click(await screen.findByRole('button',{name:'Hủy đăng ký'}));await user.click(screen.getByRole('button',{name:'Xác nhận hủy'}));await screen.findByText('Đã hủy đăng ký.');
   const registered=(await qa.sql('select status from public.event_registrations where event_id=$1 and user_id=$2',[eventId,qa.users.get('other@local.invalid').id])).rows[0];assert.equal(registered.status,'registered');
   await qa.sql("update public.events set starts_at=now()-interval '10 minutes',ends_at=now()+interval '20 minutes',registration_closes_at=now()-interval '1 hour' where id=$1",[eventId]);
   await logout();await login('admin@local.invalid');await route('/admin/su-kien/'+eventId+'/nguoi-tham-gia');await heading('Người tham gia & tổng kết');const row=await screen.findByRole('row',{name:/QA Other/});await user.click(within(row).getByRole('button',{name:'Xác nhận tham dự'}));await screen.findByRole('button',{name:'Bỏ điểm danh'});
   await user.click(screen.getByRole('button',{name:/Xuất CSV/}));assert.ok(downloads.some(d=>d.name.endsWith('.csv')));
   await qa.sql("update public.events set ends_at=now()-interval '1 minute' where id=$1",[eventId]);
   await logout();await login('other@local.invalid');await route('/hoat-dong/'+eventId);await screen.findByLabelText('Đánh giá');await user.selectOptions(screen.getByLabelText('Đánh giá'),'4');await fill('Góp ý','Nội dung hữu ích trong kiểm thử local.');await user.click(screen.getByRole('button',{name:'Lưu phản hồi'}));await screen.findByText('Đã lưu phản hồi. Cảm ơn bạn!');
   assert.equal((await qa.sql('select rating from public.event_feedback where event_id=$1',[eventId])).rows[0].rating,4);
   await logout();await login('admin@local.invalid');await route('/admin/su-kien');await heading('Tổ chức hoạt động');await user.click(await screen.findByRole('button',{name:'Đánh dấu kết thúc'}));await screen.findByText('Đã kết thúc hoạt động.');
  });
  await scenario('events cancellation: reason required and history is retained',async()=>{
   await logout();await login('admin@local.invalid');
   const at=h=>new Date(Date.now()+h*3600000).toISOString();
   const id=await services.events.eventRpc('save_event',{p_id:null,p_payload:{title:'Sự kiện QA sẽ hủy',category:'Workshop',description:'Sự kiện dùng kiểm tra hủy và bảo toàn lịch sử đăng ký.',organizer_club_id:'',mode:'online',meeting_url:'https://meet.local.invalid/cancel',location:'',visibility:'public',starts_at:at(24),ends_at:at(26),registration_opens_at:at(-1),registration_closes_at:at(23),capacity:10}});
   await services.events.eventRpc('set_event_status',{p_event:id,p_status:'published',p_reason:''});
   await route('/admin/su-kien');await heading('Tổ chức hoạt động');const title=await screen.findByRole('link',{name:'Sự kiện QA sẽ hủy',exact:true});const box=title.closest('tr');await user.click(within(box).getByRole('button',{name:'Hủy hoạt động…'}));await fill('Lý do hủy','Thay đổi lịch tổ chức trong dữ liệu QA.');await user.click(screen.getByRole('button',{name:'Xác nhận hủy hoạt động'}));await screen.findByText('Đã hủy hoạt động và các lượt đăng ký còn hiệu lực.');
   assert.equal((await qa.sql('select status from public.events where id=$1',[id])).rows[0].status,'cancelled');
  });
  await scenario('events unlimited: editor persists the choice and public details hide seat counts',async()=>{
   await logout();await login('admin@local.invalid');
   const at=h=>new Date(Date.now()+h*3600000).toISOString();
   const payload={title:'Sự kiện không giới hạn QA',category:'Workshop',description:'Kiểm tra tùy chọn không giới hạn trong form Admin và giao diện công khai.',location:'Phòng QA',mode:'onsite',visibility:'public',capacity:1,is_unlimited:true,starts_at:at(24),ends_at:at(26),registration_opens_at:at(-1),registration_closes_at:at(23)};
   const id=await services.events.eventRpc('save_event',{p_id:null,p_payload:payload});await services.events.eventRpc('set_event_status',{p_event:id,p_status:'published',p_reason:''});
   await route('/admin/su-kien/'+id+'/sua');await heading('Chỉnh sửa hoạt động');
   const unlimited=await screen.findByLabelText('Không giới hạn số lượng đăng ký');await waitFor(()=>assert.equal(unlimited.checked,true));assert.equal(screen.queryByLabelText(/^Số chỗ xác nhận/),null);
   await user.click(unlimited);await fill(/^Số chỗ xác nhận/,'3');await user.click(screen.getByRole('button',{name:'Lưu thay đổi'}));await heading('Tổ chức hoạt động');
   assert.equal((await qa.sql('select is_unlimited from events where id=$1',[id])).rows[0].is_unlimited,false);
   await route('/admin/su-kien/'+id+'/sua');await heading('Chỉnh sửa hoạt động');await screen.findByLabelText(/^Số chỗ xác nhận/);await user.click(screen.getByLabelText('Không giới hạn số lượng đăng ký'));await user.click(screen.getByRole('button',{name:'Lưu thay đổi'}));await heading('Tổ chức hoạt động');
   assert.equal((await qa.sql('select is_unlimited from events where id=$1',[id])).rows[0].is_unlimited,true);
   await logout();await route('/hoat-dong/'+id);await heading(payload.title);await screen.findByText('Đăng nhập và xác minh email để đăng ký.');assert.equal(screen.queryByRole('progressbar',{name:'Số chỗ đã đăng ký'}),null);assert.equal(screen.queryByText(/chỗ đã xác nhận/),null);assert.equal(screen.queryByText(/người đang chờ/),null);
  });
  await scenario('upload retry: partial failure keeps draft ID and successful files without duplicates',async()=>{
   await logout();await login('other@local.invalid');await route('/dien-dan/2026/ho-so');await user.click(await screen.findByRole('button',{name:'Tạo hồ sơ Diễn đàn'}));await screen.findByLabelText('Tên đề tài');await fill('Tên đề tài','Bản nháp QA thử lỗi tải tệp');
   for(const label of ['Ảnh chân dung','Ảnh thẻ sinh viên còn hiệu lực'])await user.upload(screen.getByLabelText(label,{exact:false}),png());await user.upload(screen.getByLabelText('Tóm tắt mở rộng ẩn danh (PDF)',{exact:false}),pdf());await user.upload(screen.getByLabelText('Xác nhận giảng viên có chữ ký (PDF)',{exact:false}),pdf());
   qa.failNext('/storage/v1/object/forum-private/','POST',2);await user.click(screen.getByRole('button',{name:'Lưu nháp'}));await screen.findByText('QA temporary upload failure');
   await user.click(screen.getByRole('button',{name:'Lưu nháp'}));await screen.findByText('Đã lưu nháp.');
   const apps=(await qa.sql("select id from public.forum_applications where payload->>'title'='Bản nháp QA thử lỗi tải tệp'")).rows;assert.equal(apps.length,1);assert.equal((await qa.sql('select count(*)::int as n from public.forum_documents where application_id=$1',[apps[0].id])).rows[0].n,4);
  });
  await scenario('event content integration: admin builder, promotions, news, participant forms and exports',async()=>{
   await logout();await login('admin@local.invalid');
   const content=await server.ssrLoadModule('/src/services/event-content.service.ts');
   const adminNav=await screen.findByRole('navigation',{name:'Quản trị'},{timeout:15000});assert.deepEqual(within(adminNav).getAllByRole('link').map(link=>link.textContent),['Hồ sơ CLB','Sự kiện','Tin tức','Người dùng','Công bố thành viên']);
   const accountMenu=screen.getByLabelText('Tài khoản QA Admin');await user.click(accountMenu);const accountPanel=accountMenu.parentElement.querySelector('.header-menu-panel');assert.deepEqual(within(accountPanel).getAllByRole('link').map(link=>link.textContent),['Hồ sơ CLB','Sự kiện','Tin tức','Người dùng','Công bố thành viên']);await user.click(accountMenu);
   const payload={title:'Sự kiện form QA mới',category:'Workshop',description:'Sự kiện thử form đăng ký tham gia, không yêu cầu hồ sơ nghiên cứu.',location:'Phòng QA',mode:'onsite',visibility:'public',capacity:1,starts_at:new Date(Date.now()+86400000).toISOString(),ends_at:new Date(Date.now()+90000000).toISOString(),registration_opens_at:new Date(Date.now()-3600000).toISOString(),registration_closes_at:new Date(Date.now()+72000000).toISOString()};
   const id=await services.events.eventRpc('save_event',{p_id:null,p_payload:payload});
   await services.events.eventRpc('set_event_status',{p_event:id,p_status:'published',p_reason:''});
   await route('/admin/su-kien/'+id+'/bieu-mau');await heading('Biểu mẫu: '+payload.title);
   await user.click(await screen.findByRole('button',{name:'Dùng mẫu đăng ký tham gia'}));
   await user.click(screen.getByLabelText('Mở biểu mẫu'));await user.click(screen.getByRole('button',{name:'Lưu biểu mẫu'}));
   await screen.findByText('Đã lưu form đăng ký tham gia.');
   await route('/admin/su-kien');await heading('Tổ chức hoạt động');
   const eventRow=(await screen.findByRole('link',{name:payload.title,exact:true})).closest('tr');await user.click(within(eventRow).getByRole('button',{name:'Ghim sự kiện'}));await within(eventRow).findByRole('button',{name:'Bỏ ghim'});
   await user.click(screen.getByLabelText('Cấu hình sự kiện nổi bật'));await user.selectOptions(screen.getByLabelText('Thêm sự kiện nổi bật'),id);await user.click(screen.getByRole('button',{name:'Thêm vào carousel'}));await user.click(screen.getByRole('button',{name:'Lưu carousel'}));await screen.findByText('Đã lưu carousel sự kiện nổi bật.');
   await route('/admin/tin-tuc');await heading('Tin tức');await user.click(screen.getByRole('button',{name:'+ Viết bài'}));
   await fill('Tiêu đề','Tin tức tích hợp từ TRK95');await fill('Mô tả ngắn','Bản tin kiểm thử nội bộ.');await fill('Nội dung bài viết','Nội dung bản tin dùng để kiểm tra công bố và giữ dữ liệu cũ.');
   await user.selectOptions(screen.getByLabelText('Trạng thái'),'published');await user.upload(screen.getByLabelText('Ảnh bìa'),png());
   await user.click(screen.getByRole('button',{name:'Lưu bài viết'}));await screen.findByText('Đã lưu bài viết và tài liệu.');
   assert.equal((await content.listContentFeed()).news.filter(n=>n.title==='Tin tức tích hợp từ TRK95').length,1);
   const oldContent=await server.ssrLoadModule('/src/services/content.service.ts');const oldPost=await oldContent.saveArticle(undefined,{kind:'event',title:'Bài đã viết từ bộ soạn cũ',summary:'Bản tin QA cũ.',body:'Nội dung đủ dài để kiểm tra bài đã viết vẫn nằm trong Tin tức.',published:true,pinned:false});
   await route('/admin/su-kien');await heading('Tổ chức hoạt động');await route('/admin/tin-tuc');await heading('Tin tức');
   const oldRow=(await screen.findByText('Bài đã viết từ bộ soạn cũ')).closest('tr');await user.click(within(oldRow).getByRole('button',{name:'Sửa'}));await screen.findByDisplayValue('Bài đã viết từ bộ soạn cũ');await user.click(screen.getByRole('button',{name:'← Danh sách bài'}));await screen.findByText('Tin tức tích hợp từ TRK95');
   assert.equal((await qa.sql('select kind from network_articles where id=$1',[oldPost])).rows[0].kind,'event','classification does not rewrite existing data');

   await logout();await route('/hoat-dong/'+id);await heading(payload.title);await user.click(await screen.findByRole('link',{name:'Đăng nhập để tham gia'}));await heading('Chào mừng trở lại.');await fill('Email cá nhân','owner@local.invalid');await fill(/^Mật khẩu/,TEST_PASSWORD);await user.click(screen.getByRole('button',{name:/^Đăng nhập/}));await heading(payload.title);
   await user.click(await screen.findByRole('link',{name:'Điền form đăng ký'}));await heading('Đăng ký: '+payload.title);
   await fill('Họ và tên','Người đăng ký QA');await fill('Trường / đơn vị','Đại học QA');await fill('Số điện thoại','0900000000');
   await user.click(screen.getByLabelText('Tôi xác nhận thông tin đăng ký chính xác.'));await user.click(screen.getByRole('button',{name:'Gửi đăng ký tham gia'}));
   await screen.findByText(/Chỗ tham gia đã được xác nhận/);await route('/tai-khoan');await heading('Hồ sơ cá nhân');await fill('Trường / đơn vị','Đơn vị hồ sơ QA');await user.click(screen.getByRole('button',{name:'Lưu thay đổi'}));await screen.findByText('Đã lưu hồ sơ cá nhân.');
   await logout();await login('other@local.invalid');await route('/su-kien/dang-ky/'+id);await heading('Đăng ký: '+payload.title);
   await fill('Họ và tên','Người chờ QA');await fill('Trường / đơn vị','Đại học khác');await fill('Số điện thoại','0900000001');
   await user.click(screen.getByLabelText('Tôi xác nhận thông tin đăng ký chính xác.'));await user.click(screen.getByRole('button',{name:'Gửi đăng ký tham gia'}));
   await screen.findByText(/Bạn đang trong danh sách chờ/);
   await logout();await login('admin@local.invalid');await route('/admin/su-kien/'+id+'/dang-ky');await heading('Câu trả lời đăng ký');
   await screen.findByText('2 hồ sơ');assert.equal(screen.queryByRole('button',{name:/CSV/}),null);assert.equal(screen.queryByRole('button',{name:/^Bảng tổng hợp/}),null);
   const answersBefore=JSON.stringify((await qa.sql('select answers from event_submissions where event_id=$1 order by id',[id])).rows);
   const submissionRow=screen.getByText('Người đăng ký QA').closest('tr');await user.click(within(submissionRow).getByRole('button',{name:'Xem hồ sơ'}));
   await screen.findByLabelText('Biểu mẫu đã nộp');assert.ok(screen.getByText('Người đăng ký QA'));assert.ok(screen.getByText('0900000000'));assert.equal(document.querySelector('.submission-answer'),null);
   assert.equal(JSON.stringify((await qa.sql('select answers from event_submissions where event_id=$1 order by id',[id])).rows),answersBefore,'viewing the full submitted form is read-only');
   await user.click(screen.getByRole('button',{name:'Chỉnh sửa hồ sơ / bổ sung giấy tờ'}));await screen.findByRole('form',{name:'Chỉnh sửa hồ sơ đăng ký'});
   await fill('Số điện thoại','0900000022');await fill('Lý do chỉnh sửa / bổ sung','Cập nhật liên hệ theo email của nhóm');await user.click(screen.getByRole('button',{name:'Lưu chỉnh sửa'}));
   await screen.findByLabelText('Biểu mẫu đã nộp');await screen.findByText('0900000022');await screen.findByText('Cập nhật liên hệ theo email của nhóm');
   await user.click(screen.getByRole('button',{name:'← Danh sách hồ sơ'}));await screen.findByText('2 hồ sơ');
   await fill('Tìm hồ sơ','Người đăng ký QA');await screen.findByText('1 hồ sơ');assert.equal(screen.queryByText('Người chờ QA'),null);
   await user.click(screen.getByRole('button',{name:'Tải bảng tổng hợp'}));await waitFor(()=>assert.ok(downloads.some(d=>/^Bảng tổng hợp \d{2}_\d{2}_\d{4} \d{2}-\d{2}-\d{2}\.xlsx$/.test(d.name))));assert.equal(screen.queryByRole('group',{name:'Chọn nội dung tải về'}),null);
   await user.click(screen.getByRole('button',{name:'Xóa bộ lọc'}));await screen.findByText('2 hồ sơ');
   await user.click(screen.getByRole('button',{name:'Tùy chọn tải tài liệu'}));await user.click(screen.getByRole('button',{name:/^Hồ sơ đầy đủ/}));await waitFor(()=>assert.ok(downloads.some(d=>/^Hồ sơ đầy đủ \d{2}_\d{2}_\d{4} \d{2}-\d{2}-\d{2}\.zip$/.test(d.name))));await route('/admin/nguoi-dung');await heading('Quản lý người dùng');await screen.findByText('Đơn vị hồ sơ QA');
  });
  await scenario('forum form UI: continuous layout, full rules fields and saved answers retained',async()=>{
   await logout();await login('admin@local.invalid');
   const {forumRegistrationTemplate,appendMissingFields}=await server.ssrLoadModule('/src/lib/event-form-templates.ts');
   const content=await server.ssrLoadModule('/src/services/event-content.service.ts');
   const payload={title:'Diễn đàn SVNCKH 2026 QA form',category:'Diễn đàn',description:'Kiểm tra giữ nguyên câu hỏi và thông tin theo thể lệ.',location:'Phòng QA',mode:'onsite',visibility:'public',capacity:50,starts_at:new Date(Date.now()+86400000).toISOString(),ends_at:new Date(Date.now()+90000000).toISOString(),registration_opens_at:new Date(Date.now()-3600000).toISOString(),registration_closes_at:new Date(Date.now()+72000000).toISOString()};
   const id=await services.events.eventRpc('save_event',{p_id:null,p_payload:payload});
   const fields=appendMissingFields([{id:'custom_existing',label:'Câu hỏi riêng đã tạo',type:'text',required:false}],forumRegistrationTemplate);
   await content.saveEventForm(id,true,fields,payload.registration_opens_at,payload.registration_closes_at);
   await services.events.eventRpc('set_event_status',{p_event:id,p_status:'published',p_reason:''});
   const answers={custom_existing:'Nội dung đã lưu',project_title:'Đề tài đã lưu',team_members:[{name:'Sinh viên QA',student_id:'QA001',university:'Đại học QA',major:'Ngành đã lưu',year:'Năm 3',club:'CLB đã lưu',email:'qa@local.invalid',phone:'0900000000',presenter:true}]};
   await qa.sql('insert into event_submissions(event_id,user_id,anonymous_code,answers,form_snapshot) values($1,$2,$3,$4,$5)',[id,qa.users.get('owner@local.invalid').id,'QA-KEEP-FIELDS',answers,fields]);
   await logout();await login('owner@local.invalid');await route('/su-kien/dang-ky/'+id);await heading('Đăng ký: '+payload.title);
   await screen.findByDisplayValue('Nội dung đã lưu');assert.equal(screen.getByLabelText('Tên đề tài nghiên cứu').value,'Đề tài đã lưu');
   assert.equal(screen.getByLabelText('Ngành học').value,'Ngành đã lưu');assert.equal(screen.getByLabelText('Năm học').value,'Năm 3');assert.equal(screen.getByLabelText('CLB trực thuộc (nếu có)').value,'CLB đã lưu');
   assert.ok(screen.getByLabelText('02–03 câu hỏi cụ thể gửi Hội đồng'));assert.ok(screen.getByLabelText(/Tóm tắt mở rộng 02–04 trang/));assert.ok(screen.getByLabelText(/Xác nhận của giảng viên hướng dẫn có chữ ký/));
   assert.ok(screen.getByLabelText(/^Ảnh chân dung/));assert.ok(screen.getByLabelText(/^Thẻ sinh viên/));
   assert.equal(document.querySelectorAll('.forum-form').length,1);assert.equal(document.querySelectorAll('.forum-form .p-card').length,0);
   await user.selectOptions(screen.getByLabelText('Số thành viên'),'2');assert.equal(screen.getAllByLabelText('Ngành học').length,2);assert.equal(screen.getAllByLabelText('Ngành học')[0].value,'Ngành đã lưu');
   assert.deepEqual((await qa.sql('select answers from event_submissions where event_id=$1',[id])).rows[0].answers,answers,'viewing/changing the form locally must not rewrite saved answers');
   const ownerId=qa.users.get('owner@local.invalid').id;const file=await content.uploadForumFile(ownerId,id,pdf());await qa.sql('update event_submissions set answers=$2 where event_id=$1',[id,{...answers,extended_abstract:file}]);
   await logout();await login('admin@local.invalid');await route('/admin/su-kien/'+id+'/dang-ky');await heading('Hồ sơ Diễn đàn');await screen.findByText('QA-KEEP-FIELDS');
   const workspace=screen.getByRole('navigation',{name:'Quản lý sự kiện đang chọn'});assert.ok(within(workspace).getByRole('link',{name:'Hồ sơ Diễn đàn',exact:true}));
   await user.click(screen.getByRole('button',{name:'Tùy chọn tải tài liệu'}));await user.click(screen.getByRole('button',{name:/^Tài liệu gửi Hội đồng/}));await waitFor(()=>assert.ok(downloads.some(d=>/^Tài liệu gửi Hội đồng \d{2}_\d{2}_\d{4} \d{2}-\d{2}-\d{2}\.zip$/.test(d.name))));
   const zipDownload=downloads.find(d=>/^Tài liệu gửi Hội đồng \d{2}_\d{2}_\d{4} \d{2}-\d{2}-\d{2}\.zip$/.test(d.name));const zipBytes=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsArrayBuffer(blobs.get(zipDownload.url));});const zipText=new TextDecoder().decode(zipBytes);assert.ok(zipText.includes('QA-KEEP-FIELDS/QA-KEEP-FIELDS-tai-lieu-phan-bien-1.pdf'));assert.ok(!zipText.includes('anh-xa-ma-an-danh.csv'));assert.ok(!zipText.includes('hanh-chinh/'));

  });
  await scenario('account lock: existing JWT cannot bypass the locked profile',async()=>{
   await logout();await login('admin@local.invalid');await services.admin.setUserStatus(qa.users.get('other@local.invalid').id,'locked','Khóa tài khoản giả để kiểm thử local.');
   await logout();await login('other@local.invalid');await heading('Tài khoản đã bị khóa');await assert.rejects(()=>services.forum.saveForum(undefined,{title:'Không được phép'}));
   await logout();await login('admin@local.invalid');await services.admin.setUserStatus(qa.users.get('other@local.invalid').id,'active','Mở lại tài khoản giả sau kiểm thử.');
  });
  await scenario('public filters: news pagination/search/category and directory search/province/field',async()=>{
   const adminId=qa.users.get('admin@local.invalid').id;
   for(let i=1;i<=14;i++)await qa.sql('insert into public.network_articles(kind,title,body,published,author_id,published_at) values($1,$2,$3,true,$4,now())',[i%2?'news':'event','Bản tin QA trang '+String(i).padStart(2,'0'),'Nội dung thử nghiệm tìm kiếm và phân trang.',adminId]);
   const filterClub=(await qa.sql("insert into public.clubs(owner_id,name,university,province,field,contact_email,description,membership) values($1,'CLB lọc QA','Đại học QA','Hà Nội','Kỹ thuật – Công nghệ','filter@local.invalid','Câu lạc bộ dùng kiểm tra bộ lọc trong dữ liệu giả.','recognized') returning id",[qa.users.get('owner@local.invalid').id])).rows[0].id;
   await qa.sql("insert into public.club_public_directory(club_id,name,university,province,field,membership_type,status,document_no,effective_at) values($1,'CLB lọc QA','Đại học QA','Hà Nội','Kỹ thuật – Công nghệ','official','active','QD-FILTER',current_date)",[filterClub]);
   await logout();await route('/tin-tuc');await heading('Tin tức');await fill('Tìm kiếm','Bản tin QA trang');await user.click(screen.getByRole('button',{name:'Áp dụng'}));await waitFor(()=>assert.equal(screen.getAllByRole('heading',{level:3,name:/Bản tin QA trang/}).length,12));await user.click(screen.getByRole('button',{name:'Trang sau'}));await waitFor(()=>assert.equal(screen.getAllByRole('heading',{level:3,name:/Bản tin QA trang/}).length,2));
   await fill('Tìm kiếm','trang 03');await user.click(screen.getByRole('button',{name:'Áp dụng'}));await screen.findByRole('heading',{level:3,name:'Bản tin QA trang 03'});await user.click(screen.getByRole('link',{name:'Sự kiện',exact:true}));await heading('Sự kiện');assert.equal(screen.queryByRole('heading',{level:3,name:'Bản tin QA trang 03'}),null);await route('/tin-tuc');await heading('Tin tức');await fill('Tìm kiếm','trang 03');await user.click(screen.getByRole('button',{name:'Áp dụng'}));await screen.findByRole('heading',{level:3,name:'Bản tin QA trang 03'});
   await route('/thanh-vien');await heading('Thành viên Mạng lưới');await screen.findByRole('heading',{name:'CLB lọc QA'});await user.selectOptions(screen.getByLabelText('Tỉnh/thành'),'Huế');await screen.findByRole('heading',{name:'Chưa có CLB phù hợp'});await user.selectOptions(screen.getByLabelText('Tỉnh/thành'),'Hà Nội');await screen.findByRole('heading',{name:'CLB lọc QA'});
   await fill('Tên câu lạc bộ','không khớp');await screen.findByRole('heading',{name:'Chưa có CLB phù hợp'});await fill('Tên câu lạc bộ','lọc QA');await screen.findByRole('heading',{name:'CLB lọc QA'});await user.selectOptions(screen.getByLabelText('Lĩnh vực'),'Y dược');await screen.findByRole('heading',{name:'Chưa có CLB phù hợp'});await user.selectOptions(screen.getByLabelText('Lĩnh vực'),'Kỹ thuật – Công nghệ');await screen.findByRole('heading',{name:'CLB lọc QA'});
  });
  await scenario('signup, verification gate, cooldown, password recovery and reset use synthetic Auth only',async()=>{
   const originalNow=Date.now;Date.now=()=>originalNow()+61000;
   try {
   await logout();await route('/dang-ky?next=forum');await heading('Bắt đầu một kết nối mới.');await fill('Họ và tên','QA Signup');await fill('Email cá nhân','signup@local.invalid');await fill(/^Mật khẩu/,TEST_PASSWORD);await fill('Nhập lại mật khẩu',TEST_PASSWORD);await user.click(screen.getByLabelText(/Tôi đồng ý để hệ thống/));await user.click(screen.getByRole('button',{name:/^Tạo tài khoản/}));await screen.findByRole('heading',{name:'Kiểm tra hộp thư của bạn'});assert.equal(screen.getByRole('button',{name:/Gửi lại sau/}).disabled,true);
   await route('/dang-nhap?next=forum');await heading('Chào mừng trở lại.');await fill('Email cá nhân','signup@local.invalid');await fill(/^Mật khẩu/,TEST_PASSWORD);await user.click(screen.getByRole('button',{name:/^Đăng nhập/}));await screen.findByText('Bạn cần xác minh email trước khi đăng nhập.');
   await qa.confirm('signup@local.invalid');await user.click(screen.getByRole('button',{name:/^Đăng nhập/}));await heading('Đăng ký sự kiện');assert.equal(location.hash,'#/su-kien/dang-ky/8fb3dd9a-923e-4ec9-852e-a4255843614c');
   await route('/dat-lai-mat-khau');await heading('Đặt mật khẩu mới.');await fill(/^Mật khẩu/,'Another-Local-QA-123');await fill('Nhập lại mật khẩu','Another-Local-QA-123');await user.click(screen.getByRole('button',{name:/Lưu mật khẩu mới/}));await screen.findByText('Đã cập nhật mật khẩu và đăng xuất các phiên. Bạn có thể đăng nhập lại.');
   await login('signup@local.invalid','','Another-Local-QA-123');await heading('Hồ sơ câu lạc bộ');await logout();
   Date.now=()=>originalNow()+122000;
   await route('/quen-mat-khau');await heading('Tìm lại kết nối.');window.dispatchEvent(new Event('svnckh:email-cooldown'));await fill('Email cá nhân','signup@local.invalid');await user.click(screen.getByRole('button',{name:/Gửi hướng dẫn/}));await screen.findByRole('heading',{name:'Kiểm tra hộp thư của bạn'});assert.ok(qa.authMail.some(m=>m.type==='recover'&&m.email==='signup@local.invalid'));
   } finally {Date.now=originalNow;}
  });
 }finally{
  cleanup();await database().auth.stopAutoRefresh();await server.close();await qa.close();globalThis.fetch=originalFetch;dom.window.close();
 }
});
