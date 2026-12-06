import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
const db = new PGlite();
const ids={owner:'60000000-0000-4000-8000-000000000001',other:'60000000-0000-4000-8000-000000000002',admin:'60000000-0000-4000-8000-000000000003'};
async function user(name,sql,args=[]) { await db.exec(`set role ${name==='anon'?'anon':'authenticated'}`); try { await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:ids[name],aal:'aal1'})]); return await db.query(sql,args); } finally { await db.exec('reset role'); } }
const rpc=async(name,fn,args)=>(await user(name,`select public.${fn}(${args.map((_,i)=>'$'+(i+1)).join(',')}) as value`,args)).rows[0]?.value;
let legacy;let legacyClub;
before(async()=>{
 await db.exec(`create role anon nologin;create role authenticated nologin;create role service_role nologin;create schema auth;create schema storage;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}');
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb);
 alter table storage.objects enable row level security;
 grant usage on schema public,auth,storage to anon,authenticated;grant usage on schema public to service_role;grant select,insert on storage.objects to authenticated;`);
 for(const f of ['202611160001_initial.sql','202611160002_events.sql','202611160003_simple_applications.sql','202611160004_admin_password_only.sql']) await db.exec(await readFile(new URL('../supabase/migrations/'+f,import.meta.url),'utf8'));
 for(const [name,id] of Object.entries(ids)) await db.query("insert into auth.users values($1,$2,now(),$3)",[id,name+'@test.vn',JSON.stringify({full_name:name+' User'})]);
 await db.query("insert into public.access_roles values($1,'admin')",[ids.admin]);
 legacyClub=await rpc('owner','save_club',[null,{name:'CLB dữ liệu cũ giữ nguyên',abbreviation:'CU',university:'Đại học Cũ',province:'Địa phương cũ',field:'Lĩnh vực cũ',contact_email:'old@test.vn',description:'Mô tả của hồ sơ cũ cần được giữ nguyên hoàn toàn.'}]);
 const oldPath=`${ids.owner}/${legacyClub}/original.pdf`;
 await db.query("insert into storage.objects(bucket_id,name) values('club-evidence',$1)",[oldPath]);
 await rpc('owner','attach_club_document',[legacyClub,oldPath,'Bản gốc.pdf']);
 await rpc('owner','submit_club_basic',[legacyClub]);
 const tables=['profiles','access_roles','clubs','club_documents','applications','application_versions','application_events','audit_logs','application_rounds','decisions'];
 legacy=Object.fromEntries(await Promise.all(tables.map(async t=>[t,(await db.query(`select * from public.${t} order by 1`)).rows])));
 await db.exec(await readFile(new URL('../supabase/migrations/202612060005_forum_content.sql',import.meta.url),'utf8'));
 await db.exec(await readFile(new URL('../supabase/migrations/202612060006_club_extensions.sql',import.meta.url),'utf8'));
 await db.exec(await readFile(new URL('../supabase/migrations/202612060007_forum_mail_queue.sql',import.meta.url),'utf8'));
 // Tests use a moving open interval, independent of the machine date.
 await db.exec("update public.forum_settings set opens_at=now()-interval '1 day',closes_at=now()+interval '1 day'");
});
after(()=>db.close());
const payload=()=>({title:'Đề tài đang nghiên cứu',field:'Khoa học dữ liệu',questions:['Câu hỏi cụ thể thứ nhất?','Câu hỏi cụ thể thứ hai?'],members:[{id:'member-1',name:'Nguyễn Văn An',university:'Trường Sinh viên',major:'CNTT',year:'3',email:'an@test.vn',student_id:'SV001',presenter:true}],research_confirmed:true,unpublished_confirmed:true,attendance_confirmed:true,rules_confirmed:true,privacy_confirmed:true});
async function files(id) { for(const [kind,member] of [['abstract',''],['supervisor',''],['portrait','member-1'],['student_card','member-1']]) { const path=`${id}/${ids.owner}/${kind}.${member?'png':'pdf'}`; await user('owner','insert into storage.objects(bucket_id,name) values($1,$2)',['forum-private',path]); await rpc('owner','attach_forum_document',[id,kind,member,path,kind+'.pdf']); } }
let app;
test('additive migration preserves legacy data and locks new private tables',async()=>{
 for(const [table,rows]of Object.entries(legacy))assert.deepEqual((await db.query(`select * from public.${table} order by 1`)).rows,rows,`migration changed legacy ${table}`);
 assert.equal((await user('owner','select * from public.club_documents where club_id=$1',[legacyClub])).rows[0].file_name,'Bản gốc.pdf');
 assert.equal((await user('anon','select * from public.forum_settings')).rows.length,1);
 await assert.rejects(()=>user('anon','select * from public.forum_applications'),/permission denied/);
 await assert.rejects(()=>rpc('anon','save_forum_application',[null,{}]),/permission denied/);
 app=await rpc('owner','save_forum_application',[null,payload()]);
 assert.equal((await user('other','select * from public.forum_applications')).rows.length,0);
 await assert.rejects(()=>rpc('other','save_forum_application',[app,payload()]),/Không được sửa/);
 await assert.rejects(()=>rpc('owner','submit_forum_application',[app]),/ảnh chân dung/);
 await files(app);await rpc('owner','submit_forum_application',[app]);
 assert.equal((await user('owner','select * from public.forum_versions')).rows.length,1);
 await assert.rejects(()=>rpc('owner','save_forum_application',[app,payload()]),/Không được sửa/);
});
test('one revision can cross intake closure without overwriting the submitted version',async()=>{
 await rpc('admin','review_forum_application',[app,'need_revision','Bổ sung một thông tin.',false]);
 await db.exec("update public.forum_settings set closes_at=now()-interval '1 minute'");
 await assert.rejects(()=>rpc('other','save_forum_application',[null,payload()]),/đóng cổng/);
 await rpc('owner','save_forum_application',[app,{...payload(),title:'Tên đã được bổ sung'}]);
 await rpc('owner','submit_forum_application',[app]);
 const versions=(await user('owner','select * from public.forum_versions order by version')).rows;
 assert.equal(versions.length,2);assert.notEqual(versions[0].snapshot.payload.title,versions[1].snapshot.payload.title);
 await assert.rejects(()=>rpc('admin','review_forum_application',[app,'need_revision','Bổ sung lần hai.',false]),/một lần/);
 await assert.rejects(()=>rpc('admin','log_forum_export',[app]),/ẩn danh/);
 await rpc('admin','review_forum_application',[app,'eligible','Đã kiểm tra đủ hồ sơ và ẩn danh.',true]);
 await rpc('admin','log_forum_export',[app]);
});
test('review scores and school conflict are checked on the server',async()=>{
 await assert.rejects(()=>rpc('admin','record_forum_review',[app,'Chuyên gia A','Trường Sinh viên',[5,5,5,5,5],'Nhận xét hợp lệ.',true]),/khác trường/);
 await rpc('admin','record_forum_review',[app,'Chuyên gia A','Trường chuyên gia A',[5,4,3,2,1],'Nhận xét độc lập A.',true]);
 const score=(await user('admin','select total from public.forum_reviews')).rows[0].total;
 assert.equal(Number(score),3.3);
 assert.equal((await user('owner','select * from public.forum_reviews')).rows.length,0);
 await assert.rejects(()=>rpc('admin','record_forum_review',[app,'Chuyên gia A','Trường chuyên gia A',[5,4,3,2,1],'Không được ghi đè.',true]),/unique/);
 await assert.rejects(()=>rpc('admin','review_forum_application',[app,'selected','Đề nghị lựa chọn.',true]),/hai phiếu/);
 await rpc('admin','record_forum_review',[app,'Chuyên gia B','Trường chuyên gia B',[1,1,1,1,1],'Nhận xét độc lập B.',true]);
 await assert.rejects(()=>rpc('admin','review_forum_application',[app,'selected','Đề nghị lựa chọn.',true]),/phản biện thứ ba/);
 await rpc('admin','record_forum_review',[app,'Chuyên gia C','Trường chuyên gia C',[3,3,3,3,3],'Nhận xét độc lập C.',true]);
 await rpc('admin','review_forum_application',[app,'selected','Theo quyết định Hội đồng.',true]);
 await rpc('owner','respond_forum_invitation',[app,'accepted']);
});
test('draft articles and files are private, published articles are visible to guests',async()=>{
 const id=await rpc('admin','save_network_article',[null,{kind:'news',title:'Tin tức nghiên cứu',summary:'Giới thiệu',body:'Nội dung bài viết nghiên cứu khoa học.',published:false,pinned:false}]);
 assert.equal((await user('anon','select * from public.network_articles')).rows.length,0);
 await assert.rejects(()=>rpc('owner','save_network_article',[id,{}]),/quyền/);
 await rpc('admin','save_network_article',[id,{kind:'news',title:'Tin tức nghiên cứu',slug:'tin-nghien-cuu',summary:'Giới thiệu',body:'Nội dung bài viết nghiên cứu khoa học.',published:true,pinned:false}]);
 assert.equal((await user('anon','select * from public.network_articles')).rows.length,1);
 assert.ok((await user('anon',"select published_at from public.network_articles where slug='tin-nghien-cuu'")).rows[0].published_at);
});
test('new club details validate submissions and preserve the original snapshot',async()=>{
 const basic={name:'CLB chính thức mới',abbreviation:'MOI',university:'Đại học Mới',province:'Hà Nội',field:'Kỹ thuật – Công nghệ',contact_email:'new@test.vn',description:'Thông tin của câu lạc bộ nghiên cứu khoa học mới.'};
 const extra={registration_type:'official',rules_agreed:true,representative_name:'Nguyễn A',representative_role:'Chủ nhiệm',representative_email:'a@test.vn'};
 await assert.rejects(()=>rpc('owner','save_club_extended',[null,basic,{rules_agreed:true}]),/loại đăng ký/);
 const bypass=await rpc('owner','save_club',[null,{...basic,name:'CLB mới gọi RPC cũ'}]);
 const bypassPath=`${ids.owner}/${bypass}/evidence.pdf`;await db.query("insert into storage.objects(bucket_id,name) values('club-evidence',$1)",[bypassPath]);await rpc('owner','attach_club_document',[bypass,bypassPath,'evidence.pdf']);
 await assert.rejects(()=>rpc('owner','submit_club_basic',[bypass]),/theo Quy chế/);
 const club=await rpc('owner','save_club_extended',[null,basic,extra]);
 const path=`${ids.owner}/${club}/decision.pdf`;await db.query("insert into storage.objects(bucket_id,name) values('club-evidence',$1)",[path]);await rpc('owner','attach_club_document',[club,path,'decision.pdf']);
 await assert.rejects(()=>rpc('owner','submit_club_basic',[club]),/một năm học/);
 await rpc('owner','save_club_extended',[club,basic,{...extra,founded_year:'2024',academic_year_confirmed:true,activity_period:'Từ năm học 2024–2025',advisor_name:'Giảng viên A',advisor_unit:'Đại học Mới',board_plan:'Ban chủ nhiệm ba thành viên; tổ chức seminar nghiên cứu hằng tháng.',establishment_document:path}]);
 const app=await rpc('owner','submit_club_basic',[club]);
 const version=(await user('owner','select snapshot from public.application_versions where application_id=$1',[app])).rows[0];assert.equal(version.snapshot.registration_details.payload.advisor_name,'Giảng viên A');
 await rpc('admin','review_club_extended',[app,'approved','Theo quyết định công nhận CYTAST.',null,'QD-MOI',new Date().toISOString().slice(0,10)]);
 assert.equal((await user('anon','select * from public.club_public_directory')).rows.length,1);
 await assert.rejects(()=>user('anon','select * from public.club_registration_details'),/permission denied/);
 const listing=await rpc('admin','list_club_applications',[0,'chính thức mới','']);assert.equal(listing.total,1);
 const old=(await user('owner','select snapshot from public.application_versions where application_id=$1',[(await db.query('select id from public.applications where club_id=$1',[legacyClub])).rows[0].id])).rows[0].snapshot;
 assert.equal(Object.hasOwn(old,'registration_details'),false);
 await assert.rejects(()=>rpc('owner','request_club_membership_change',[club,'suspended',new Date().toISOString().slice(0,10),path,'Đề nghị tạm dừng.']),/15 ngày/);
 const future=new Date(Date.now()+16*86400000).toISOString().slice(0,10);
 await rpc('owner','request_club_membership_change',[club,'suspended',future,path,'Đề nghị tạm dừng có xác nhận.']);
 await assert.rejects(()=>rpc('admin','publish_club_membership',[club,'official','suspended','QD-TAMDUNG',new Date().toISOString().slice(0,10)]),/15 ngày/);
 // Simulate elapsed notice time; no wall-clock wait is needed for this test.
 await db.query("update public.club_membership_requests set created_at=now()-interval '16 days',effective_at=current_date where club_id=$1",[club]);
 await rpc('admin','publish_club_membership',[club,'official','suspended','QD-TAMDUNG',new Date().toISOString().slice(0,10)]);
 assert.equal((await db.query('select membership from public.clubs where id=$1',[club])).rows[0].membership,'suspended');
 assert.equal((await user('anon','select * from public.club_public_decisions')).rows.length,2);
});
test('associate approval does not grant recognized-club privileges',async()=>{
 const basic={name:'CLB liên kết mới',abbreviation:'LK',university:'Đại học Mới',province:'Hà Nội',field:'Liên ngành / Khác',contact_email:'link@test.vn',description:'Thông tin của câu lạc bộ liên kết nghiên cứu khoa học mới.'};
 const extra={registration_type:'associate',rules_agreed:true,representative_name:'Nguyễn B',representative_role:'Chủ nhiệm',representative_email:'b@test.vn'};
 const club=await rpc('owner','save_club_extended',[null,basic,extra]);const path=`${ids.owner}/${club}/activity.pdf`;await db.query("insert into storage.objects(bucket_id,name) values('club-evidence',$1)",[path]);await rpc('owner','attach_club_document',[club,path,'activity.pdf']);const app=await rpc('owner','submit_club_basic',[club]);
 await assert.rejects(()=>rpc('admin','admin_review_club_application',[app,'approved','Duyệt sai luồng.',null,'QD-SAI',new Date().toISOString().slice(0,10)]),/liên kết/);
 await rpc('admin','review_club_extended',[app,'approved','Theo quyết định tiếp nhận liên kết.',null,'QD-LK',new Date().toISOString().slice(0,10)]);
 assert.equal((await db.query('select membership from public.clubs where id=$1',[club])).rows[0].membership,'not_recognized');
 assert.equal((await user('anon',"select * from public.club_public_directory where membership_type='associate'")).rows.length,1);
});
test('queued result email contains comments without reviewer identity and is inaccessible to applicants',async()=>{
 const jobs=(await user('admin','select * from public.forum_mail_jobs where application_id=$1 order by created_at',[app])).rows;
 assert.ok(jobs.length>=3);const invitation=jobs.find(j=>j.subject.includes('Thư mời'));
 assert.ok(invitation.body.includes('Nhận xét độc lập A.'));assert.ok(!invitation.body.includes('Chuyên gia A'));
 assert.equal((await user('owner','select * from public.forum_mail_jobs')).rows.length,0);
 await assert.rejects(()=>rpc('admin','claim_forum_mail',[]),/permission denied/);
});
test('backend-only mail claims exclude concurrent work and require the current lease to finish',async()=>{
 await db.exec('set role service_role');
 try {
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({role:'service_role'})]);
  const first=(await db.query('select public.claim_forum_mail() as job')).rows[0].job;
  const second=(await db.query('select public.claim_forum_mail() as job')).rows[0].job;
  assert.ok(first&&second);assert.notEqual(first.id,second.id);
  await db.query('select public.finish_forum_mail($1,$2,$3,null)',[first.id,first.claim_id,'provider-test']);
  await assert.rejects(()=>db.query('select public.finish_forum_mail($1,$2,$3,null)',[first.id,first.claim_id,'provider-test']),/không hợp lệ/);
 } finally {await db.exec('reset role');}
});
test('server enforces per-person presentation uniqueness and expired revisions',async()=>{
 await db.exec("update public.forum_settings set closes_at=now()+interval '1 day'");
 const second=await rpc('owner','save_forum_application',[null,payload()]);await files(second);
 await assert.rejects(()=>rpc('owner','submit_forum_application',[second]),/đại diện trình bày/);
 await db.query("update public.forum_applications set status='need_revision',revision_deadline=now()-interval '1 second' where id=$1",[second]);
 await assert.rejects(()=>rpc('owner','save_forum_application',[second,payload()]),/hết hạn/);
 await assert.rejects(()=>rpc('owner','submit_forum_application',[second]),/hết hạn/);
});
test('selection never exceeds twenty groups and users cannot read or upload other groups evidence',async()=>{
 await assert.rejects(()=>user('other',"insert into storage.objects(bucket_id,name) values('forum-private',$1)",[`${app}/${ids.other}/forged.pdf`]),/row-level security/);
 assert.equal((await user('other',"select * from storage.objects where bucket_id='forum-private'")).rows.length,0);
 for(let i=0;i<19;i++)await db.query("insert into public.forum_applications(owner_id,status) values($1,'selected')",[ids.owner]);
 const candidate=(await db.query("insert into public.forum_applications(owner_id,status,anonymous_checked) values($1,'eligible',true) returning id",[ids.other])).rows[0].id;
 for(const reviewer of ['A','B'])await db.query("insert into public.forum_reviews(application_id,reviewer,university,scores,comment,total) values($1,$2,'Trường khác',array[4,4,4,4,4],'Phiếu độc lập',4)",[candidate,reviewer]);
 await assert.rejects(()=>rpc('admin','review_forum_application',[candidate,'selected','Theo quyết định Hội đồng.',true]),/20 nhóm/);
});
