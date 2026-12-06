import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Notice, EmptyState, PortalLayout } from '../components/PortalLayout';
import { useAuth } from '../contexts/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { loadOrganizerEvents } from '../services/events.service';
import { listForumSubmissions, privateForumUrl, type ForumSubmission, type FormField } from '../services/content.service';
import { buildZip, saveBlob, type ZipEntry } from '../lib/zip';
import { downloadCsv } from '../lib/csv';
import { readableError } from '../lib/errors';
import { dateLabel } from '../types/domain';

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
  return [['Mã ẩn danh', 'Tên đề tài', 'Thành viên', 'Mã sinh viên', 'Trường / đơn vị', 'Email', 'Điện thoại', 'Đại diện trình bày', 'Ngày nộp'], ...submissions.map(sub => {
    const members = membersFor(sub, fields);
    return [sub.anonymous_code, titleFor(sub, fields), members.map(m => m.name || '').join(' | '), members.map(m => m.student_id || '').join(' | '), members.map(m => m.university || '').join(' | '), members.map(m => m.email || '').join(' | '), members.map(m => m.phone || '').join(' | '), members.find(m => m.presenter)?.name || '', dateLabel(sub.submitted_at)];
  })];
}
async function addPrivateFile(entries: ZipEntry[], file: FileValue, zipPath: string) {
  const response = await fetch(await privateForumUrl(file.path));
  if (!response.ok) throw new Error(`Không tải được tệp ${file.name || file.path}`);
  entries.push({ name: zipPath, data: new Uint8Array(await response.arrayBuffer()) });
}
const extension = (name: string) => name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10) || 'file';

