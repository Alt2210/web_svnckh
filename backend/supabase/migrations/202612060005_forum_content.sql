-- Additive migration. Run once AFTER 004, only after a verified database + Storage backup.
-- Does not update/delete existing rows, files, roles, functions or migration history.
begin;
create table public.forum_settings (
  id text primary key check(id='2026'), opens_at timestamptz not null, closes_at timestamptz not null,
  accepting boolean not null default true, check(closes_at>opens_at)
);
-- Exclusive upper bound: the entire 10 December in Vietnam is included.
insert into public.forum_settings values('2026','2026-12-03T00:00:00+07:00','2026-12-11T00:00:00+07:00',true);
create sequence public.forum_code_seq;
create table public.forum_applications (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id),
  code text not null unique default ('DD26-'||lpad(nextval('public.forum_code_seq')::text,5,'0')),
  status text not null default 'draft' check(status in ('draft','submitted','need_revision','resubmitted','eligible','selected','reserve','rejected')),
  payload jsonb not null default '{}', version integer not null default 0,
  revision_count integer not null default 0 check(revision_count between 0 and 1), revision_deadline timestamptz,
  note text not null default '', anonymous_checked boolean not null default false,
  council_score numeric check(council_score between 1 and 5),
  response text not null default '' check(response in ('','accepted','declined')),
  submitted_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.forum_documents (
  id uuid primary key default gen_random_uuid(), application_id uuid not null references public.forum_applications(id),
  kind text not null check(kind in ('abstract','supervisor','portrait','student_card')), member_id text not null default '',
  path text not null unique, file_name text not null, created_at timestamptz not null default now()
);
create table public.forum_versions (
  id uuid primary key default gen_random_uuid(), application_id uuid not null references public.forum_applications(id),
  version integer not null, snapshot jsonb not null, created_at timestamptz not null default now(), unique(application_id,version)
);
create table public.forum_history (
  id uuid primary key default gen_random_uuid(), application_id uuid not null references public.forum_applications(id),
  status text not null, note text not null, created_at timestamptz not null default now()
);
-- Presenter reservations are separate from membership: non-presenters may join other projects.
create table public.forum_presenters (
  identity_key text primary key, application_id uuid not null references public.forum_applications(id)
);
create table public.forum_reviews (
  id uuid primary key default gen_random_uuid(), application_id uuid not null references public.forum_applications(id),
  reviewer text not null, university text not null, scores integer[] not null,
  comment text not null, total numeric not null, created_at timestamptz not null default now(), unique(application_id,reviewer)
);
create function private.forum_owner(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
  select private.active_user() and exists(select 1 from public.forum_applications where id=p_id and owner_id=auth.uid());
$$;
create function private.forum_read(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
  select private.forum_owner(p_id) or private.has_role('admin');
$$;
create function private.forum_editable(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
  select private.forum_owner(p_id) and exists(select 1 from public.forum_applications where id=p_id and
    (status='draft' or (status='need_revision' and revision_deadline>now())));
$$;
alter table public.forum_settings enable row level security;
alter table public.forum_applications enable row level security;
alter table public.forum_documents enable row level security;
alter table public.forum_versions enable row level security;
alter table public.forum_history enable row level security;
alter table public.forum_presenters enable row level security;
alter table public.forum_reviews enable row level security;
create policy forum_settings_read on public.forum_settings for select to anon,authenticated using(true);
create policy forum_apps_read on public.forum_applications for select to authenticated using(private.forum_read(id));
create policy forum_docs_read on public.forum_documents for select to authenticated using(private.forum_read(application_id));
create policy forum_versions_read on public.forum_versions for select to authenticated using(private.forum_read(application_id));
create policy forum_history_read on public.forum_history for select to authenticated using(private.forum_read(application_id));
create policy forum_reviews_read on public.forum_reviews for select to authenticated using(private.has_role('admin'));
revoke all on public.forum_settings,public.forum_applications,public.forum_documents,public.forum_versions,public.forum_history,public.forum_presenters,public.forum_reviews from public,anon,authenticated;
grant select on public.forum_settings to anon,authenticated;
grant select on public.forum_applications,public.forum_documents,public.forum_versions,public.forum_history,public.forum_reviews to authenticated;

create function public.save_forum_application(p_id uuid,p_payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if not private.active_user() then raise exception 'Vui lòng xác minh email.'; end if;
  if jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>60000 then raise exception 'Thông tin hồ sơ không hợp lệ.'; end if;
  if p_id is null then
    if not exists(select 1 from public.forum_settings where accepting and opens_at<=now() and closes_at>now()) then raise exception 'Đã đóng cổng nhận hồ sơ mới.'; end if;
    insert into public.forum_applications(owner_id,payload) values(auth.uid(),p_payload) returning id into v_id;
  else
    perform 1 from public.forum_applications where id=p_id for update;
    if not private.forum_editable(p_id) then raise exception 'Không được sửa hồ sơ hoặc đã hết hạn bổ sung.'; end if;
    update public.forum_applications set payload=p_payload,updated_at=now() where id=p_id;
    v_id:=p_id;
  end if;
  return v_id;
end;
$$;
create function public.attach_forum_document(p_application uuid,p_kind text,p_member text,p_path text,p_name text) returns void language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.forum_applications where id=p_application for update;
  if not private.forum_editable(p_application) then raise exception 'Hồ sơ không còn được chỉnh sửa.'; end if;
  if split_part(p_path,'/',1)<>p_application::text or split_part(p_path,'/',2)<>auth.uid()::text
    or not exists(select 1 from storage.objects where bucket_id='forum-private' and name=p_path) then raise exception 'Tệp không hợp lệ.'; end if;
  if p_kind in ('portrait','student_card') and not exists(select 1 from public.forum_applications a,jsonb_array_elements(a.payload->'members') m where a.id=p_application and m->>'id'=p_member) then raise exception 'Thành viên không thuộc hồ sơ.'; end if;
  if p_kind in ('abstract','supervisor') and p_member<>'' then raise exception 'Loại tệp không hợp lệ.'; end if;
  if p_kind in ('abstract','supervisor') and lower(p_path) not like '%.pdf' then raise exception 'Vui lòng nộp PDF.'; end if;
  if p_kind in ('portrait','student_card') and lower(p_path) !~ '\.(jpg|jpeg|png|webp)$' then raise exception 'Minh chứng sinh viên cần tệp ảnh.'; end if;
  insert into public.forum_documents(application_id,kind,member_id,path,file_name) values(p_application,p_kind,p_member,p_path,left(p_name,200));
end;
$$;
create function public.submit_forum_application(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare a public.forum_applications; m jsonb; n integer; presenter jsonb; ident text;
begin
  select * into a from public.forum_applications where id=p_id for update;
  if not private.forum_editable(p_id) then raise exception 'Không được nộp hồ sơ hoặc đã hết hạn bổ sung.'; end if;
  if a.status='draft' and not exists(select 1 from public.forum_settings where accepting and opens_at<=now() and closes_at>now()) then raise exception 'Đã đóng cổng nhận hồ sơ mới.'; end if;
  if length(trim(coalesce(a.payload->>'title','')))<5 or length(trim(coalesce(a.payload->>'field','')))<3
    or jsonb_typeof(a.payload->'questions') is distinct from 'array' or jsonb_array_length(a.payload->'questions') not between 2 and 3
    or exists(select 1 from jsonb_array_elements_text(a.payload->'questions') q where length(trim(q))<5)
    or a.payload->>'research_confirmed' is distinct from 'true' or a.payload->>'unpublished_confirmed' is distinct from 'true'
    or a.payload->>'attendance_confirmed' is distinct from 'true' or a.payload->>'rules_confirmed' is distinct from 'true'
    or a.payload->>'privacy_confirmed' is distinct from 'true' then raise exception 'Thiếu đề tài, 2–3 câu hỏi hoặc các cam kết bắt buộc.'; end if;
  if a.payload->>'field' not in ('Trí tuệ nhân tạo và học máy','Xử lý ngôn ngữ tự nhiên','Thị giác máy tính','Khoa học dữ liệu','Robot và hệ thống tự hành','Mạng và truyền thông','An toàn thông tin','Hệ thống và kỹ thuật phần mềm','Liên ngành ứng dụng') then raise exception 'Chọn lĩnh vực nghiên cứu thuộc phạm vi Diễn đàn.'; end if;
  if jsonb_typeof(a.payload->'members') is distinct from 'array' then raise exception 'Cần từ 1 đến 3 sinh viên.'; end if;
  n:=jsonb_array_length(a.payload->'members');
  if n not between 1 and 3 or (select count(distinct x->>'id') from jsonb_array_elements(a.payload->'members') x)<>n then raise exception 'Cần từ 1 đến 3 sinh viên khác nhau.'; end if;
  if (select count(distinct lower(trim(x->>'email'))) from jsonb_array_elements(a.payload->'members') x)<>n
    or (select count(distinct (lower(trim(x->>'university'))||':'||lower(trim(x->>'student_id')))) from jsonb_array_elements(a.payload->'members') x)<>n then raise exception 'Thông tin sinh viên bị trùng trong nhóm.'; end if;
  if (select count(*) from jsonb_array_elements(a.payload->'members') x where x->>'presenter'='true')<>1 then raise exception 'Chọn đúng một người trình bày.'; end if;
  for m in select * from jsonb_array_elements(a.payload->'members') loop
    if length(trim(coalesce(m->>'name','')))<2 or length(trim(coalesce(m->>'university','')))<3 or length(trim(coalesce(m->>'major','')))<2
      or length(trim(coalesce(m->>'year','')))<1 or coalesce(m->>'email','') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
      or length(trim(coalesce(m->>'student_id','')))<2 then raise exception 'Thiếu thông tin sinh viên, trường, ngành, năm học, email hoặc mã sinh viên.'; end if;
    if not exists(select 1 from public.forum_documents where application_id=p_id and kind='portrait' and member_id=m->>'id')
      or not exists(select 1 from public.forum_documents where application_id=p_id and kind='student_card' and member_id=m->>'id') then raise exception 'Mỗi sinh viên cần ảnh chân dung và thẻ sinh viên.'; end if;
    if m->>'presenter'='true' then presenter:=m; end if;
  end loop;
  if not exists(select 1 from public.forum_documents where application_id=p_id and kind='abstract') or not exists(select 1 from public.forum_documents where application_id=p_id and kind='supervisor') then raise exception 'Thiếu tóm tắt mở rộng hoặc xác nhận giảng viên.'; end if;
  -- Both student identifier + school and email are reserved to detect common duplicates.
  ident:=lower(trim(presenter->>'university'))||':'||lower(trim(presenter->>'student_id'));
  if exists(select 1 from public.forum_applications f,jsonb_array_elements(f.payload->'members') x where f.id<>p_id and f.status<>'draft' and x->>'presenter'='true' and lower(trim(x->>'email'))=lower(trim(presenter->>'email'))) then raise exception 'Sinh viên này đã đại diện trình bày ở hồ sơ khác.'; end if;
  insert into public.forum_presenters(identity_key,application_id) values('student:'||ident,p_id),('email:'||lower(trim(presenter->>'email')),p_id) on conflict(identity_key) do nothing;
  if (select count(*) from public.forum_presenters where application_id=p_id and identity_key in ('student:'||ident,'email:'||lower(trim(presenter->>'email'))))<>2 then raise exception 'Sinh viên này đã đại diện trình bày ở hồ sơ khác.'; end if;
  delete from public.forum_presenters where application_id=p_id and identity_key not in ('student:'||ident,'email:'||lower(trim(presenter->>'email')));
  update public.forum_applications set status=case when a.status='draft' then 'submitted' else 'resubmitted' end,version=version+1,submitted_at=coalesce(submitted_at,now()),anonymous_checked=false,updated_at=now() where id=p_id returning * into a;
  insert into public.forum_versions(application_id,version,snapshot) values(p_id,a.version,jsonb_build_object('payload',a.payload,'documents',(select jsonb_agg(to_jsonb(d) order by created_at) from public.forum_documents d where application_id=p_id),'consent_version','the-le-2026-v1','consented_at',now()));
  insert into public.forum_history(application_id,status,note) values(p_id,a.status,'Đã tiếp nhận hồ sơ.');
  perform private.log_action('forum.submitted',p_id,jsonb_build_object('version',a.version));
exception when unique_violation then raise exception 'Sinh viên này đã đại diện trình bày ở hồ sơ khác.';
end;
$$;
create function public.review_forum_application(p_id uuid,p_status text,p_note text,p_anonymous boolean default false) returns void language plpgsql security definer set search_path='' as $$
declare a public.forum_applications; result_note text;
begin
  if not private.has_role('admin') then raise exception 'Cần quyền BTC được giao (admin).'; end if;
  -- Serialise selection so parallel approvals cannot select more than twenty groups.
  perform 1 from public.forum_settings where id='2026' for update;
  select * into a from public.forum_applications where id=p_id for update;
  if a.id is null or a.owner_id=auth.uid() or a.status in ('draft','need_revision') then raise exception 'Không được xử lý hồ sơ này hoặc tự xét hồ sơ.'; end if;
  if length(trim(coalesce(p_note,'')))<5 or p_status not in ('need_revision','eligible','selected','reserve','rejected') then raise exception 'Cần trạng thái và nhận xét hợp lệ.'; end if;
  if p_status='need_revision' and (a.revision_count>=1 or a.status not in ('submitted','resubmitted')) then raise exception 'Chỉ được yêu cầu bổ sung một lần khi rà soát.'; end if;
  if p_status in ('eligible','selected','reserve') and not p_anonymous then raise exception 'Cần kiểm tra đủ hồ sơ và ẩn danh.'; end if;
  if p_status in ('selected','reserve') and a.status not in ('eligible','selected','reserve') then raise exception 'Hồ sơ cần hợp lệ trước khi xét chọn.'; end if;
  if p_status in ('selected','reserve') and (select count(*) from public.forum_reviews where application_id=p_id)<2 then raise exception 'Cần hai phiếu phản biện độc lập trước khi Hội đồng xét chọn.'; end if;
  if p_status in ('selected','reserve') and (select count(*) from public.forum_reviews where application_id=p_id)=2
    and (select max(total)-min(total) from public.forum_reviews where application_id=p_id)>1.0 then raise exception 'Hai điểm lệch quá 1,0; cần phiếu phản biện thứ ba.'; end if;
  if p_status='selected' and a.status<>'selected' and (select count(*) from public.forum_applications where status='selected')>=20 then raise exception 'Đã đủ tối đa 20 nhóm.'; end if;
  result_note:=trim(p_note);
  if p_status in ('selected','reserve','rejected') then
    result_note:=result_note||coalesce((select E'\n\n'||string_agg('Nhận xét phản biện: '||comment,E'\n\n' order by created_at) from public.forum_reviews where application_id=p_id),'');
  end if;
  update public.forum_applications set status=p_status,note=result_note,anonymous_checked=p_anonymous,
    revision_count=revision_count+case when p_status='need_revision' then 1 else 0 end,
    revision_deadline=case when p_status='need_revision' then now()+interval '24 hours' else revision_deadline end,updated_at=now() where id=p_id;
  insert into public.forum_history(application_id,status,note) values(p_id,p_status,p_note);
  perform private.log_action('forum.reviewed',p_id,jsonb_build_object('status',p_status));
end;
$$;
create function public.record_forum_review(p_id uuid,p_reviewer text,p_university text,p_scores integer[],p_comment text,p_no_conflict boolean) returns void language plpgsql security definer set search_path='' as $$
declare a public.forum_applications;
begin
  if not private.has_role('admin') then raise exception 'Cần quyền BTC.'; end if;
  select * into a from public.forum_applications where id=p_id for update;
  if a.owner_id=auth.uid() or a.status<>'eligible' or not a.anonymous_checked then raise exception 'Hồ sơ chưa đủ điều kiện chấm.'; end if;
  if not coalesce(p_no_conflict,false) or length(trim(p_reviewer))<3 or length(trim(p_university))<3 or exists(select 1 from jsonb_array_elements(a.payload->'members') m where lower(trim(m->>'university'))=lower(trim(p_university))) then raise exception 'Phản biện phải khác trường và không hướng dẫn nhóm.'; end if;
  if cardinality(p_scores) is distinct from 5 or array_ndims(p_scores) is distinct from 1 or array_lower(p_scores,1) is distinct from 1 or exists(select 1 from unnest(p_scores) s where s is null or s<1 or s>5) or length(trim(coalesce(p_comment,'')))<5 then raise exception 'Cần năm điểm 1–5 và nhận xét.'; end if;
  if (select count(*) from public.forum_reviews where application_id=p_id)>=3 then raise exception 'Đã có ba phiếu; không ghi đè phiếu cũ.'; end if;
  insert into public.forum_reviews(application_id,reviewer,university,scores,comment,total) values(p_id,trim(p_reviewer),trim(p_university),p_scores,p_comment,p_scores[1]*0.25+p_scores[2]*0.25+p_scores[3]*0.20+p_scores[4]*0.15+p_scores[5]*0.15);
  update public.forum_applications set council_score=null where id=p_id;
  perform private.log_action('forum.review_recorded',p_id);
end;
$$;
create function public.respond_forum_invitation(p_id uuid,p_response text) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.forum_owner(p_id) or p_response not in ('accepted','declined') then raise exception 'Không có quyền xác nhận.'; end if;
  update public.forum_applications set response=p_response where id=p_id and status='selected';
  if not found then raise exception 'Chỉ nhóm được lựa chọn được xác nhận.'; end if;
  insert into public.forum_history(application_id,status,note) values(p_id,p_response,case when p_response='accepted' then 'Nhóm xác nhận tham dự.' else 'Nhóm từ chối tham dự; BTC xem xét thay thế.' end);
end;
$$;
create function public.configure_forum(p_accepting boolean) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('admin') then raise exception 'Cần quyền admin.'; end if;
  update public.forum_settings set accepting=p_accepting where id='2026';
  perform private.log_action('forum.intake_toggled',null,jsonb_build_object('accepting',p_accepting));
end;
$$;
create function public.record_forum_council_score(p_id uuid,p_score numeric,p_note text) returns void language plpgsql security definer set search_path='' as $$
declare a public.forum_applications;
begin
 if not private.has_role('admin') then raise exception 'Cần quyền BTC.'; end if;
 select * into a from public.forum_applications where id=p_id for update;
 if a.id is null or a.owner_id=auth.uid() or a.status<>'eligible' or p_score is null or p_score not between 1 and 5 or length(trim(coalesce(p_note,'')))<5 then raise exception 'Cần hồ sơ hợp lệ, điểm 1–5 và căn cứ Hội đồng.'; end if;
 if (select count(*) from public.forum_reviews where application_id=p_id)<2 or ((select count(*) from public.forum_reviews where application_id=p_id)=2 and (select max(total)-min(total) from public.forum_reviews where application_id=p_id)>1) then raise exception 'Cần đủ phiếu phản biện theo Thể lệ.'; end if;
 update public.forum_applications set council_score=p_score where id=p_id;
 insert into public.forum_history(application_id,status,note) values(p_id,'council_scored',p_note);
 perform private.log_action('forum.council_score',p_id,jsonb_build_object('score',p_score,'basis',p_note));
end;
$$;
create function public.forum_ranking(p_page integer default 0) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not private.has_role('admin') then raise exception 'Cần quyền BTC.'; end if;
 select coalesce(jsonb_agg(to_jsonb(r) order by coalesce(r.council_score,r.two_review_average) desc nulls last,r.code),'[]'::jsonb) into result from (
 select a.id,a.code,a.payload->>'title' as title,a.status,a.council_score,
 count(v.id)::integer as review_count,round(min(v.total),2) as min_score,round(max(v.total),2) as max_score,
 case when count(v.id)=2 and max(v.total)-min(v.total)<=1 then round(avg(v.total),2) else null end as two_review_average
 from public.forum_applications a left join public.forum_reviews v on v.application_id=a.id
 where a.status in ('eligible','selected','reserve','rejected') group by a.id
 order by coalesce(a.council_score,case when count(v.id)=2 and max(v.total)-min(v.total)<=1 then round(avg(v.total),2) else null end) desc nulls last,a.code
 limit 25 offset greatest(0,least(coalesce(p_page,0),100000))*25
 ) r; return result;
end;
$$;
create function public.log_forum_export(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('admin') or not exists(select 1 from public.forum_applications where id=p_id and anonymous_checked and status in ('eligible','selected','reserve','rejected')) then raise exception 'Cần rà soát ẩn danh trước khi xuất.'; end if;
  perform private.log_action('forum.anonymous_export',p_id,(select jsonb_build_object('version',version,'code',code) from public.forum_applications where id=p_id));
end;
$$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('forum-private','forum-private',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp']);
create policy forum_upload on storage.objects for insert to authenticated with check(bucket_id='forum-private' and split_part(name,'/',2)=auth.uid()::text and private.forum_editable(split_part(name,'/',1)::uuid));
create policy forum_download on storage.objects for select to authenticated using(bucket_id='forum-private' and exists(select 1 from public.forum_documents d where d.path=name and private.forum_read(d.application_id)));
revoke all on function private.forum_owner(uuid),private.forum_read(uuid),private.forum_editable(uuid) from public,anon;
grant execute on function private.forum_owner(uuid),private.forum_read(uuid),private.forum_editable(uuid) to authenticated;
revoke all on function public.save_forum_application(uuid,jsonb),public.attach_forum_document(uuid,text,text,text,text),public.submit_forum_application(uuid),public.review_forum_application(uuid,text,text,boolean),public.record_forum_review(uuid,text,text,integer[],text,boolean),public.respond_forum_invitation(uuid,text),public.configure_forum(boolean),public.log_forum_export(uuid),public.record_forum_council_score(uuid,numeric,text),public.forum_ranking(integer) from public,anon;
grant execute on function public.save_forum_application(uuid,jsonb),public.attach_forum_document(uuid,text,text,text,text),public.submit_forum_application(uuid),public.review_forum_application(uuid,text,text,boolean),public.record_forum_review(uuid,text,text,integer[],text,boolean),public.respond_forum_invitation(uuid,text),public.configure_forum(boolean),public.log_forum_export(uuid),public.record_forum_council_score(uuid,numeric,text),public.forum_ranking(integer) to authenticated;

-- Editorial content is stored in new tables; legacy events and static assets remain intact.
create table public.network_articles (
  id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('news','event')),
  title text not null check(length(title) between 5 and 180), summary text not null default '', body text not null,
  slug text unique check(slug is null or (length(slug)<=180 and slug ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$')),published_at timestamptz,
  published boolean not null default false, pinned boolean not null default false,
  author_id uuid not null references public.profiles(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.article_files (
  id uuid primary key default gen_random_uuid(), article_id uuid not null references public.network_articles(id),
  kind text not null check(kind in ('cover','image','attachment')), path text not null unique, file_name text not null,created_at timestamptz not null default now()
);
create function private.content_admin() returns boolean language sql stable security definer set search_path='' as $$select private.has_role('admin')$$;
alter table public.network_articles enable row level security;
alter table public.article_files enable row level security;
create policy articles_read on public.network_articles for select to anon,authenticated using(published or private.content_admin());
create policy article_files_read on public.article_files for select to anon,authenticated using(exists(select 1 from public.network_articles a where a.id=article_id and (a.published or private.content_admin())));
revoke all on public.network_articles,public.article_files from public,anon,authenticated;
grant select on public.network_articles,public.article_files to anon,authenticated;
-- A new boolean helper supports public article policies without granting any legacy function.
grant usage on schema private to anon;
revoke all on function private.content_admin() from public;
grant execute on function private.content_admin() to anon,authenticated;
create function public.save_network_article(p_id uuid,p_payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if not private.has_role('admin') then raise exception 'Cần quyền biên tập viên được giao (admin).'; end if;
  if length(coalesce(p_payload->>'body','')) not between 20 and 100000 or length(coalesce(p_payload->>'summary',''))>1000 then raise exception 'Nội dung cần từ 20 đến 100.000 ký tự.'; end if;
  if p_id is null then
    insert into public.network_articles(kind,title,summary,body,published,pinned,author_id,slug,published_at) values(p_payload->>'kind',trim(p_payload->>'title'),p_payload->>'summary',p_payload->>'body',coalesce((p_payload->>'published')::boolean,false),coalesce((p_payload->>'pinned')::boolean,false),auth.uid(),nullif(trim(p_payload->>'slug'),''),case when p_payload->>'published'='true' then now() else null end) returning id into v_id;
  else
    update public.network_articles set kind=p_payload->>'kind',title=trim(p_payload->>'title'),summary=p_payload->>'summary',body=p_payload->>'body',published=(p_payload->>'published')::boolean,pinned=(p_payload->>'pinned')::boolean,slug=nullif(trim(p_payload->>'slug'),''),published_at=case when p_payload->>'published'='true' then coalesce(published_at,now()) else published_at end,updated_at=now() where id=p_id returning id into v_id;
    if v_id is null then raise exception 'Không tìm thấy bài viết.'; end if;
  end if;
  perform private.log_action('article.saved',v_id); return v_id;
exception when unique_violation then raise exception 'Đường dẫn bài viết đã tồn tại; vui lòng chọn đường dẫn khác.';
end;
$$;
create function public.attach_article_file(p_id uuid,p_kind text,p_path text,p_name text) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('admin') or not exists(select 1 from public.network_articles where id=p_id) then raise exception 'Cần quyền admin.'; end if;
  if split_part(p_path,'/',1)<>p_id::text or not exists(select 1 from storage.objects where bucket_id='article-files' and name=p_path) then raise exception 'Tệp không hợp lệ.'; end if;
  insert into public.article_files(article_id,kind,path,file_name) values(p_id,p_kind,p_path,left(p_name,200));
end;
$$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('article-files','article-files',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp']);
create policy article_upload on storage.objects for insert to authenticated with check(bucket_id='article-files' and private.has_role('admin') and exists(select 1 from public.network_articles where id::text=split_part(name,'/',1)));
create policy article_download on storage.objects for select to anon,authenticated using(bucket_id='article-files' and exists(select 1 from public.article_files f join public.network_articles a on a.id=f.article_id where f.path=name and (a.published or private.content_admin())));
grant select on storage.objects to anon;
revoke all on function public.save_network_article(uuid,jsonb),public.attach_article_file(uuid,text,text,text) from public,anon;
grant execute on function public.save_network_article(uuid,jsonb),public.attach_article_file(uuid,text,text,text) to authenticated;
commit;
