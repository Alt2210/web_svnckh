-- Additive news, featured content, custom event forms, and private forum submissions.
-- Apply after 202611160004_admin_password_only.sql.
begin;

alter table public.events add column if not exists is_featured boolean not null default false;
alter table public.events add column if not exists cover_path text not null default '';
alter table public.events add column if not exists form_schema jsonb not null default '[]'::jsonb;
alter table public.events add column if not exists form_enabled boolean not null default false;
alter table public.events add column if not exists form_opens_at timestamptz;
alter table public.events add column if not exists form_closes_at timestamptz;

create table if not exists public.news_posts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id),
  title text not null check(char_length(trim(title)) between 5 and 180),
  category text not null default 'Tin tức' check(char_length(trim(category)) between 2 and 80),
  summary text not null default '' check(char_length(summary)<=500),
  body text not null default '',
  cover_path text not null default '',
  status text not null default 'draft' check(status in ('draft','published')),
  is_featured boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists news_posts_public_idx on public.news_posts(status,published_at desc);
create table if not exists public.news_documents (
  id uuid primary key default gen_random_uuid(), post_id uuid not null references public.news_posts(id) on delete cascade,
  path text not null unique, file_name text not null check(char_length(file_name) between 1 and 200), created_at timestamptz not null default now()
);
create table if not exists public.event_documents (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events(id) on delete cascade,
  path text not null unique, file_name text not null check(char_length(file_name) between 1 and 200), created_at timestamptz not null default now()
);

create table if not exists public.event_submissions (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events(id),
  user_id uuid not null references public.profiles(id), anonymous_code text not null unique,
  answers jsonb not null default '{}'::jsonb, form_snapshot jsonb not null default '[]'::jsonb,
  status text not null default 'submitted' check(status in ('submitted','withdrawn')),
  submitted_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(event_id,user_id)
);
create index if not exists event_submissions_event_idx on public.event_submissions(event_id,submitted_at desc);

alter table public.news_posts enable row level security;
alter table public.news_documents enable row level security;
alter table public.event_documents enable row level security;
alter table public.event_submissions enable row level security;

drop policy if exists trk_news_posts_public_read on public.news_posts;
create policy trk_news_posts_public_read on public.news_posts for select to anon,authenticated using(status='published');
drop policy if exists trk_news_posts_admin_read on public.news_posts;
create policy trk_news_posts_admin_read on public.news_posts for select to authenticated using(private.has_role('admin'));
drop policy if exists trk_news_docs_public_read on public.news_documents;
create policy trk_news_docs_public_read on public.news_documents for select to anon,authenticated using(exists(select 1 from public.news_posts n where n.id=post_id and n.status='published'));
drop policy if exists trk_news_docs_admin_read on public.news_documents;
create policy trk_news_docs_admin_read on public.news_documents for select to authenticated using(private.has_role('admin'));
drop policy if exists trk_event_docs_public_read on public.event_documents;
create policy trk_event_docs_public_read on public.event_documents for select to anon,authenticated using(exists(select 1 from public.events e where e.id=event_id and e.status in ('published','completed','cancelled')));
drop policy if exists trk_event_docs_admin_read on public.event_documents;
create policy trk_event_docs_admin_read on public.event_documents for select to authenticated using(private.can_manage_event(event_id));
drop policy if exists trk_forum_submissions_read on public.event_submissions;
create policy trk_forum_submissions_read on public.event_submissions for select to authenticated using(private.active_user() and (user_id=auth.uid() or private.has_role('admin')));

revoke all on public.news_posts,public.news_documents,public.event_documents,public.event_submissions from anon,authenticated;
grant select on public.news_posts,public.news_documents,public.event_documents to anon,authenticated;
grant select on public.event_submissions to authenticated;

