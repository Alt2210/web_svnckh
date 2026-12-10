import { EventWorkspaceNav } from '../components/EventWorkspaceNav';
import { loadEvent } from '../services/events.service';
import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Notice, EmptyState, PortalLayout } from '../components/PortalLayout';
import { useAuth } from '../contexts/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { loadOrganizerEvents } from '../services/events.service';
import { type ForumSubmission, type FormField } from '../services/event-content.service';
import { buildZip, saveBlob, type ZipEntry } from '../lib/zip';
import { downloadCsv } from '../lib/csv';
import { readableError } from '../lib/errors';
import { dateLabel } from '../types/domain';
import {SubmissionFormReview} from '../components/SubmissionFormReview';
import {fieldsFor,safeSegment} from '../lib/submission-review';
import {administrativePackage} from '../lib/submission-package';
import {loadForumIntake,resolveIntakeFile} from '../services/forum-intake.service';

type FileValue = { path: string; name: string; size?: number; type?: string };
type MemberValue = Record<string, unknown>;
function filesFrom(value: unknown): FileValue[] {
  if (value && typeof value === 'object' && 'path' in value && typeof (value as FileValue).path === 'string') return [value as FileValue];
  if (Array.isArray(value)) return value.flatMap(filesFrom);
  if (value && typeof value === 'object') return Object.values(value).flatMap(filesFrom);
  return [];
}
function membersFor(sub: ForumSubmission, fields: FormField[]): MemberValue[] {
  const field = fields.find(item => item.type === 'team_members');
  const members = field ? sub.answers[field.id] : null;
  return Array.isArray(members) ? members as MemberValue[] : [];
}
function titleFor(sub: ForumSubmission, fields: FormField[]) {
  const field = fields.find(item => item.id === 'project_title') || fields.find(item => item.section?.includes('đề tài') && item.type === 'text');
  return field ? String(sub.answers[field.id] || '') : '';
}
function csvRows(submissions: ForumSubmission[], fields: FormField[]) {
 const definitions=[...new Map([...fields,...submissions.flatMap(s=>s.form_snapshot||[])].map(f=>[f.id,f])).values()];
 const format=(value:unknown):string=>value==null?'':typeof value==='object'?JSON.stringify(value):String(value);
 return [['Mã đăng ký','Mã tài khoản','Ngày nộp',...definitions.map(f=>f.label)],...submissions.map(sub=>[sub.anonymous_code,sub.user_id,dateLabel(sub.submitted_at),...definitions.map(f=>format(sub.answers[f.id]))])];
}
async function addPrivateFile(entries: ZipEntry[], file: FileValue, zipPath: string) {
  const response = await fetch(await resolveIntakeFile(file.path));
  if (!response.ok) throw new Error(`Không tải được tệp ${file.name || file.path}`);
  entries.push({ name: zipPath, data: new Uint8Array(await response.arrayBuffer()) });
}
const extension = (name: string) => name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10) || 'file';

