-- Optional unlimited event registration. No existing event or registration is rewritten.
begin;
alter table public.events add column if not exists is_unlimited boolean not null default false;

create or replace function private.promote_event_waitlist(p_event uuid) returns void language plpgsql security definer set search_path='' as $$
declare e public.events; v_next uuid;
begin
  select * into e from public.events where id=p_event for update;
  if e.status<>'published' or e.starts_at<=now() then return; end if;
  loop
    exit when not e.is_unlimited and (select count(*) from public.event_registrations where event_id=p_event and status in ('registered','attended'))>=e.capacity;
    select r.id into v_next from public.event_registrations r join public.profiles p on p.id=r.user_id join auth.users u on u.id=p.id
      where r.event_id=p_event and r.status='waitlisted' and p.status='active' and u.email_confirmed_at is not null order by r.queue_at,r.id limit 1 for update of r;
    exit when v_next is null;
    update public.event_registrations set status='registered',updated_at=now() where id=v_next;
    perform private.log_action('event.waitlist_promoted',v_next,jsonb_build_object('event_id',p_event,'automatic',true));
  end loop;
end;
$$;

create or replace function public.save_event(p_id uuid,p_payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare e public.events; v_id uuid; v_club uuid; v_start timestamptz; v_end timestamptz; v_open timestamptz; v_close timestamptz; v_capacity integer; v_url text; v_unlimited boolean;
begin
  if not private.active_user() then raise exception 'Vui lòng đăng nhập bằng tài khoản đã xác minh.'; end if;
  v_club:=nullif(p_payload->>'organizer_club_id','')::uuid;
  v_start:=(p_payload->>'starts_at')::timestamptz; v_end:=(p_payload->>'ends_at')::timestamptz;
  v_open:=(p_payload->>'registration_opens_at')::timestamptz; v_close:=(p_payload->>'registration_closes_at')::timestamptz;
  v_unlimited:=coalesce((p_payload->>'is_unlimited')::boolean,(select is_unlimited from public.events where id=p_id),false);
  v_capacity:=(p_payload->>'capacity')::integer; v_url:=coalesce(trim(p_payload->>'meeting_url'),'');
  if coalesce(length(trim(p_payload->>'title')),0) not between 5 and 180 or coalesce(length(trim(p_payload->>'description')),0) not between 20 and 10000
    or coalesce(length(trim(p_payload->>'category')),0) not between 2 and 80
    or coalesce(p_payload->>'mode','') not in ('onsite','online','hybrid') or coalesce(p_payload->>'visibility','') not in ('public','authenticated')
    or v_start is null or v_end is null or v_open is null or v_close is null or v_end<=v_start or v_close>v_start or v_close<=v_open
    or v_capacity is null or v_capacity not between 1 and 100000 or length(coalesce(p_payload->>'location',''))>500
    or (v_url<>'' and (v_url !~ '^https://[^[:space:]]+$' or length(v_url)>2000))
    or (p_payload->>'mode' in ('online','hybrid') and v_url='')
    or (p_payload->>'mode' in ('onsite','hybrid') and length(trim(coalesce(p_payload->>'location','')))<3)
    then raise exception 'Vui lòng kiểm tra nội dung, thời gian, địa điểm/link HTTPS và số chỗ của hoạt động.'; end if;
  if p_id is null then
    if v_club is null then
      if not private.has_role('admin') then raise exception 'Chỉ admin đã xác thực hai bước được tạo hoạt động cấp Mạng lưới.'; end if;
    elsif not exists(select 1 from public.clubs where id=v_club and status='active' and membership='recognized' and owner_id=auth.uid()) then
      raise exception 'Bạn cần là đại diện của CLB đã được công nhận để tổ chức hoạt động cấp CLB.';
    end if;
    insert into public.events(creator_id,organizer_club_id,title,category,description,location,mode,visibility,starts_at,ends_at,registration_opens_at,registration_closes_at,capacity,is_unlimited)
      values(auth.uid(),v_club,trim(p_payload->>'title'),trim(p_payload->>'category'),trim(p_payload->>'description'),trim(coalesce(p_payload->>'location','')),p_payload->>'mode',p_payload->>'visibility',v_start,v_end,v_open,v_close,v_capacity,v_unlimited) returning id into v_id;
    insert into public.event_access(event_id,meeting_url) values(v_id,v_url);
    perform private.log_action('event.created',v_id);
  else
    select * into e from public.events where id=p_id for update;
    if not private.can_manage_event(p_id) then raise exception 'Bạn không có quyền quản lý hoạt động này.'; end if;
    if e.status in ('cancelled','completed') then raise exception 'Hoạt động đã kết thúc hoặc bị hủy; không thể chỉnh sửa.'; end if;
    if v_club is distinct from e.organizer_club_id then raise exception 'Không được thay đổi đơn vị tổ chức của hoạt động đã tạo.'; end if;
    if not (p_payload ? 'is_unlimited') then v_unlimited:=e.is_unlimited; end if;
    if not v_unlimited and v_capacity<(select count(*) from public.event_registrations where event_id=p_id and status in ('registered','attended')) then raise exception 'Số chỗ không được ít hơn số người đã xác nhận.'; end if;
    if exists(select 1 from public.event_registrations where event_id=p_id and status in ('registered','attended','waitlisted')) and
      (v_start is distinct from e.starts_at or v_end is distinct from e.ends_at or v_open is distinct from e.registration_opens_at or v_close is distinct from e.registration_closes_at or (p_payload->>'visibility') is distinct from e.visibility) then
      raise exception 'Đã có người đăng ký; không thay đổi lịch hoặc phạm vi hiển thị. Hãy hủy và tạo hoạt động mới nếu cần.';
    end if;
    update public.events set title=trim(p_payload->>'title'),category=trim(p_payload->>'category'),description=trim(p_payload->>'description'),location=trim(coalesce(p_payload->>'location','')),mode=p_payload->>'mode',visibility=p_payload->>'visibility',starts_at=v_start,ends_at=v_end,registration_opens_at=v_open,registration_closes_at=v_close,capacity=v_capacity,is_unlimited=v_unlimited,updated_at=now() where id=p_id;
    update public.event_access set meeting_url=v_url where event_id=p_id;
    v_id:=p_id;
    perform private.promote_event_waitlist(p_id);
    perform private.sync_event_counts(p_id);
    perform private.log_action('event.updated',p_id);
  end if;
  return v_id;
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
  v_status:=case when e.is_unlimited or (select count(*) from public.event_registrations where event_id=p_event and status in ('registered','attended'))<e.capacity then 'registered' else 'waitlisted' end;
  insert into public.event_registrations(event_id,user_id,status) values(p_event,auth.uid(),v_status)
    on conflict(event_id,user_id) do update set status=excluded.status,queue_at=now(),attended_at=null,updated_at=now();
  perform private.sync_event_counts(p_event);
  perform private.log_action('event.registered',p_event,jsonb_build_object('status',v_status)); return v_status;
end;
$$;

revoke all on function private.promote_event_waitlist(uuid) from public,anon,authenticated;
revoke all on function public.save_event(uuid,jsonb),public.register_event(uuid) from public,anon;
grant execute on function public.save_event(uuid,jsonb),public.register_event(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