-- Exactly one featured item across the public news and event lists.
create or replace function public.set_featured_content(p_type text,p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('admin') then raise exception 'Cần quyền admin và xác thực hai bước.'; end if;
  if p_type='event' then
    if not exists(select 1 from public.events where id=p_id and status in ('published','completed','cancelled')) then raise exception 'Sự kiện chưa được công bố.'; end if;
  elsif p_type='news' then
    if not exists(select 1 from public.news_posts where id=p_id and status='published') then raise exception 'Tin tức chưa được công bố.'; end if;
  else raise exception 'Loại nội dung không hợp lệ.'; end if;
  update public.events set is_featured=false where is_featured;
  update public.news_posts set is_featured=false where is_featured;
  if p_type='event' then update public.events set is_featured=true where id=p_id;
  else update public.news_posts set is_featured=true where id=p_id; end if;
  perform private.log_action('content.featured',p_id,jsonb_build_object('type',p_type));
end;
$$;

create or replace function public.save_news_post(p_id uuid,p_payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if not private.has_role('admin') then raise exception 'Cần quyền admin và xác thực hai bước.'; end if;
  if coalesce(length(trim(p_payload->>'title')),0) not between 5 and 180 or length(coalesce(p_payload->>'summary',''))>500
    or coalesce(length(trim(p_payload->>'category')),0) not between 2 and 80 or coalesce(length(p_payload->>'body'),0)>30000
    or coalesce(p_payload->>'status','draft') not in ('draft','published') then raise exception 'Thông tin bài viết không hợp lệ.'; end if;
  if p_id is null then
    insert into public.news_posts(creator_id,title,category,summary,body,cover_path,status,published_at)
      values(auth.uid(),trim(p_payload->>'title'),trim(p_payload->>'category'),coalesce(p_payload->>'summary',''),coalesce(p_payload->>'body',''),coalesce(p_payload->>'cover_path',''),coalesce(p_payload->>'status','draft'),case when p_payload->>'status'='published' then now() else null end)
      returning id into v_id;
    perform private.log_action('news.created',v_id);
  else
    update public.news_posts set title=trim(p_payload->>'title'),category=trim(p_payload->>'category'),summary=coalesce(p_payload->>'summary',''),body=coalesce(p_payload->>'body',''),cover_path=coalesce(p_payload->>'cover_path',''),status=coalesce(p_payload->>'status','draft'),published_at=case when p_payload->>'status'='published' then coalesce(published_at,now()) else null end,updated_at=now()
      where id=p_id returning id into v_id;
    if v_id is null then raise exception 'Không tìm thấy bài viết.'; end if;
    if (p_payload->>'status')<>'published' then update public.news_posts set is_featured=false where id=p_id; end if;
    perform private.log_action('news.updated',v_id);
  end if;
  return v_id;
end;
$$;

create or replace function public.save_event_form(p_event uuid,p_enabled boolean,p_fields jsonb,p_opens_at timestamptz,p_closes_at timestamptz) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('admin') then raise exception 'Cần quyền admin và xác thực hai bước.'; end if;
  if jsonb_typeof(p_fields) is distinct from 'array' then raise exception 'Biểu mẫu cần là danh sách câu hỏi.'; end if;
  if jsonb_array_length(p_fields)>80 then raise exception 'Biểu mẫu vượt quá 80 câu hỏi.'; end if;
  if exists(select 1 from jsonb_array_elements(p_fields) f where coalesce(length(trim(f->>'id')),0)=0 or coalesce(length(trim(f->>'label')),0)=0 or coalesce(f->>'type','') not in ('text','textarea','select','radio','checkboxes','file','team_members','consent')) then raise exception 'Mỗi câu hỏi cần mã, nội dung và loại trường hợp lệ.'; end if;
  if (select count(distinct f->>'id') from jsonb_array_elements(p_fields) f)<>jsonb_array_length(p_fields) then raise exception 'Mã câu hỏi bị trùng.'; end if;
  if p_enabled and (p_opens_at is null or p_closes_at is null or p_opens_at>=p_closes_at) then raise exception 'Hãy đặt thời gian mở và đóng biểu mẫu riêng.'; end if;
  if not exists(select 1 from public.events where id=p_event and status in ('draft','published')) then raise exception 'Không tìm thấy sự kiện phù hợp.'; end if;
  update public.events set form_enabled=p_enabled,form_schema=p_fields,form_opens_at=p_opens_at,form_closes_at=p_closes_at,updated_at=now() where id=p_event;
  perform private.log_action('event.form_updated',p_event,jsonb_build_object('enabled',p_enabled,'field_count',jsonb_array_length(p_fields),'opens_at',p_opens_at,'closes_at',p_closes_at));
end;
$$;

create or replace function private.valid_forum_uploads(p_value jsonb,p_user uuid,p_event uuid) returns boolean language plpgsql stable security definer set search_path='' as $$
declare v_child jsonb; v_path text;
begin
  if jsonb_typeof(p_value)='object' then
    if p_value ? 'path' then
      v_path:=p_value->>'path';
      if v_path is null or split_part(v_path,'/',1)<>p_user::text or split_part(v_path,'/',2)<>p_event::text
        or not exists(select 1 from storage.objects where bucket_id in ('event-submission-files','forum-private') and name=v_path) then return false; end if;
    end if;
    for v_child in select value from jsonb_each(p_value) loop
      if not private.valid_forum_uploads(v_child,p_user,p_event) then return false; end if;
    end loop;
  elsif jsonb_typeof(p_value)='array' then
    for v_child in select value from jsonb_array_elements(p_value) loop
      if not private.valid_forum_uploads(v_child,p_user,p_event) then return false; end if;
    end loop;
  end if;
  return true;
end;
$$;

create or replace function public.submit_event_application(p_event uuid,p_answers jsonb) returns text language plpgsql security definer set search_path='' as $$
declare e public.events; v_code text; v_existing public.event_submissions; f jsonb; v_members jsonb; m jsonb;
begin
  select * into e from public.events where id=p_event for update;
  if not private.active_user() then raise exception 'Cần đăng nhập bằng tài khoản đã xác minh email để nộp hồ sơ.'; end if;
  if e.id is null or e.status<>'published' or not e.form_enabled or e.form_opens_at is null or e.form_closes_at is null or e.form_opens_at>now() or e.form_closes_at<=now() then raise exception 'Biểu mẫu chưa mở hoặc đã hết hạn.'; end if;
  if jsonb_typeof(p_answers)<>'object' then raise exception 'Câu trả lời không hợp lệ.'; end if;
  for f in select value from jsonb_array_elements(e.form_schema) loop
    if coalesce((f->>'required')::boolean,false) then
      if not (p_answers ? (f->>'id')) or p_answers->(f->>'id') is null or p_answers->(f->>'id')='null'::jsonb or p_answers->(f->>'id')='false'::jsonb
        or (jsonb_typeof(p_answers->(f->>'id'))='string' and length(trim(p_answers->>(f->>'id')))=0)
        or (case when jsonb_typeof(p_answers->(f->>'id'))='array' then jsonb_array_length(p_answers->(f->>'id'))=0 else false end) then
        raise exception 'Vui lòng hoàn thành các trường bắt buộc và xác nhận cam kết.';
      end if;
      if f->>'type'='file' and (jsonb_typeof(p_answers->(f->>'id'))<>'object' or not (p_answers->(f->>'id') ? 'path')) then raise exception 'Vui lòng tải lên tệp bắt buộc.'; end if;
    end if;
    if f->>'type'='team_members' then
      v_members:=p_answers->(f->>'id');
      if jsonb_typeof(v_members) is distinct from 'array' then raise exception 'Nhóm cần có từ 01 đến 03 sinh viên.'; end if;
      if jsonb_array_length(v_members) not between 1 and 3 then raise exception 'Nhóm cần có từ 01 đến 03 sinh viên.'; end if;
      if (select count(*) from jsonb_array_elements(v_members) member where member->>'presenter'='true')<>1 then raise exception 'Nhóm cần chọn đúng 01 đại diện trình bày.'; end if;
      for m in select value from jsonb_array_elements(v_members) loop
        if jsonb_typeof(m)<>'object' or coalesce(length(trim(m->>'name')),0)=0 or coalesce(length(trim(m->>'student_id')),0)=0
          or coalesce(length(trim(m->>'university')),0)=0 or coalesce(length(trim(m->>'email')),0)=0 or coalesce(length(trim(m->>'phone')),0)=0
          or jsonb_typeof(m->'portrait') is distinct from 'object' or not coalesce(m->'portrait' ? 'path',false) or jsonb_typeof(m->'student_card') is distinct from 'object' or not coalesce(m->'student_card' ? 'path',false) then raise exception 'Mỗi thành viên cần đủ thông tin, ảnh chân dung và thẻ sinh viên.'; end if;
      end loop;
    end if;
  end loop;
  if not private.valid_forum_uploads(p_answers,auth.uid(),p_event) then raise exception 'Tệp hồ sơ không hợp lệ hoặc không thuộc tài khoản của bạn.'; end if;
  select * into v_existing from public.event_submissions where event_id=p_event and user_id=auth.uid() for update;
  if v_existing.id is not null then
    update public.event_submissions set answers=p_answers,form_snapshot=e.form_schema,status='submitted',submitted_at=now(),updated_at=now() where id=v_existing.id returning anonymous_code into v_code;
    perform private.log_action('event.application_updated',v_existing.id,jsonb_build_object('event_id',p_event));
    return v_code;
  end if;
  v_code:='SVN26-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
  insert into public.event_submissions(event_id,user_id,anonymous_code,answers,form_snapshot) values(p_event,auth.uid(),v_code,p_answers,e.form_schema);
  perform private.log_action('event.application_submitted',p_event,jsonb_build_object('anonymous_code',v_code));
  return v_code;
end;
$$;

create or replace function public.admin_event_submissions(p_event uuid) returns table(id uuid,anonymous_code text,user_id uuid,answers jsonb,status text,submitted_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('admin') then raise exception 'Cần quyền admin và xác thực hai bước.'; end if;
  return query select s.id,s.anonymous_code,s.user_id,s.answers,s.status,s.submitted_at from public.event_submissions s where s.event_id=p_event order by s.submitted_at;
end;
$$;

create or replace function public.attach_content_document(p_type text,p_id uuid,p_path text,p_file_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if not private.has_role('admin') then raise exception 'Cần quyền admin và xác thực hai bước.'; end if;
  if split_part(p_path,'/',1)<>'content' or not exists(select 1 from storage.objects where bucket_id='public-content' and name=p_path) then raise exception 'Tệp công khai không hợp lệ.'; end if;
  if p_type='event' and exists(select 1 from public.events where id=p_id) then insert into public.event_documents(event_id,path,file_name) values(p_id,p_path,left(p_file_name,200)) returning id into v_id;
  elsif p_type='news' and exists(select 1 from public.news_posts where id=p_id) then insert into public.news_documents(post_id,path,file_name) values(p_id,p_path,left(p_file_name,200)) returning id into v_id;
  else raise exception 'Không tìm thấy nội dung.'; end if;
  perform private.log_action('content.document_attached',p_id,jsonb_build_object('type',p_type,'file_name',left(p_file_name,200)));
  return v_id;
end;
$$;

create or replace function public.attach_event_cover(p_event uuid,p_path text) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('admin') then raise exception 'Cần quyền admin và xác thực hai bước.'; end if;
  if split_part(p_path,'/',1)<>'content' or not exists(select 1 from storage.objects where bucket_id='public-content' and name=p_path) then raise exception 'Ảnh bìa không hợp lệ.'; end if;
  update public.events set cover_path=p_path,updated_at=now() where id=p_event;
  if not found then raise exception 'Không tìm thấy sự kiện.'; end if;
end;
$$;

create or replace function public.attach_news_cover(p_post uuid,p_path text) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('admin') then raise exception 'Cần quyền admin và xác thực hai bước.'; end if;
  if split_part(p_path,'/',1)<>'content' or not exists(select 1 from storage.objects where bucket_id='public-content' and name=p_path) then raise exception 'Ảnh bìa không hợp lệ.'; end if;
  update public.news_posts set cover_path=p_path,updated_at=now() where id=p_post;
  if not found then raise exception 'Không tìm thấy bài viết.'; end if;
end;
$$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('public-content','public-content',true,26214400,array['image/jpeg','image/png','image/webp','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict(id) do nothing;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('event-submission-files','event-submission-files',false,10485760,array['image/jpeg','image/png','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict(id) do nothing;
drop policy if exists trk_content_upload on storage.objects;
create policy trk_content_upload on storage.objects for insert to authenticated with check(bucket_id='public-content' and private.has_role('admin') and split_part(name,'/',1)='content');
drop policy if exists trk_content_update on storage.objects;
create policy trk_content_update on storage.objects for update to authenticated using(bucket_id='public-content' and private.has_role('admin')) with check(bucket_id='public-content' and private.has_role('admin'));
drop policy if exists trk_event_form_upload on storage.objects;
create policy trk_event_form_upload on storage.objects for insert to authenticated with check(bucket_id='event-submission-files' and private.active_user() and split_part(name,'/',1)=auth.uid()::text and exists(select 1 from public.events e where e.id::text=split_part(name,'/',2) and e.status='published' and e.form_enabled and e.form_opens_at<=now() and e.form_closes_at>now()));
drop policy if exists trk_event_form_private_read on storage.objects;
create policy trk_event_form_private_read on storage.objects for select to authenticated using(bucket_id='event-submission-files' and private.active_user() and (split_part(name,'/',1)=auth.uid()::text or private.has_role('admin')));

revoke all on function public.set_featured_content(text,uuid),public.save_news_post(uuid,jsonb),public.save_event_form(uuid,boolean,jsonb,timestamptz,timestamptz),public.submit_event_application(uuid,jsonb),public.admin_event_submissions(uuid),public.attach_content_document(text,uuid,text,text),public.attach_event_cover(uuid,text),public.attach_news_cover(uuid,text) from public,anon;
revoke all on function private.valid_forum_uploads(jsonb,uuid,uuid) from public,anon,authenticated;
grant execute on function public.set_featured_content(text,uuid),public.save_news_post(uuid,jsonb),public.save_event_form(uuid,boolean,jsonb,timestamptz,timestamptz),public.submit_event_application(uuid,jsonb),public.admin_event_submissions(uuid),public.attach_content_document(text,uuid,text,text),public.attach_event_cover(uuid,text),public.attach_news_cover(uuid,text) to authenticated;
commit;
