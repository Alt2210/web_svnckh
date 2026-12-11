-- Additive: no existing submissions, versions, files or deadlines are rewritten.
begin;
create table public.intake_admin_changes (
 id uuid primary key default gen_random_uuid(), source text not null check(source in ('event','forum')),
 submission_id uuid not null, actor_id uuid not null references public.profiles(id),
 note text not null, before_data jsonb not null, after_data jsonb not null,
 created_at timestamptz not null default now()
);
alter table public.intake_admin_changes enable row level security;
revoke all on public.intake_admin_changes from public,anon,authenticated;
grant select on public.intake_admin_changes to authenticated;
create policy intake_changes_admin_read on public.intake_admin_changes for select to authenticated
 using(private.active_user() and private.has_role('admin'));

create policy admin_event_evidence_upload on storage.objects for insert to authenticated with check(
 bucket_id='event-submission-files' and private.active_user() and private.has_role('admin')
 and split_part(name,'/',3)='admin' and split_part(name,'/',4)=auth.uid()::text
 and exists(select 1 from public.event_submissions s where s.user_id::text=split_part(name,'/',1) and s.event_id::text=split_part(name,'/',2))
);
create policy admin_forum_evidence_upload on storage.objects for insert to authenticated with check(
 bucket_id='forum-private' and private.active_user() and private.has_role('admin')
 and split_part(name,'/',3)='admin' and split_part(name,'/',4)=auth.uid()::text
 and exists(select 1 from public.forum_applications a where a.owner_id::text=split_part(name,'/',1) and a.id::text=split_part(name,'/',2))
);

create function public.admin_edit_intake(p_source text,p_id uuid,p_expected_updated_at timestamptz,p_answers jsonb,p_documents jsonb,p_note text)
returns void language plpgsql security definer set search_path='' as $$
declare s public.event_submissions; a public.forum_applications; before_row jsonb; after_row jsonb;
 f jsonb; d jsonb; member jsonb; members jsonb; v_payload jsonb; identity text; presenter jsonb; documents_before jsonb;
