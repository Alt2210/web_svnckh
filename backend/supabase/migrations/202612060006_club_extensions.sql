-- Additive sidecar data. No backfill, rename, rewrite or deletion of existing CLB/application rows.
begin;
create table public.club_extension_installation (id boolean primary key default true check(id),installed_at timestamptz not null default now());
insert into public.club_extension_installation(id) values(true);
alter table public.club_extension_installation enable row level security;
revoke all on public.club_extension_installation from public,anon,authenticated;
create table public.club_registration_details (
 club_id uuid primary key references public.clubs(id), payload jsonb not null,
 consent_version text not null default 'quy-che-v2', consented_at timestamptz, updated_at timestamptz not null default now(),
 check(coalesce(payload->>'registration_type','') in ('official','associate'))
);
create table public.club_public_directory (
 club_id uuid primary key references public.clubs(id), name text not null, university text not null, province text not null, field text not null,
 membership_type text not null check(membership_type in ('official','associate')),
 status text not null check(status in ('active','suspended','withdrawn','revoked')),
 document_no text not null, effective_at date not null, published_at timestamptz not null default now()
);
create table public.club_public_decisions (
 id uuid primary key default gen_random_uuid(),club_id uuid not null references public.clubs(id),
 club_name text not null,status text not null,document_no text not null,effective_at date not null,created_at timestamptz not null default now()
);
create table public.club_membership_requests (
 id uuid primary key default gen_random_uuid(),club_id uuid not null references public.clubs(id),
 request_type text not null check(request_type in ('suspended','withdrawn')),effective_at date not null,document_path text not null,
 note text not null,status text not null default 'pending' check(status in ('pending','resolved')),created_at timestamptz not null default now()
);
create unique index club_one_pending_membership_request on public.club_membership_requests(club_id) where status='pending';
alter table public.club_registration_details enable row level security;
alter table public.club_public_directory enable row level security;
alter table public.club_public_decisions enable row level security;
alter table public.club_membership_requests enable row level security;
create policy club_details_read on public.club_registration_details for select to authenticated using(private.can_read_club(club_id));
create policy club_directory_read on public.club_public_directory for select to anon,authenticated using(true);
create policy club_decisions_public on public.club_public_decisions for select to anon,authenticated using(true);
create policy club_requests_read on public.club_membership_requests for select to authenticated using(private.can_read_club(club_id));
revoke all on public.club_registration_details,public.club_public_directory,public.club_public_decisions from public,anon,authenticated;
grant select on public.club_registration_details to authenticated;
grant select on public.club_public_directory,public.club_public_decisions to anon,authenticated;
revoke all on public.club_membership_requests from public,anon,authenticated;
grant select on public.club_membership_requests to authenticated;
create function public.request_club_membership_change(p_club uuid,p_type text,p_effective date,p_path text,p_note text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.clubs where id=p_club for update;
 if not private.active_user() or not exists(select 1 from public.clubs where id=p_club and owner_id=auth.uid() and status='active') then raise exception 'Chỉ đại diện CLB được gửi yêu cầu.'; end if;
 if not exists(select 1 from public.applications where club_id=p_club and status='approved') then raise exception 'CLB chưa được tiếp nhận.'; end if;
 if p_effective is null or p_effective<(now() at time zone 'Asia/Ho_Chi_Minh')::date+15 then raise exception 'Cần thông báo trước ít nhất 15 ngày.'; end if;
 if length(trim(coalesce(p_note,'')))<5 or not exists(select 1 from public.club_documents where club_id=p_club and path=p_path) then raise exception 'Cần lý do và văn bản có xác nhận của đơn vị chủ quản.'; end if;
 insert into public.club_membership_requests(club_id,request_type,effective_at,document_path,note) values(p_club,p_type,p_effective,p_path,p_note);
 perform private.log_action('club.membership_change_requested',p_club,jsonb_build_object('type',p_type,'effective_at',p_effective));
end;
$$;
revoke all on function public.request_club_membership_change(uuid,text,date,text,text) from public,anon;
grant execute on function public.request_club_membership_change(uuid,text,date,text,text) to authenticated;
create function public.save_club_extended(p_id uuid,p_payload jsonb,p_details jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
 if jsonb_typeof(p_details) is distinct from 'object' or octet_length(p_details::text)>30000 or coalesce(p_details->>'registration_type','') not in ('official','associate') then raise exception 'Chọn loại đăng ký hợp lệ.'; end if;
 v_id:=public.save_club(p_id,p_payload);
 insert into public.club_registration_details(club_id,payload,consented_at) values(v_id,p_details,case when p_details->>'rules_agreed'='true' then now() else null end)
 on conflict(club_id) do update set payload=excluded.payload,consented_at=excluded.consented_at,updated_at=now();
 return v_id;
end;
$$;
create function private.check_club_extended(p_club uuid) returns void language plpgsql security definer set search_path='' as $$
declare d jsonb; c public.clubs;
begin
 select * into c from public.clubs where id=p_club;
 select payload into d from public.club_registration_details where club_id=p_club;
 if d is null then
  if c.created_at<(select installed_at from public.club_extension_installation where id) then return; end if;
  raise exception 'CLB mới cần bổ sung hồ sơ theo Quy chế trước khi gửi.';
 end if; -- Historical applications retain their original contract; new RPC bypasses do not.
 if d->>'rules_agreed' is distinct from 'true' or length(trim(coalesce(d->>'representative_name','')))<2 or length(trim(coalesce(d->>'representative_role','')))<2
 or coalesce(d->>'representative_email','') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Cần đầu mối Ban Chủ nhiệm và tán thành Quy chế.'; end if;
 if c.province not in ('Hà Nội','Hải Phòng','Huế','Đà Nẵng','Cần Thơ','Thành phố Hồ Chí Minh','Cao Bằng','Điện Biên','Hà Tĩnh','Lai Châu','Lạng Sơn','Nghệ An','Quảng Ninh','Thanh Hóa','Sơn La','Tuyên Quang','Lào Cai','Thái Nguyên','Phú Thọ','Bắc Ninh','Hưng Yên','Ninh Bình','Quảng Trị','Quảng Ngãi','Gia Lai','Khánh Hòa','Lâm Đồng','Đắk Lắk','Đồng Nai','Tây Ninh','Vĩnh Long','Đồng Tháp','Cà Mau','An Giang') then raise exception 'Chọn tỉnh/thành từ danh mục 34 đơn vị hiện hành.'; end if;
 if c.field not in ('Khoa học Tự nhiên','Kỹ thuật – Công nghệ','Khoa học Xã hội – Nhân văn, Kinh tế','Y dược','Liên ngành / Khác') then raise exception 'Chọn nhóm lĩnh vực theo danh mục của Mạng lưới.'; end if;
 if d->>'registration_type'='official' then
   if coalesce(d->>'founded_year','') !~ '^[0-9]{4}$' or (d->>'founded_year')::integer>extract(year from now()) or (d->>'founded_year')::integer<1900
    or d->>'academic_year_confirmed' is distinct from 'true' or length(trim(coalesce(d->>'activity_period','')))<5
    or length(trim(coalesce(d->>'advisor_name','')))<2 or length(trim(coalesce(d->>'advisor_unit','')))<3
    or length(trim(coalesce(d->>'board_plan','')))<20 then raise exception 'Chính thức cần thời điểm thành lập, hoạt động liên tục ít nhất một năm học, cố vấn và cơ cấu/kế hoạch.'; end if;
   if not exists(select 1 from public.club_documents f where f.club_id=p_club and f.path=d->>'establishment_document') then raise exception 'Chính thức cần tệp quyết định thành lập/công nhận.'; end if;
 end if;
end;
$$;
create function private.club_extended_submission() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status in ('submitted','resubmitted') then perform private.check_club_extended(new.club_id); end if;
 return new;
end;
$$;
create trigger club_extended_submission before insert or update of status on public.applications for each row execute function private.club_extended_submission();
create function private.club_extended_snapshot() returns trigger language plpgsql security definer set search_path='' as $$
begin
 new.snapshot:=new.snapshot||jsonb_build_object('registration_details',(select to_jsonb(d) from public.club_registration_details d join public.applications a on a.club_id=d.club_id where a.id=new.application_id));
 return new;
end;
$$;
create trigger club_extended_snapshot before insert on public.application_versions for each row execute function private.club_extended_snapshot();
create function public.publish_club_membership(p_club uuid,p_type text,p_status text,p_document_no text,p_effective date) returns void language plpgsql security definer set search_path='' as $$
declare c public.clubs;
begin
 if not private.has_role('admin') then raise exception 'Cần người được giao ghi nhận quyết định (admin).'; end if;
 select * into c from public.clubs where id=p_club for update;
 if c.id is null or c.owner_id=auth.uid() or length(trim(coalesce(p_document_no,'')))<3 or p_effective is null or p_effective>current_date then raise exception 'Cần CLB, quyết định có hiệu lực và không tự công nhận.'; end if;
 if p_status='active' and p_type='official' and c.membership<>'recognized' and not exists(select 1 from public.club_public_directory where club_id=p_club and membership_type='official') then raise exception 'Chỉ công bố chính thức khi đã được công nhận.'; end if;
 if p_type='official' and exists(select 1 from public.club_registration_details where club_id=p_club and payload->>'registration_type'='associate') then raise exception 'Hồ sơ liên kết chưa có quyết định công nhận chính thức.'; end if;
 if p_type='associate' and c.membership='recognized' then raise exception 'CLB chính thức cần quyết định chuyển loại riêng; không đổi loại bằng công bố danh sách.'; end if;
 if p_status='active' and not exists(select 1 from public.applications where club_id=p_club and status='approved') then raise exception 'Hồ sơ chưa được phê duyệt.'; end if;
 if p_status in ('suspended','withdrawn') and not exists(select 1 from public.club_membership_requests where club_id=p_club and request_type=p_status and status='pending' and effective_at<=p_effective and (created_at at time zone 'Asia/Ho_Chi_Minh')::date<=p_effective-15) then raise exception 'Cần yêu cầu có văn bản và thời gian thông báo trước ít nhất 15 ngày.'; end if;
 insert into public.club_public_directory(club_id,name,university,province,field,membership_type,status,document_no,effective_at)
 values(c.id,c.name,c.university,c.province,c.field,p_type,p_status,trim(p_document_no),p_effective)
 on conflict(club_id) do update set name=excluded.name,university=excluded.university,province=excluded.province,field=excluded.field,membership_type=excluded.membership_type,status=excluded.status,document_no=excluded.document_no,effective_at=excluded.effective_at,published_at=now();
 insert into public.club_public_decisions(club_id,club_name,status,document_no,effective_at) values(c.id,c.name,p_status,trim(p_document_no),p_effective);
 if p_status in ('suspended','withdrawn') then update public.club_membership_requests set status='resolved' where club_id=p_club and request_type=p_status and status='pending'; end if;
 -- Only an explicit future admin decision changes rights; the migration itself never writes legacy data.
 if p_type='official' then
   update public.clubs set membership=case when p_status='active' then 'recognized' when p_status='suspended' then 'suspended' else 'revoked' end,updated_at=now() where id=c.id;
 end if;
 perform private.log_action('club.decision_published',c.id,jsonb_build_object('status',p_status,'document_no',p_document_no));
end;
$$;
create function public.review_club_extended(p_application uuid,p_status text,p_note text,p_deadline timestamptz default null,p_document_no text default '',p_effective_at date default null) returns void language plpgsql security definer set search_path='' as $$
declare a public.applications; c public.clubs; typ text;
begin
 if not private.has_role('admin') then raise exception 'Cần quyền admin được giao.'; end if;
 select * into a from public.applications where id=p_application for update;
 select * into c from public.clubs where id=a.club_id for update;
 select payload->>'registration_type' into typ from public.club_registration_details where club_id=c.id;
 typ:=coalesce(typ,'official');
 if p_status='approved' and typ='associate' then
   if c.id is null or c.owner_id=auth.uid() or c.status<>'active' or a.status not in ('submitted','resubmitted','under_review','recommended') or length(trim(coalesce(p_note,'')))<5 or length(trim(coalesce(p_document_no,'')))<3 or p_effective_at is null or p_effective_at>current_date then raise exception 'Hồ sơ/căn cứ không hợp lệ hoặc tự xét duyệt.'; end if;
   perform private.check_club_extended(c.id);
   update public.applications set status='approved',updated_at=now() where id=a.id;
   insert into public.decisions(application_id,approver_id,document_no,effective_at,reason) values(a.id,auth.uid(),p_document_no,p_effective_at,p_note);
   insert into public.application_events(application_id,actor_id,status,note) values(a.id,auth.uid(),'approved',p_note);
   perform private.log_action('application.associate_approved',a.id);
 else
   if p_status='approved' then perform private.check_club_extended(c.id); end if;
   perform public.admin_review_club_application(p_application,p_status,p_note,p_deadline,p_document_no,p_effective_at);
 end if;
 if p_status='approved' then perform public.publish_club_membership(c.id,typ,'active',p_document_no,p_effective_at); end if;
end;
$$;
-- Prevent the older approval endpoint granting official-only rights to new associate applications.
create function private.guard_associate_recognition() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.membership='recognized' and old.membership is distinct from 'recognized' and exists(select 1 from public.club_registration_details where club_id=new.id and payload->>'registration_type'='associate') then raise exception 'CLB liên kết không được công nhận thành chính thức qua luồng cũ.'; end if;
 return new;
end;
$$;
create trigger guard_associate_recognition before update of membership on public.clubs for each row execute function private.guard_associate_recognition();
revoke all on function public.save_club_extended(uuid,jsonb,jsonb),public.review_club_extended(uuid,text,text,timestamptz,text,date),public.publish_club_membership(uuid,text,text,text,date) from public,anon;
grant execute on function public.save_club_extended(uuid,jsonb,jsonb),public.review_club_extended(uuid,text,text,timestamptz,text,date),public.publish_club_membership(uuid,text,text,text,date) to authenticated;
revoke all on function private.check_club_extended(uuid),private.club_extended_submission(),private.club_extended_snapshot(),private.guard_associate_recognition() from public,anon,authenticated;
create function public.list_club_applications(p_page integer default 0,p_search text default '',p_status text default '') returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; pattern text;
begin
 if not private.has_role('admin') then raise exception 'Cần quyền admin.'; end if;
 pattern:='%'||replace(replace(replace(left(coalesce(p_search,''),180),'\','\\'),'%','\%'),'_','\_')||'%';
 with filtered as (select a.* from public.applications a join public.clubs c on c.id=a.club_id where (coalesce(p_status,'')='' or a.status=p_status) and (a.code ilike pattern or c.name ilike pattern)),
 paged as (select * from filtered order by submitted_at desc,id limit 25 offset greatest(0,least(coalesce(p_page,0),100000))*25)
 select jsonb_build_object('apps',coalesce((select jsonb_agg(to_jsonb(p) order by submitted_at desc,id) from paged p),'[]'::jsonb),
 'clubs',coalesce((select jsonb_agg(to_jsonb(c)) from public.clubs c where c.id in (select club_id from paged)),'[]'::jsonb),
 'total',(select count(*) from filtered)) into result;
 return result;
end;
$$;
revoke all on function public.list_club_applications(integer,text,text) from public,anon;
grant execute on function public.list_club_applications(integer,text,text) to authenticated;
commit;
