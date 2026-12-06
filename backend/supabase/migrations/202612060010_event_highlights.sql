-- Ordered carousel configuration. Existing event/news content and submissions stay intact.
begin;
create table if not exists public.event_highlights (
 event_id uuid primary key references public.events(id),
 position smallint not null unique check(position between 1 and 5)
);
alter table public.event_highlights enable row level security;
drop policy if exists event_highlights_read on public.event_highlights;
create policy event_highlights_read on public.event_highlights for select to anon,authenticated using(
 exists(select 1 from public.events e where e.id=event_id and e.status='published' and e.visibility='public')
);
drop policy if exists event_highlights_admin_read on public.event_highlights;
create policy event_highlights_admin_read on public.event_highlights for select to authenticated using(private.has_role('admin'));
revoke all on public.event_highlights from anon,authenticated;
grant select on public.event_highlights to anon,authenticated;
-- Carry forward the former featured event into the new configuration, without changing it.
insert into public.event_highlights(event_id,position)
 select id,row_number() over(order by starts_at,id)::smallint from (
 select id,starts_at from public.events where is_featured and status='published' and visibility='public' order by starts_at,id limit 5
 ) e on conflict do nothing;

create or replace function public.set_event_highlights(p_events uuid[]) returns void
language plpgsql security definer set search_path='' as $$
declare ids uuid[]:=coalesce(p_events,'{}'::uuid[]);
begin
 if not private.has_role('admin') then raise exception 'Cần quyền quản trị.'; end if;
 perform pg_advisory_xact_lock(20261206010);
 if cardinality(ids)>5 then raise exception 'Chỉ chọn tối đa 5 sự kiện nổi bật.'; end if;
 if exists(select 1 from unnest(ids) id where id is null) or (select count(distinct id) from unnest(ids) id)<>cardinality(ids) then raise exception 'Danh sách sự kiện không được trùng hoặc trống mã.'; end if;
 if (select count(*) from public.events where id=any(ids) and status='published' and visibility='public')<>cardinality(ids) then raise exception 'Chỉ chọn sự kiện công khai đã được công bố.'; end if;
 delete from public.event_highlights;
 insert into public.event_highlights(event_id,position) select id,ordinality::smallint from unnest(ids) with ordinality as selected(id,ordinality);
 update public.events set is_featured=(id=any(ids)) where is_featured is distinct from (id=any(ids));
 perform private.log_action('event.highlights_updated',null,jsonb_build_object('events',ids));
end;
$$;
-- Compatibility for older event controls, using the same limit and lock as the carousel editor.
create or replace function public.set_event_promotion(p_event uuid,p_pinned boolean,p_featured boolean) returns void
language plpgsql security definer set search_path='' as $$
declare ids uuid[];
begin
 if not private.has_role('admin') then raise exception 'Cần quyền quản trị.'; end if;
 perform pg_advisory_xact_lock(20261206010);
 if not exists(select 1 from public.events where id=p_event and status='published') then raise exception 'Sự kiện chưa được công bố.'; end if;
 select coalesce(array_agg(event_id order by position),'{}'::uuid[]) into ids from public.event_highlights;
 if p_featured and not(p_event=any(ids)) then ids:=array_append(ids,p_event);
 elsif not p_featured then ids:=array_remove(ids,p_event); end if;
 if ids is distinct from (select coalesce(array_agg(event_id order by position),'{}'::uuid[]) from public.event_highlights) then perform public.set_event_highlights(ids); end if;
 update public.events set is_pinned=p_pinned,updated_at=now() where id=p_event;
end;
$$;
-- News remains news; featuring a legacy news post never clears the event carousel.
create or replace function public.set_featured_content(p_type text,p_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare ids uuid[];
begin
 if not private.has_role('admin') then raise exception 'Cần quyền quản trị.'; end if;
 perform pg_advisory_xact_lock(20261206010);
 if p_type='event' then
  select coalesce(array_agg(event_id order by position),'{}'::uuid[]) into ids from public.event_highlights;
  if not(p_id=any(ids)) then ids:=array_append(ids,p_id); end if;
  perform public.set_event_highlights(ids);
 elsif p_type='news' then
  if not exists(select 1 from public.news_posts where id=p_id and status='published') then raise exception 'Tin chưa công bố.'; end if;
  update public.news_posts set is_featured=(id=p_id) where is_featured or id=p_id;
 else raise exception 'Loại nội dung không hợp lệ.'; end if;
end;
$$;
revoke all on function public.set_event_highlights(uuid[]) from public,anon;
grant execute on function public.set_event_highlights(uuid[]) to authenticated;
create or replace function public.set_event_pin(p_event uuid,p_pinned boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not private.has_role('admin') then raise exception 'Cần quyền quản trị.'; end if;
 update public.events set is_pinned=p_pinned,updated_at=now() where id=p_event and status='published';
 if not found then raise exception 'Sự kiện chưa công bố.'; end if;
 perform private.log_action('event.pin_updated',p_event,jsonb_build_object('pinned',p_pinned));
end;
$$;
revoke all on function public.set_event_pin(uuid,boolean) from public,anon;
grant execute on function public.set_event_pin(uuid,boolean) to authenticated;
commit;
