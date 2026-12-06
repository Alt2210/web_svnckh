-- Decision effective dates use the same Vietnam calendar day as the website.
-- Function-only change; no existing decision, club, profile or application is rewritten.
begin;
create or replace function public.admin_review_club_application(p_application uuid,p_status text,p_note text,p_deadline timestamptz default null,p_document_no text default '',p_effective_at date default null)
returns void language plpgsql security definer set search_path='' as $$
declare a public.applications; c public.clubs;
begin
  if not private.has_role('admin') then raise exception 'Cần quyền admin và xác thực hai bước.'; end if;
  select * into a from public.applications where id=p_application for update;
  if a.id is null then raise exception 'Không tìm thấy hồ sơ.'; end if;
  select * into c from public.clubs where id=a.club_id for update;
  if c.status<>'active' or c.owner_id=auth.uid() then raise exception 'Không được tự duyệt hồ sơ của mình hoặc CLB đã lưu trữ.'; end if;
  if a.status not in ('submitted','resubmitted','under_review','recommended') then raise exception 'Hồ sơ đã có kết quả hoặc đang chờ người nộp bổ sung.'; end if;
  if p_status is null or p_status not in ('approved','rejected','need_revision') then raise exception 'Kết quả không hợp lệ.'; end if;
  if length(trim(coalesce(p_note,''))) not between 5 and 3000 or length(coalesce(p_document_no,''))>120 then raise exception 'Nhận xét cần từ 5 đến 3000 ký tự.'; end if;
  if p_status='need_revision' and (p_deadline is null or p_deadline<=now() or p_deadline>=(select closes_at from public.application_rounds where id=a.round_id)) then raise exception 'Hạn bổ sung phải trong tương lai và trong thời gian tiếp nhận.'; end if;
  if p_status='approved' and (length(trim(coalesce(p_document_no,'')))<3 or p_effective_at is null or p_effective_at>(now() at time zone 'Asia/Ho_Chi_Minh')::date) then raise exception 'Cần số quyết định và ngày hiệu lực không sau hôm nay.'; end if;
  update public.applications set status=p_status,updated_at=now() where id=a.id;
  if p_status='approved' then
    update public.clubs set membership='recognized',updated_at=now() where id=c.id;
    insert into public.decisions(application_id,approver_id,document_no,effective_at,reason) values(a.id,auth.uid(),trim(p_document_no),p_effective_at,p_note);
  end if;
  insert into public.application_events(application_id,actor_id,status,note,deadline) values(a.id,auth.uid(),p_status,p_note,case when p_status='need_revision' then p_deadline else null end);
  perform private.log_action('application.admin_reviewed',a.id,jsonb_build_object('before',a.status,'after',p_status,'note',p_note));
end;
$$;

create or replace function public.publish_club_membership(p_club uuid,p_type text,p_status text,p_document_no text,p_effective date) returns void language plpgsql security definer set search_path='' as $$
declare c public.clubs;
begin
 if not private.has_role('admin') then raise exception 'Cần người được giao ghi nhận quyết định (admin).'; end if;
 select * into c from public.clubs where id=p_club for update;
 if c.id is null or c.owner_id=auth.uid() or length(trim(coalesce(p_document_no,'')))<3 or p_effective is null or p_effective>(now() at time zone 'Asia/Ho_Chi_Minh')::date then raise exception 'Cần CLB, quyết định có hiệu lực và không tự công nhận.'; end if;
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

create or replace function public.review_club_extended(p_application uuid,p_status text,p_note text,p_deadline timestamptz default null,p_document_no text default '',p_effective_at date default null) returns void language plpgsql security definer set search_path='' as $$
declare a public.applications; c public.clubs; typ text;
begin
 if not private.has_role('admin') then raise exception 'Cần quyền admin được giao.'; end if;
 select * into a from public.applications where id=p_application for update;
 select * into c from public.clubs where id=a.club_id for update;
 select payload->>'registration_type' into typ from public.club_registration_details where club_id=c.id;
 typ:=coalesce(typ,'official');
 if p_status='approved' and typ='associate' then
   if c.id is null or c.owner_id=auth.uid() or c.status<>'active' or a.status not in ('submitted','resubmitted','under_review','recommended') or length(trim(coalesce(p_note,'')))<5 or length(trim(coalesce(p_document_no,'')))<3 or p_effective_at is null or p_effective_at>(now() at time zone 'Asia/Ho_Chi_Minh')::date then raise exception 'Hồ sơ/căn cứ không hợp lệ hoặc tự xét duyệt.'; end if;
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
revoke all on function public.admin_review_club_application(uuid,text,text,timestamptz,text,date),public.publish_club_membership(uuid,text,text,text,date),public.review_club_extended(uuid,text,text,timestamptz,text,date) from public,anon;
grant execute on function public.admin_review_club_application(uuid,text,text,timestamptz,text,date),public.publish_club_membership(uuid,text,text,text,date),public.review_club_extended(uuid,text,text,timestamptz,text,date) to authenticated;
notify pgrst, 'reload schema';
commit;
