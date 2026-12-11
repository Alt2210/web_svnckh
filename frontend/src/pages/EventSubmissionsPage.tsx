import { EventWorkspaceNav } from '../components/EventWorkspaceNav';
import { loadEvent } from '../services/events.service';
import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Download } from 'lucide-react';
import { Notice, EmptyState, PortalLayout } from '../components/PortalLayout';
import { useAuth } from '../contexts/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { loadOrganizerEvents } from '../services/events.service';
import { type ForumSubmission, type FormField } from '../services/event-content.service';
import { buildZip, saveBlob, type ZipEntry } from '../lib/zip';
import { readableError } from '../lib/errors';
import { dateLabel } from '../types/domain';
import {SubmissionFormReview} from '../components/SubmissionFormReview';
import {fieldsFor,safeSegment} from '../lib/submission-review';
import {administrativePackage} from '../lib/submission-package';
import {loadForumIntake,resolveIntakeFile} from '../services/forum-intake.service';
import {AdminIntakeEditor} from '../components/AdminIntakeEditor';
import {intakeChanges} from '../services/intake-admin.service';
import {intakeField,intakeWorkbook,searchIntake} from '../lib/intake-export';
import type {IntakeSubmission} from '../services/forum-intake.service';
import {intakeDownloadName} from '../lib/intake-download-name';

