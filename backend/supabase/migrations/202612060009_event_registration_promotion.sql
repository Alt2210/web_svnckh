-- Additive integration on top of the TRK95 event forms and the existing registrations.
begin;
alter table public.events add column if not exists is_pinned boolean not null default false;

create or replace function public.set_event_promotion(p_event uuid,p_pinned boolean,p_featured boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('admin') then raise exception 'Cần quyền quản trị.'; end if;
  -- Serialize all featured changes across events and news, including the older RPC.
  perform pg_advisory_xact_lock(20261206);
  if not exists(select 1 from public.events where id=p_event and status='published') then raise exception 'Chỉ ghim hoặc làm nổi bật sự kiện đã công bố.'; end if;
  if p_featured then
    update public.events set is_featured=false where is_featured and id<>p_event;
    update public.news_posts set is_featured=false where is_featured;
  end if;
  update public.events set is_pinned=p_pinned,is_featured=p_featured,updated_at=now() where id=p_event;
  perform private.log_action('event.promotion',p_event,jsonb_build_object('pinned',p_pinned,'featured',p_featured));
end;
$$;

create or replace function public.set_featured_content(p_type text,p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.has_role('admin') then raise exception 'Cần quyền quản trị.'; end if;
  perform pg_advisory_xact_lock(20261206);
  if p_type='event' then
    if not exists(select 1 from public.events where id=p_id and status='published') then raise exception 'Sự kiện chưa được công bố.'; end if;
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

create or replace function public.register_event(p_event uuid) returns text language plpgsql security definer set search_path='' as $$
declare e public.events; r public.event_registrations; v_status text;
begin
  select * into e from public.events where id=p_event for update;
  if not private.active_user() then raise exception 'Cần đăng nhập và xác minh email để đăng ký.'; end if;
  if e.id is null or e.status<>'published' or not e.registration_enabled or e.registration_opens_at>now() or e.registration_closes_at<=now() or e.starts_at<=now() then raise exception 'Hoạt động chưa mở hoặc đã đóng đăng ký.'; end if;
  if e.form_enabled and not exists(select 1 from public.event_submissions s where s.event_id=p_event and s.user_id=auth.uid() and s.status='submitted') then raise exception 'Hãy hoàn thành form đăng ký của sự kiện trước.'; end if;
  select * into r from public.event_registrations where event_id=p_event and user_id=auth.uid();
  if r.status in ('registered','waitlisted','attended') then return r.status; end if;
  perform private.promote_event_waitlist(p_event);
  v_status:=case when (select count(*) from public.event_registrations where event_id=p_event and status in ('registered','attended'))<e.capacity then 'registered' else 'waitlisted' end;
  insert into public.event_registrations(event_id,user_id,status) values(p_event,auth.uid(),v_status)
    on conflict(event_id,user_id) do update set status=excluded.status,queue_at=now(),attended_at=null,updated_at=now();
  perform private.sync_event_counts(p_event);
  perform private.log_action('event.registered',p_event,jsonb_build_object('status',v_status)); return v_status;
end;
$$;

-- A successful form submission and a seat/waitlist registration commit together.
-- Existing registration records and the existing capacity/waitlist rules are reused.
create or replace function public.register_event_with_answers(p_event uuid,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_code text; v_status text; f jsonb; v jsonb; schema jsonb;
begin
  select form_schema into schema from public.events where id=p_event for update;
  if not private.active_user() then raise exception 'Cần tài khoản đã xác minh email.'; end if;
  if jsonb_typeof(p_answers) is distinct from 'object' or octet_length(p_answers::text)>1048576 then raise exception 'Câu trả lời không hợp lệ hoặc quá dài.'; end if;
  for f in select value from jsonb_array_elements(coalesce(schema,'[]'::jsonb)) loop
    v:=p_answers->(f->>'id');
    if v is null or v='null'::jsonb then continue; end if;
    if f->>'type' in ('text','textarea') and (jsonb_typeof(v)<>'string' or length(v#>>'{}')>10000) then raise exception 'Câu trả lời văn bản không hợp lệ.'; end if;
    if f->>'type' in ('select','radio') and (jsonb_typeof(v)<>'string' or not coalesce((f->'options') ? (v#>>'{}'),false)) then raise exception 'Lựa chọn không hợp lệ.'; end if;
    if f->>'type'='checkboxes' then
      if jsonb_typeof(v)<>'array' then raise exception 'Danh sách lựa chọn không hợp lệ.'; end if;
      if exists(select 1 from jsonb_array_elements(v) answer where jsonb_typeof(answer)<>'string' or not coalesce((f->'options') ? (answer#>>'{}'),false)) then raise exception 'Lựa chọn không hợp lệ.'; end if;
    end if;
    if f->>'type'='consent' and v not in ('true'::jsonb,'false'::jsonb) then raise exception 'Cam kết không hợp lệ.'; end if;
  end loop;
  v_code:=public.submit_event_application(p_event,p_answers);
  v_status:=public.register_event(p_event);
  return jsonb_build_object('code',v_code,'status',v_status);
end;
$$;
revoke all on function public.set_event_promotion(uuid,boolean,boolean),public.register_event_with_answers(uuid,jsonb) from public,anon;
grant execute on function public.set_event_promotion(uuid,boolean,boolean),public.register_event_with_answers(uuid,jsonb) to authenticated;
-- The public entry point validates answers and creates the registration atomically.
revoke execute on function public.submit_event_application(uuid,jsonb) from public,anon,authenticated;
commit;