export default function EventSubmissionsPage({eventId}:{eventId?:string}) {
  const auth = useAuth();
  const eventsQuery = useAsyncData(() => eventId?loadEvent(eventId).then(event=>({events:[event]})):loadOrganizerEvents(auth.session!.user.id, true), `forum-admin-events:${eventId||auth.session?.user.id}`);
  const forumEvents = (eventsQuery.data?.events || []).filter(event => event.form_enabled);
  const requested = new URLSearchParams(window.location.hash.split('?')[1] || '').get('event');
  const [selected, setSelected] = useState(requested || '');
  const event = forumEvents.find(item => item.id === selected) || forumEvents[0];
  const query = useAsyncData(() => event ? loadForumIntake(event) : Promise.resolve([]), event?.id || 'none');
  const fields = event?.form_schema || [];
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const table = useMemo(() => query.data || [], [query.data]);
  const mapping = useMemo(() => csvRows(table, fields), [table, fields]);
  const [opened,setOpened]=useState<string|null>(null),[showFiles,setShowFiles]=useState(true);
  const active=table.find(sub=>sub.id===opened);

  function exportMapping() {
    if (event) downloadCsv(`anh-xa-ma-an-danh-${event.id}.csv`, mapping);
  }
  async function buildPackage(anonymousOnly: boolean) {
    if (!event) return;
    setBusy(true); setError('');
    try {
      const entries: ZipEntry[] = [];
      if(!anonymousOnly){
        const pack=administrativePackage(table,fields);entries.push(...pack.entries);
        for(const item of pack.files)await addPrivateFile(entries,item.file,item.name);
        if(!table.length)throw new Error('Chưa có hồ sơ để xuất.');
        saveBlob(buildZip(entries),`ho-so-hanh-chinh-${event.id}.zip`);return;
      }
      for (const submission of table) {
        const definitions=fieldsFor(submission,fields).filter(field=>field.type==='file'&&field.anonymous);
        let index=0;
        for(const field of definitions)for(const file of filesFrom(submission.answers[field.id])){
          index++;
          await addPrivateFile(entries,file,`${safeSegment(submission.anonymous_code)}/${safeSegment(submission.anonymous_code)}-tai-lieu-phan-bien-${index}.${extension(file.name||field.id)}`);
        }
      }
      if (!entries.length) throw new Error(anonymousOnly ? 'Chưa có tệp được đánh dấu ẩn danh để xuất.' : 'Chưa có hồ sơ để xuất.');
      saveBlob(buildZip(entries), anonymousOnly ? `phan-bien-an-danh-${event.id}.zip` : `ho-so-hanh-chinh-${event.id}.zip`);
    } catch (err) { setError(readableError(err)); } finally { setBusy(false); }
  }

  const isForum=Boolean(event&&/diễn đàn.*2026/i.test(event.title));
  return <PortalLayout title={eventId?(isForum?'Hồ sơ Diễn đàn':'Câu trả lời đăng ký'):'Đăng ký theo sự kiện'} subtitle={event?.title||'Xem câu trả lời đăng ký, tải tệp và xuất danh sách dành cho ban tổ chức.'}>
    {eventId?<EventWorkspaceNav id={eventId} isForum={Boolean(event&&/diễn đàn.*2026/i.test(event.title))}/>:<a className="p-back" href="#/admin/su-kien">← Quản lý sự kiện</a>}
    {eventsQuery.error && <Notice tone="error">{eventsQuery.error}</Notice>}{error && <Notice tone="error">{error}</Notice>}
    {!eventId&&forumEvents.length > 0 && <label className="forum-admin-select">Chọn sự kiện<select value={event?.id || ''} onChange={e => setSelected(e.target.value)}>{forumEvents.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
    {isForum&&<Notice>ZIP phản biện chỉ chứa tài liệu được đánh dấu ẩn danh, tên tệp gắn mã hồ sơ. BTC kiểm tra cả nội dung và metadata PDF trước khi gửi chuyên gia; bảng ánh xạ và tệp hành chính giữ riêng.</Notice>}
    {query.error&&<Notice tone="error">{query.error}</Notice>}
    {active?<section className="submission-detail"><div className="p-card"><button type="button" className="text-button" onClick={()=>setOpened(null)}>← Danh sách hồ sơ</button><h2>{active.anonymous_code} · {titleFor(active,fieldsFor(active,fields))||'Đăng ký tham gia'}</h2><p>Nộp lúc {dateLabel(active.submitted_at)} · {active.status==='waitlisted'?'Danh sách chờ':active.status==='registered'?'Đã đăng ký':active.status}</p><p>{active.form_snapshot?.length?'Bản xem chỉ đọc theo câu hỏi tại thời điểm nộp; việc xem không thay đổi câu trả lời.':'Hồ sơ cũ chưa có bản chụp câu hỏi; đang dùng nhãn câu hỏi hiện tại. Câu trả lời gốc vẫn giữ nguyên.'}</p><label className="p-checkbox"><input type="checkbox" checked={showFiles} onChange={e=>setShowFiles(e.target.checked)}/>Hiển thị toàn bộ tệp đính kèm trong hồ sơ</label></div><SubmissionFormReview key={active.id} fields={fieldsFor(active,fields)} answers={active.answers} resolveUrl={resolveIntakeFile} showFiles={showFiles}/></section>:<>
    {event && <><div className="page-actions"><div><strong>{table.length} hồ sơ</strong><p>Thông tin người nộp và tệp cá nhân chỉ hiển thị trong khu vực admin.</p></div><button className="p-btn secondary" disabled={!table.length || busy} onClick={exportMapping}><Download size={16} /> Xuất bảng ánh xạ CSV</button><button className="p-btn" disabled={!table.length || busy} onClick={() => { void buildPackage(true); }}><Download size={16} /> ZIP phản biện ẩn danh</button><button className="p-btn secondary" disabled={!table.length || busy} onClick={() => { void buildPackage(false); }}><Download size={16} /> ZIP hồ sơ hành chính</button></div>
      <p>ZIP hành chính: giải nén rồi mở <strong>BAT-DAU.html</strong>. Mỗi hồ sơ có bản đọc đầy đủ, thư mục thành viên và tài liệu mang tên gốc.</p>
      {query.loading ? <Notice>Đang tải hồ sơ…</Notice> : table.length ? <div className="p-table-wrap"><table className="p-table"><thead><tr><th>Mã / người đăng ký</th><th>Nhóm</th><th>Ngày nộp</th><th>Hồ sơ</th></tr></thead><tbody>{table.map(submission => <tr key={submission.id}><td><button className="text-button" onClick={()=>setOpened(submission.id)}><strong>{submission.anonymous_code}</strong></button><small>{titleFor(submission, fieldsFor(submission,fields)) || String(submission.answers.full_name||'Đăng ký tham gia')}</small></td><td>{membersFor(submission, fieldsFor(submission,fields)).map(member => String(member.name || '')).filter(Boolean).join(', ') || '—'}</td><td>{dateLabel(submission.submitted_at)}</td><td><button type="button" className="text-button" onClick={()=>setOpened(submission.id)}>Xem hồ sơ</button></td></tr>)}</tbody></table></div> : !query.error && <EmptyState title="Chưa có hồ sơ" description="Hồ sơ sẽ hiển thị tại đây sau khi người tham gia nộp biểu mẫu." />}</>}
    {!eventsQuery.loading && !forumEvents.length && <EmptyState title="Chưa có form đăng ký" description="Tạo sự kiện, thêm câu hỏi hoặc dùng mẫu đăng ký tham gia rồi mở form." action={<a className="p-btn" href="#/quan-ly-hoat-dong/tao">Tạo sự kiện</a>} />}
    </>}
  </PortalLayout>;
}
