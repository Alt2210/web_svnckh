-- Future notifications only. No historical rows are backfilled and no email is sent by this migration.
begin;
create table public.forum_mail_jobs (
 id uuid primary key default gen_random_uuid(),history_id uuid not null unique references public.forum_history(id),
 application_id uuid not null references public.forum_applications(id),recipient text not null,
 subject text not null,body text not null,status text not null default 'pending' check(status in ('pending','sending','sent','failed')),
 attempts integer not null default 0,first_attempt_at timestamptz,last_attempt_at timestamptz,
 claim_id uuid,provider_id text,last_error text,created_at timestamptz not null default now()
);
alter table public.forum_mail_jobs enable row level security;
create policy forum_mail_admin_read on public.forum_mail_jobs for select to authenticated using(private.has_role('admin'));
revoke all on public.forum_mail_jobs from public,anon,authenticated;
grant select on public.forum_mail_jobs to authenticated;
create function private.queue_forum_mail() returns trigger language plpgsql security definer set search_path='' as $$
declare a public.forum_applications; recipient text; feedback text; title text;
begin
 if new.status not in ('submitted','resubmitted','need_revision','selected','reserve','rejected') then return new; end if;
 select * into a from public.forum_applications where id=new.application_id;
 select email into recipient from auth.users where id=a.owner_id and email_confirmed_at is not null;
 if recipient is null then return new; end if;
 title:=case new.status when 'submitted' then 'Xác nhận tiếp nhận hồ sơ' when 'resubmitted' then 'Đã nhận hồ sơ bổ sung' when 'need_revision' then 'Yêu cầu bổ sung trong 24 giờ' when 'selected' then 'Thư mời tham dự Diễn đàn SVNCKH 2026' when 'reserve' then 'Kết quả xét chọn: danh sách dự bị' else 'Thông báo kết quả xét chọn Diễn đàn' end;
 feedback:='';
 if new.status in ('selected','reserve','rejected') then
   select coalesce(string_agg('Nhận xét phản biện: '||comment,E'\n\n' order by created_at),'') into feedback from public.forum_reviews where application_id=a.id;
 end if;
 insert into public.forum_mail_jobs(history_id,application_id,recipient,subject,body) values(new.id,a.id,recipient,
 '['||a.code||'] '||title,
 title||E'\n\nMã hồ sơ: '||a.code||E'\nĐề tài: '||coalesce(a.payload->>'title','')||E'\n\n'||new.note||
 case when new.status='need_revision' then E'\nHạn bổ sung: '||to_char(a.revision_deadline at time zone 'Asia/Ho_Chi_Minh','DD/MM/YYYY HH24:MI')||' (giờ Việt Nam). Chỉ bổ sung một lần.' else '' end||
 case when new.status='selected' then E'\nXin mời nhóm tham dự trực tiếp ngày 19/12/2026 tại Trường Đại học VinUni, Hà Nội. Vui lòng mở hồ sơ và xác nhận tham dự.' else '' end||
 E'\n\n'||feedback||E'\n\nXem hồ sơ: https://svnckh.tainangviet.vn/#/dien-dan/2026/ho-so\nLiên hệ: tainangtrecytast@gmail.com');
 return new;
end;
$$;
create trigger queue_forum_mail after insert on public.forum_history for each row execute function private.queue_forum_mail();
create function public.claim_forum_mail() returns jsonb language plpgsql security definer set search_path='' as $$
declare job public.forum_mail_jobs;
begin
 if auth.jwt()->>'role' is distinct from 'service_role' then raise exception 'Chỉ worker backend được xử lý email.'; end if;
 select * into job from public.forum_mail_jobs where status<>'sent' and attempts<5
 and (first_attempt_at is null or first_attempt_at>now()-interval '23 hours')
 and (last_attempt_at is null or last_attempt_at<now()-interval '5 minutes')
 order by created_at for update skip locked limit 1;
 if job.id is null then return null; end if;
 update public.forum_mail_jobs set status='sending',attempts=attempts+1,claim_id=gen_random_uuid(),first_attempt_at=coalesce(first_attempt_at,now()),last_attempt_at=now() where id=job.id returning * into job;
 return to_jsonb(job);
end;
$$;
create function public.finish_forum_mail(p_id uuid,p_claim uuid,p_provider text,p_error text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.jwt()->>'role' is distinct from 'service_role' then raise exception 'Chỉ worker backend được xử lý email.'; end if;
 update public.forum_mail_jobs set status=case when p_error is null then 'sent' else 'failed' end,provider_id=p_provider,last_error=left(p_error,200)
 where id=p_id and claim_id=p_claim and status='sending';
 if not found then raise exception 'Phiên xử lý email không hợp lệ.'; end if;
end;
$$;
revoke all on function private.queue_forum_mail(),public.claim_forum_mail(),public.finish_forum_mail(uuid,uuid,text,text) from public,anon,authenticated;
do $$begin
 if exists(select 1 from pg_roles where rolname='service_role') then
  grant execute on function public.claim_forum_mail(),public.finish_forum_mail(uuid,uuid,text,text) to service_role;
 end if;
end;$$;
commit;