begin
 if not private.active_user() or not private.has_role('admin') then raise exception 'Chỉ Admin đã xác minh đang hoạt động được sửa hồ sơ.'; end if;
 if length(trim(coalesce(p_note,''))) not between 5 and 2000 then raise exception 'Ghi lý do chỉnh sửa từ 5 đến 2000 ký tự.'; end if;
 if jsonb_typeof(p_answers) is distinct from 'object' or pg_column_size(p_answers)>1048576 or jsonb_typeof(p_documents) is distinct from 'array' then raise exception 'Thông tin chỉnh sửa không hợp lệ.'; end if;
 if p_source='event' then
  select * into s from public.event_submissions where id=p_id for update;
  if s.id is null then raise exception 'Không tìm thấy hồ sơ.'; end if;
  if p_expected_updated_at is null or s.updated_at<>p_expected_updated_at then raise exception 'Hồ sơ đã thay đổi. Tải lại hồ sơ trước khi sửa để không ghi đè dữ liệu.'; end if;
  for f in select value from jsonb_array_elements(s.form_snapshot) loop
   if f->>'type'='consent' and (p_answers->(f->>'id')) is distinct from (s.answers->(f->>'id')) then raise exception 'Admin không xác nhận cam kết thay người nộp.'; end if;
  end loop;
  if exists(select 1 from jsonb_each(s.answers) kv where kv.key in ('research_confirmed','unpublished_confirmed','participation_pledge','rules_confirmed','privacy_confirmed') and kv.value is distinct from p_answers->kv.key) then raise exception 'Admin không xác nhận cam kết thay người nộp.'; end if;
  if not private.valid_forum_uploads(p_answers,s.user_id,s.event_id) then raise exception 'Tệp không thuộc hồ sơ hoặc chưa tải lên.'; end if;
  for f in select value from jsonb_array_elements(s.form_snapshot) where value->>'type'='team_members' loop
   members:=p_answers->(f->>'id');
   if jsonb_typeof(members) is distinct from 'array' or jsonb_array_length(members) not between 1 and 3 then raise exception 'Nhóm cần từ 1 đến 3 sinh viên.'; end if;
   if (select count(*) from jsonb_array_elements(members) m where m->>'presenter'='true')<>1 then raise exception 'Chọn đúng một đại diện trình bày.'; end if;
  end loop;
  before_row:=to_jsonb(s);
  update public.event_submissions set answers=s.answers||p_answers,updated_at=clock_timestamp() where id=p_id returning to_jsonb(event_submissions.*) into after_row;
 elsif p_source='forum' then
  select * into a from public.forum_applications where id=p_id for update;
  if a.id is null or a.submitted_at is null then raise exception 'Không tìm thấy hồ sơ đã nộp.'; end if;
  if p_expected_updated_at is null or a.updated_at<>p_expected_updated_at then raise exception 'Hồ sơ đã thay đổi. Tải lại hồ sơ trước khi sửa để không ghi đè dữ liệu.'; end if;
  if p_answers->'research_confirmed' is distinct from a.payload->'research_confirmed' or p_answers->'unpublished_confirmed' is distinct from a.payload->'unpublished_confirmed'
   or p_answers->'participation_pledge' is distinct from a.payload->'attendance_confirmed' or p_answers->'rules_confirmed' is distinct from a.payload->'rules_confirmed'
   or p_answers->'privacy_confirmed' is distinct from a.payload->'privacy_confirmed' then raise exception 'Admin không xác nhận cam kết thay người nộp.'; end if;
  members:=p_answers->'team_members';
  if jsonb_typeof(members) is distinct from 'array' or jsonb_array_length(members) not between 1 and 3 then raise exception 'Nhóm cần từ 1 đến 3 sinh viên.'; end if;
  if (select count(*) from jsonb_array_elements(members) m where m->>'presenter'='true')<>1 then raise exception 'Chọn đúng một đại diện trình bày.'; end if;
  select m into presenter from jsonb_array_elements(members) m where m->>'presenter'='true';
  identity:=lower(trim(presenter->>'university'))||':'||lower(trim(presenter->>'student_id'));
  insert into public.forum_presenters(identity_key,application_id) values('student:'||identity,p_id),('email:'||lower(trim(presenter->>'email')),p_id) on conflict(identity_key) do nothing;
  if (select count(*) from public.forum_presenters where application_id=p_id and identity_key in ('student:'||identity,'email:'||lower(trim(presenter->>'email'))))<>2 then raise exception 'Đại diện đã trình bày ở hồ sơ khác.'; end if;
  delete from public.forum_presenters where application_id=p_id and identity_key not in ('student:'||identity,'email:'||lower(trim(presenter->>'email')));
  select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into documents_before from public.forum_documents x where application_id=p_id;
  before_row:=to_jsonb(a)||jsonb_build_object('documents',documents_before);
  for d in select value from jsonb_array_elements(p_documents) loop
   if coalesce(d->>'kind','') not in ('abstract','supervisor','portrait','student_card') or length(coalesce(d->>'name','')) not between 1 and 200
    or split_part(d->>'path','/',1)<>a.owner_id::text or split_part(d->>'path','/',2)<>a.id::text
    or split_part(d->>'path','/',3)<>'admin' or split_part(d->>'path','/',4)<>auth.uid()::text
    or not exists(select 1 from storage.objects where bucket_id='forum-private' and name=d->>'path') then raise exception 'Tệp bổ sung không hợp lệ.'; end if;
   if d->>'kind' in ('portrait','student_card') and not exists(select 1 from jsonb_array_elements(members) m where m->>'id'=d->>'member_id') then raise exception 'Không tìm thấy thành viên của tệp bổ sung.'; end if;
   if d->>'kind' in ('abstract','supervisor') and lower(d->>'path') not like '%.pdf' then raise exception 'Tóm tắt và xác nhận cần là PDF.'; end if;
   insert into public.forum_documents(application_id,kind,member_id,path,file_name) values(p_id,d->>'kind',coalesce(d->>'member_id',''),d->>'path',d->>'name') on conflict(path) do nothing;
  end loop;
  select jsonb_agg(m-'portrait'-'student_card') into members from jsonb_array_elements(members) m;
  v_payload:=a.payload||jsonb_build_object('title',p_answers->>'project_title','field',p_answers->>'research_field','summary',p_answers->>'research_summary','questions',to_jsonb(regexp_split_to_array(coalesce(p_answers->>'council_questions',''),E'\n')),'members',members);
  update public.forum_applications set payload=v_payload,updated_at=clock_timestamp() where id=p_id returning to_jsonb(forum_applications.*) into after_row;
  after_row:=after_row||jsonb_build_object('documents',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) from public.forum_documents x where application_id=p_id));
 else raise exception 'Nguồn hồ sơ không hợp lệ.';
 end if;
 insert into public.intake_admin_changes(source,submission_id,actor_id,note,before_data,after_data) values(p_source,p_id,auth.uid(),trim(p_note),before_row,after_row);
 perform private.log_action('intake.admin_edited',p_id,jsonb_build_object('source',p_source,'note',trim(p_note)));
end;
$$;
revoke all on function public.admin_edit_intake(text,uuid,timestamptz,jsonb,jsonb,text) from public,anon;
grant execute on function public.admin_edit_intake(text,uuid,timestamptz,jsonb,jsonb,text) to authenticated;
notify pgrst,'reload schema';
commit;