function AdminEditHistory({submission}:{submission:IntakeSubmission}){
 const history=useAsyncData(()=>intakeChanges(submission),submission.id+':'+submission.updated_at);
 return <section className="p-card"><h3>Lịch sử Admin chỉnh sửa</h3>{history.error&&<Notice tone="error">Không tải được lịch sử chỉnh sửa: {history.error}</Notice>}{history.loading?<p>Đang tải lịch sử…</p>:history.data?.length?<ol className="history-list">{history.data.map(h=><li key={h.id}><strong>{h.note}</strong><small>{dateLabel(h.created_at)}</small></li>)}</ol>:!history.error&&<p>Chưa có chỉnh sửa từ Admin.</p>}</section>;
}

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
  const [fieldFilter,setFieldFilter]=useState(''),[search,setSearch]=useState(''),[editing,setEditing]=useState(false);
  const allRows=query.data||[];
  const categories=useMemo(()=>[...new Set((query.data||[]).map(s=>intakeField(s,fields)))].sort((a,b)=>a.localeCompare(b,'vi')),[query.data,fields]);
  const table = useMemo(() => (query.data || []).filter(s=>(!fieldFilter||intakeField(s,fields)===fieldFilter)&&searchIntake(s,search)), [query.data,fieldFilter,search,fields]);
  const [downloadOpen,setDownloadOpen]=useState(false);
  const [opened,setOpened]=useState<string|null>(null),[showFiles,setShowFiles]=useState(true);
  const active=table.find(sub=>sub.id===opened);
  useEffect(()=>{setDownloadOpen(false);},[opened,event?.id,fieldFilter,search]);
  useEffect(()=>{setFieldFilter('');setSearch('');setOpened(null);setEditing(false);},[event?.id]);

  async function exportExcel(){setBusy(true);setError('');try{if(event)saveBlob(await intakeWorkbook(table,fields),intakeDownloadName('summary'));}catch(err){setError(readableError(err));}finally{setBusy(false);}}

  async function buildPackage(anonymousOnly: boolean) {
    if (!event) return;
    setBusy(true); setError('');
    try {
      const entries: ZipEntry[] = [];
      if(!anonymousOnly){
        const pack=administrativePackage(table,fields);entries.push(...pack.entries);
        for(const item of pack.files)await addPrivateFile(entries,item.file,item.name);
        if(!table.length)throw new Error('Chưa có hồ sơ để xuất.');
        saveBlob(buildZip(entries),intakeDownloadName('full'));return;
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
      saveBlob(buildZip(entries),intakeDownloadName('review'));
    } catch (err) { setError(readableError(err)); } finally { setBusy(false); }
  }

  const isForum=Boolean(event&&/diễn đàn.*2026/i.test(event.title));
  return <PortalLayout title={eventId?(isForum?'Hồ sơ Diễn đàn':'Câu trả lời đăng ký'):'Đăng ký theo sự kiện'} subtitle={event?.title||'Xem câu trả lời đăng ký, tải tệp và xuất danh sách dành cho ban tổ chức.'}>
    {eventId?<EventWorkspaceNav id={eventId} isForum={Boolean(event&&/diễn đàn.*2026/i.test(event.title))}/>:<a className="p-back" href="#/admin/su-kien">← Quản lý sự kiện</a>}
    {eventsQuery.error && <Notice tone="error">{eventsQuery.error}</Notice>}{error && <Notice tone="error">{error}</Notice>}
    {!eventId&&forumEvents.length > 0 && <label className="forum-admin-select">Chọn sự kiện<select value={event?.id || ''} onChange={e => setSelected(e.target.value)}>{forumEvents.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
    {query.error&&<Notice tone="error">{query.error}</Notice>}
    {active&&editing&&event?<AdminIntakeEditor key={active.id} submission={active} eventId={event.id} adminId={auth.session!.user.id} fields={fieldsFor(active,fields)} onSaved={()=>{setEditing(false);query.reload();}} onCancel={()=>setEditing(false)}/>:active?<section className="submission-detail"><div className="p-card"><div className="submission-detail-toolbar"><button type="button" className="text-button" onClick={()=>setOpened(null)}>← Danh sách hồ sơ</button><button type="button" className="p-btn secondary" onClick={()=>setEditing(true)}>Chỉnh sửa hồ sơ / bổ sung giấy tờ</button></div><h2>{active.anonymous_code} · {titleFor(active,fieldsFor(active,fields))||'Đăng ký tham gia'}</h2><p>Nộp lúc {dateLabel(active.submitted_at)} · {active.status==='waitlisted'?'Danh sách chờ':active.status==='registered'?'Đã đăng ký':active.status}</p><p>{active.form_snapshot?.length?'Bản xem chỉ đọc theo câu hỏi tại thời điểm nộp; việc xem không thay đổi câu trả lời.':'Hồ sơ cũ chưa có bản chụp câu hỏi; đang dùng nhãn câu hỏi hiện tại. Câu trả lời gốc vẫn giữ nguyên.'}</p><label className="p-checkbox"><input type="checkbox" checked={showFiles} onChange={e=>setShowFiles(e.target.checked)}/>Hiển thị toàn bộ tệp đính kèm trong hồ sơ</label></div><SubmissionFormReview key={active.id} fields={fieldsFor(active,fields)} answers={active.answers} resolveUrl={resolveIntakeFile} showFiles={showFiles}/><AdminEditHistory submission={active}/></section>:<>
    {event && <><div className="table-toolbar"><label>Lĩnh vực<select value={fieldFilter} onChange={e=>{setFieldFilter(e.target.value);setOpened(null);}}><option value="">Toàn bộ ({allRows.length})</option>{categories.map(c=><option key={c} value={c}>{c} ({allRows.filter(s=>intakeField(s,fields)===c).length})</option>)}</select></label><label>Tìm hồ sơ<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setOpened(null);}} placeholder="Mã, đề tài, thành viên, email..."/></label><button className="text-button" onClick={()=>{setFieldFilter('' );setSearch('');}}>Xóa bộ lọc</button></div><div className="intake-results-toolbar"><div><strong>{table.length} hồ sơ</strong><p>{fieldFilter||search?`Đang lọc từ ${allRows.length} hồ sơ`:'Tất cả hồ sơ đăng ký'}</p></div><div className="intake-download" onKeyDown={e=>{if(e.key==='Escape'){setDownloadOpen(false);e.currentTarget.querySelector<HTMLButtonElement>('.intake-download-toggle')?.focus();}}}><div className="intake-download-trigger"><button type="button" className="p-btn" disabled={!table.length||busy} onClick={()=>{setDownloadOpen(false);void exportExcel();}}><Download size={16}/>{busy?'Đang chuẩn bị…':'Tải bảng tổng hợp'}</button><button type="button" className="p-btn intake-download-toggle" disabled={!table.length||busy} aria-label="Tùy chọn tải tài liệu" aria-expanded={downloadOpen} aria-controls="intake-download-options" onClick={()=>setDownloadOpen(v=>!v)}><ChevronDown size={16} aria-hidden="true"/></button></div>{downloadOpen&&<div className="intake-download-options" id="intake-download-options" role="group" aria-label="Chọn nội dung tải về"><p>Tải {table.length} hồ sơ đang hiển thị</p><button type="button" onClick={()=>{setDownloadOpen(false);void buildPackage(false);}}><strong>Hồ sơ đầy đủ</strong><small>Thông tin và toàn bộ tệp đính kèm. Giải nén để xem.</small></button><button type="button" onClick={()=>{setDownloadOpen(false);void buildPackage(true);}}><strong>Tài liệu gửi Hội đồng</strong><small>Chỉ các tài liệu đã đánh dấu dùng cho phản biện.</small></button></div>}</div></div>
      {query.loading ? <Notice>Đang tải hồ sơ…</Notice> : table.length ? <div className="p-table-wrap" tabIndex={0} role="region" aria-label="Danh sách hồ sơ đăng ký"><table className="p-table intake-submissions-table"><colgroup><col/><col/><col/><col/><col/></colgroup><thead><tr><th>Mã / người đăng ký</th><th>Nhóm</th><th>Lĩnh vực</th><th>Ngày nộp</th><th>Hồ sơ</th></tr></thead><tbody>{table.map(submission => <tr key={submission.id}><td><button className="text-button" onClick={()=>setOpened(submission.id)}><strong>{submission.anonymous_code}</strong></button><small title={titleFor(submission, fieldsFor(submission,fields)) || String(submission.answers.full_name||'Đăng ký tham gia')}>{titleFor(submission, fieldsFor(submission,fields)) || String(submission.answers.full_name||'Đăng ký tham gia')}</small></td><td>{membersFor(submission, fieldsFor(submission,fields)).length?membersFor(submission, fieldsFor(submission,fields)).map((member,i)=><span className="intake-member-name" key={i} title={String(member.name||'')}>{String(member.name||'—')}</span>):'—'}</td><td title={intakeField(submission,fields)}>{intakeField(submission,fields)}</td><td>{dateLabel(submission.submitted_at)}</td><td><button type="button" className="text-button" onClick={()=>setOpened(submission.id)}>Xem hồ sơ</button></td></tr>)}</tbody></table></div> : !query.error && <EmptyState title="Chưa có hồ sơ" description="Hồ sơ sẽ hiển thị tại đây sau khi người tham gia nộp biểu mẫu." />}</>}
    {!eventsQuery.loading && !forumEvents.length && <EmptyState title="Chưa có form đăng ký" description="Tạo sự kiện, thêm câu hỏi hoặc dùng mẫu đăng ký tham gia rồi mở form." action={<a className="p-btn" href="#/quan-ly-hoat-dong/tao">Tạo sự kiện</a>} />}
    </>}
  </PortalLayout>;
}