export default function ForumAdminPage() {
  const auth = useAuth();
  const eventsQuery = useAsyncData(() => loadOrganizerEvents(auth.session!.user.id, true), `forum-admin-events:${auth.session?.user.id}`);
  const forumEvents = (eventsQuery.data?.events || []).filter(event => event.form_enabled);
  const requested = new URLSearchParams(window.location.hash.split('?')[1] || '').get('event');
  const [selected, setSelected] = useState(requested || '');
  const event = forumEvents.find(item => item.id === selected) || forumEvents[0];
  const query = useAsyncData(() => event ? listForumSubmissions(event.id) : Promise.resolve([]), event?.id || 'none');
  const fields = event?.form_schema || [];
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const table = useMemo(() => query.data || [], [query.data]);
  const mapping = useMemo(() => csvRows(table, fields), [table, fields]);

  function exportMapping() {
    if (event) downloadCsv(`anh-xa-ma-an-danh-${event.id}.csv`, mapping);
  }
  async function buildPackage(anonymousOnly: boolean) {
    if (!event) return;
    setBusy(true); setError('');
    try {
      const entries: ZipEntry[] = [];
      const personalFieldIds = new Set(fields.filter(field => field.type === 'team_members').map(field => field.id));
      const fileFields = fields.filter(field => field.type === 'file' && (!anonymousOnly || field.anonymous));
      for (const submission of table) {
        let anonymousFileIndex = 0;
        for (const field of fileFields) {
          const file = filesFrom(submission.answers[field.id])[0];
          if (!file) continue;
          if (anonymousOnly) {
            anonymousFileIndex += 1;
            await addPrivateFile(entries, file, `${submission.anonymous_code}/tai-lieu-phan-bien-${anonymousFileIndex}.${extension(file.name || field.id)}`);
          } else {
            await addPrivateFile(entries, file, `${submission.anonymous_code}/tep/${field.id}.${extension(file.name || field.id)}`);
          }
        }
        if (anonymousOnly) continue;
        for (const fieldId of personalFieldIds) {
          const members = Array.isArray(submission.answers[fieldId]) ? submission.answers[fieldId] as MemberValue[] : [];
          for (let index = 0; index < members.length; index += 1) {
            for (const attachment of ['portrait', 'student_card']) {
              const file = filesFrom(members[index][attachment])[0];
              if (file) await addPrivateFile(entries, file, `${submission.anonymous_code}/hanh-chinh/thanh-vien-${index + 1}-${attachment}.${extension(file.name || attachment)}`);
            }
          }
        }
        const safeAnswers = { ...submission.answers };
        for (const fieldId of personalFieldIds) delete safeAnswers[fieldId];
        entries.push({ name: `${submission.anonymous_code}/hanh-chinh/thong-tin-ho-so.json`, data: new TextEncoder().encode(JSON.stringify({ anonymous_code: submission.anonymous_code, user_id: submission.user_id, answers: safeAnswers }, null, 2)) });
      }
      if (!anonymousOnly) entries.push({ name: 'anh-xa-ma-an-danh.csv', data: new TextEncoder().encode('\ufeff' + mapping.map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n')) });
      if (!entries.length) throw new Error(anonymousOnly ? 'Chưa có tệp được đánh dấu ẩn danh để xuất.' : 'Chưa có hồ sơ để xuất.');
      saveBlob(buildZip(entries), anonymousOnly ? `phan-bien-an-danh-${event.id}.zip` : `ho-so-hanh-chinh-${event.id}.zip`);
    } catch (err) { setError(readableError(err)); } finally { setBusy(false); }
  }

  return <PortalLayout title="Hồ sơ Diễn đàn" subtitle="Theo dõi bài dự thi, tải gói phản biện đã ẩn danh và xuất bảng ánh xạ chỉ dành cho ban tổ chức.">
    <div className="page-actions"><a className="p-btn secondary" href="#/admin/tin-tuc">Tin tức – Sự kiện</a><a className="p-btn secondary" href="#/quan-ly-hoat-dong">Quản lý sự kiện</a></div>
    {eventsQuery.error && <Notice tone="error">{eventsQuery.error}</Notice>}{error && <Notice tone="error">{error}</Notice>}
    {forumEvents.length > 0 && <label className="forum-admin-select">Chọn sự kiện<select value={event?.id || ''} onChange={e => setSelected(e.target.value)}>{forumEvents.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
    {event && <><div className="page-actions"><div><strong>{table.length} hồ sơ</strong><p>Thông tin người nộp và tệp cá nhân chỉ hiển thị trong khu vực admin.</p></div><button className="p-btn secondary" disabled={!table.length || busy} onClick={exportMapping}><Download size={16} /> Xuất bảng ánh xạ CSV</button><button className="p-btn" disabled={!table.length || busy} onClick={() => { void buildPackage(true); }}><Download size={16} /> ZIP phản biện ẩn danh</button><button className="p-btn secondary" disabled={!table.length || busy} onClick={() => { void buildPackage(false); }}><Download size={16} /> ZIP hồ sơ hành chính</button></div>
      {query.loading ? <Notice>Đang tải hồ sơ…</Notice> : table.length ? <div className="p-table-wrap"><table className="p-table"><thead><tr><th>Mã ẩn danh / đề tài</th><th>Nhóm</th><th>Ngày nộp</th><th>Hồ sơ</th></tr></thead><tbody>{table.map(submission => <tr key={submission.id}><td><strong>{submission.anonymous_code}</strong><small>{titleFor(submission, fields) || 'Chưa điền tên đề tài'}</small></td><td>{membersFor(submission, fields).map(member => String(member.name || '')).filter(Boolean).join(', ') || '—'}</td><td>{dateLabel(submission.submitted_at)}</td><td><details><summary>Xem câu trả lời</summary><pre className="submission-answer">{JSON.stringify(submission.answers, null, 2)}</pre></details></td></tr>)}</tbody></table></div> : !query.error && <EmptyState title="Chưa có hồ sơ" description="Hồ sơ sẽ hiển thị tại đây sau khi người tham gia nộp biểu mẫu." />}</>}
    {!eventsQuery.loading && !forumEvents.length && <EmptyState title="Chưa có sự kiện thu hồ sơ" description="Tạo sự kiện Diễn đàn, thêm biểu mẫu bằng nút “Dùng mẫu hồ sơ Diễn đàn” rồi bật nhận hồ sơ." action={<a className="p-btn" href="#/quan-ly-hoat-dong/tao">Tạo sự kiện</a>} />}
  </PortalLayout>;
}
