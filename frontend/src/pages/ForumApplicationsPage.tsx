import { FORUM_TITLE } from '../lib/forum';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { PortalLayout, Notice, EmptyState } from '../components/PortalLayout';
import { useAsyncData } from '../hooks/useAsyncData';
import { listForumApplications, loadForum, saveForum, submitForum, uploadForumFile, validateForumFile, forumDocumentUrl, getForumSettings, respondForum } from '../services/forum.service';
import { emptyForum, newForumMember, forumDocumentLabels, forumFields, forumLabels, forumOpen, FORUM_PATH, type ForumPayload, type ForumDocument, type ForumMember } from '../lib/forum';
import { readableError } from '../lib/errors';
import { dateLabel } from '../types/domain';
export default function ForumApplicationsPage() {
    const auth = useAuth();
    const [selected, setSelected] = useState<string | null>(null), [page, setPage] = useState(0);
    const query = useAsyncData(() => listForumApplications(page), 'my-forum:' + page + auth.session?.user.id);
    const settings = useAsyncData(getForumSettings, 'forum-settings');
    return <PortalLayout title={`Hồ sơ ${FORUM_TITLE}`} subtitle="Nộp đề tài, bổ sung hồ sơ và theo dõi kết quả xét chọn."><a href={`#${FORUM_PATH}`}>← Thông tin và Thể lệ Diễn đàn</a>{selected === null ? <><div className="page-actions"><button className="p-btn" disabled={!forumOpen(settings.data)} onClick={() => setSelected('')}>Tạo hồ sơ Diễn đàn</button><button className="p-btn secondary" onClick={query.reload}>Cập nhật</button></div>{!settings.loading && !forumOpen(settings.data) && <Notice>Chưa mở hoặc đã đóng nhận hồ sơ mới. Hồ sơ cần bổ sung vẫn được gửi lại trong hạn riêng.</Notice>}{(query.error || settings.error) && <Notice tone="error">{query.error || settings.error}</Notice>}{query.loading ? <Notice>Đang tải hồ sơ…</Notice> : query.data?.rows.length ? <div className="application-picker">{query.data.rows.map(a => <button key={a.id} onClick={() => setSelected(a.id)}><span><strong>{a.payload.title || 'Đề tài chưa đặt tên'}</strong><small>{a.code} · {dateLabel(a.created_at)}</small></span><span>{forumLabels[a.status]}</span></button>)}</div> : !query.error && <EmptyState title="Chưa có hồ sơ" description="Bạn có thể đăng ký cá nhân hoặc nhóm tối đa 3 sinh viên."/>}<div className="page-actions"><button disabled={!page} onClick={() => setPage(page - 1)}>Trang trước</button><span>Trang {page + 1}</span><button disabled={(page + 1) * 25 >= (query.data?.total || 0)} onClick={() => setPage(page + 1)}>Trang sau</button></div></> : <ForumLoader key={selected} id={selected} onBack={() => { setSelected(null); query.reload(); }}/>}</PortalLayout>;
}
function ForumLoader({ id, onBack }: {
    id: string;
    onBack: () => void;
}) { const q = useAsyncData(() => id ? loadForum(id) : Promise.resolve(null), id || 'new'); return <>{q.loading ? <Notice>Đang tải…</Notice> : q.error ? <><Notice tone="error">{q.error}</Notice><button onClick={onBack}>Quay lại</button></> : <ForumEditor initial={q.data} onBack={onBack}/>}</>; }
type Details = Awaited<ReturnType<typeof loadForum>>;
function ForumEditor({ initial, onBack }: {
    initial: Details | null;
    onBack: () => void;
}) {
    const auth = useAuth();
    const [id, setId] = useState(initial?.application.id);
    const [data, setData] = useState<ForumPayload>(() => initial?.application.payload || emptyForum());
    const [details, setDetails] = useState(initial), [pending, setPending] = useState<Record<string, {
        kind: ForumDocument['kind'];
        member: string;
        file: File;
    }>>({});
    const [busy, setBusy] = useState(false), [error, setError] = useState(''), [message, setMessage] = useState('');
    const app = details?.application;
    const editable = !app || app.status === 'draft' || (app.status === 'need_revision' && Date.parse(app.revision_deadline || '') > Date.now());
    const patch = (value: Partial<ForumPayload>) => setData(d => ({ ...d, ...value }));
    const member = (memberId: string, value: Partial<ForumMember>) => patch({ members: data.members.map(m => m.id === memberId ? { ...m, ...value } : m) });
    function choose(kind: ForumDocument['kind'], memberId: string, file?: File) { if (!file)
        return; try {
        validateForumFile(file, kind);
        setPending(p => ({ ...p, [kind + memberId]: { kind, member: memberId, file } }));
        setError('');
    }
    catch (e) {
        setError(readableError(e));
    } }
    async function save(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const send = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'send'; setBusy(true); setError(''); setMessage(''); try {
        const saved = await saveForum(id, data);
        setId(saved);
        for (const [key, p] of Object.entries(pending)) {
            await uploadForumFile(saved, auth.session!.user.id, p.kind, p.member, p.file);
            setPending(old => { const next = { ...old }; delete next[key]; return next; });
        }
        if (send)
            await submitForum(saved);
        setDetails(await loadForum(saved));
        setMessage(send ? 'Đã tiếp nhận hồ sơ. Việc nộp hồ sơ chưa đồng nghĩa được chọn tham dự.' : 'Đã lưu nháp.');
    }
    catch (e) {
        setError(readableError(e));
        if (id) {
            try {
                setDetails(await loadForum(id));
            }
            catch { /* Keep form values and pending files on a connection failure. */ }
        }
    }
    finally {
        setBusy(false);
    } }
    async function view(path: string) { try {
        window.open(await forumDocumentUrl(path), '_blank', 'noopener,noreferrer');
    }
    catch (e) {
        setError(readableError(e));
    } }
    async function respond(value: string) { if (!id)
        return; setBusy(true); try {
        await respondForum(id, value);
        setDetails(await loadForum(id));
        setMessage('Đã ghi nhận phản hồi của nhóm.');
    }
    catch (e) {
        setError(readableError(e));
    }
    finally {
        setBusy(false);
    } }
    function fileInput(kind: ForumDocument['kind'], memberId = '', label = '') { const attached = details?.documents.find(d => d.kind === kind && d.member_id === memberId); return <label>{label}<input type="file" accept={['abstract', 'supervisor'].includes(kind) ? '.pdf,application/pdf' : 'image/jpeg,image/png,image/webp'} onChange={e => choose(kind, memberId, e.target.files?.[0])}/><small>{pending[kind + memberId]?.file.name || attached?.file_name || 'Chưa có tệp'} · tối đa 10 MB</small>{['portrait','student_card'].includes(kind)&&<ForumImagePreview file={pending[kind+memberId]?.file} path={attached?.path}/>}</label>; }
    return <section className="p-card forum-editor"><button className="text-button" disabled={busy} onClick={onBack}>← Hồ sơ của tôi</button>{app && <p><strong>{app.code}</strong> · {forumLabels[app.status]} · phiên bản {app.version}</p>}{app?.revision_deadline && app.status === 'need_revision' && <Notice>Hạn bổ sung: {dateLabel(app.revision_deadline)}. Chỉ bổ sung một lần.</Notice>}{error && <Notice tone="error">{error}</Notice>}{message && <Notice tone="success">{message}</Notice>}{app?.note && <Notice>{app.note}</Notice>}<form className="p-form" onSubmit={e => { void save(e); }}><fieldset disabled={busy || !editable}><p>Các thông tin thành viên, 02–03 câu hỏi, minh chứng và cam kết cần đủ khi gửi. Giới thiệu ngắn và CLB trực thuộc là tùy chọn. Bạn có thể lưu nháp khi chưa hoàn thiện.</p><h2>1. Đề tài và câu hỏi gửi Hội đồng</h2><label>Tên đề tài<input value={data.title} maxLength={180} onChange={e => patch({ title: e.target.value })}/></label><label>Lĩnh vực<select value={data.field} onChange={e => patch({ field: e.target.value })}>{forumFields.map(f => <option key={f}>{f}</option>)}</select></label><label>Giới thiệu ngắn / kết quả bước đầu<textarea value={data.summary} maxLength={5000} rows={4} onChange={e => patch({ summary: e.target.value })}/></label>{data.questions.map((q, i) => <label key={i}>Câu hỏi {i + 1} gửi Hội đồng<input value={q} maxLength={1000} onChange={e => patch({ questions: data.questions.map((v, j) => i === j ? e.target.value : v) })}/></label>)}<button type="button" className="text-button" onClick={() => patch({ questions: data.questions.length === 2 ? [...data.questions, ''] : data.questions.slice(0, 2) })}>{data.questions.length === 2 ? '+ Thêm câu hỏi thứ ba' : 'Bỏ câu hỏi thứ ba'}</button><h2>2. Nhóm sinh viên (01–03 người)</h2>{data.members.map((m, i) => <section className="forum-member" key={m.id}><h3>Sinh viên {i + 1}</h3><div className="form-grid">{([['name', 'Họ và tên'], ['university', 'Trường / học viện / cao đẳng'], ['major', 'Ngành học'], ['year', 'Năm học'], ['email', 'Email'], ['student_id', 'Mã sinh viên'], ['club', 'CLB trực thuộc (nếu có)']] as const).map(([key, label]) => <label key={key}>{label}<input type={key === 'email' ? 'email' : 'text'} value={m[key]} maxLength={180} onChange={e => member(m.id, { [key]: e.target.value })}/></label>)}</div><label className="p-checkbox"><input type="radio" name="presenter" checked={m.presenter} onChange={() => patch({ members: data.members.map(x => ({ ...x, presenter: x.id === m.id })) })}/>Đại diện trình bày (chỉ một hồ sơ/sinh viên)</label><div className="form-grid">{fileInput('portrait', m.id, 'Ảnh chân dung')}{fileInput('student_card', m.id, 'Ảnh thẻ sinh viên còn hiệu lực')}</div>{data.members.length > 1 && <button type="button" className="text-button" onClick={() => { patch({ members: data.members.filter(x => x.id !== m.id) }); setPending(p => Object.fromEntries(Object.entries(p).filter(([, v]) => v.member !== m.id))); }}>Xóa sinh viên này</button>}</section>)}{data.members.length < 3 && <button type="button" className="p-btn secondary" onClick={() => patch({ members: [...data.members, newForumMember()] })}>+ Thêm sinh viên</button>}<h2>3. Tóm tắt mở rộng và xác nhận giảng viên</h2><p>Tóm tắt PDF 02–04 trang, IEEE hai cột, tiếng Việt/Anh. Không ghi tên tác giả hoặc trường, kiểm tra cả metadata PDF. Đủ vấn đề, công trình liên quan, phương pháp, kết quả bước đầu, kế hoạch và 02–03 câu hỏi.</p><div className="document-links"><a href="https://www.ieee.org/conferences/publishing/templates.html" target="_blank" rel="noreferrer">Mẫu IEEE</a><a href="#/tai-lieu/xac-nhan-giang-vien" target="_blank">Mẫu xác nhận giảng viên</a></div>{fileInput('abstract', '', 'Tóm tắt mở rộng ẩn danh (PDF)')}{fileInput('supervisor', '', 'Xác nhận giảng viên có chữ ký (PDF)')}<h2>4. Xác nhận và cam kết</h2>{([['research_confirmed', 'Công trình đang tiến hành, do sinh viên trực tiếp thực hiện và đã có kết quả bước đầu.'], ['unpublished_confirmed', 'Công trình chưa được chấp nhận đăng toàn văn tại bất kỳ hội nghị hoặc tạp chí nào.'], ['attendance_confirmed', 'Người trình bày cam kết tham dự trực tiếp tại VinUni ngày 19/12/2026 nếu được lựa chọn.'], ['rules_confirmed', 'Tôi đã đọc Thể lệ, thông tin kê khai đúng và đã có xác nhận của giảng viên về trình bày công khai, không vi phạm bảo mật.'], ['privacy_confirmed', 'Tôi đồng ý để BTC xử lý thông tin và minh chứng phục vụ tiếp nhận, xét chọn và tổ chức Diễn đàn; dữ liệu sinh viên không công khai mặc định.']] as const).map(([key, label]) => <label className="p-checkbox" key={key}><input type="checkbox" checked={data[key]} onChange={e => patch({ [key]: e.target.checked })}/><span>{label}</span></label>)}<a href="#/tai-lieu/the-le" target="_blank">Đọc toàn bộ Thể lệ</a>{editable && <div className="form-actions"><button className="p-btn" value="send">{busy ? 'Đang xử lý…' : app?.status === 'need_revision' ? 'Gửi bổ sung' : 'Gửi hồ sơ xét chọn'}</button><button className="p-btn secondary" value="draft" formNoValidate>Lưu nháp</button></div>}</fieldset></form>{Boolean(details?.documents.length) && <><h2>Tệp đã lưu (mới nhất trước)</h2><ul className="document-list">{details?.documents.map(d => <li key={d.id}><button className="text-button" onClick={() => { void view(d.path); }}>{d.file_name}</button><small>{forumDocumentLabels[d.kind]} · {dateLabel(d.created_at)}</small></li>)}</ul></>}{app?.status === 'selected' && <section><h2>Xác nhận tham dự</h2><p>{app.response ? forumLabels[app.response] : 'Nhóm vui lòng xác nhận để BTC chuẩn bị.'}</p><div className="page-actions"><button className="p-btn" disabled={busy} onClick={() => { void respond('accepted'); }}>Nhóm xác nhận tham dự</button><button className="p-btn secondary" disabled={busy} onClick={() => { void respond('declined'); }}>Nhóm không thể tham dự</button></div></section>}{Boolean(details?.history.length) && <><h2>Lịch sử xử lý</h2><ol className="history-list">{details?.history.map(h => <li key={h.id}><strong>{forumLabels[h.status] || h.status}</strong><p>{h.note}</p><small>{dateLabel(h.created_at)}</small></li>)}</ol></>}</section>;
}

function ForumImagePreview({file,path}:{file?:File;path?:string}){const [url,setUrl]=useState('');useEffect(()=>{let alive=true;setUrl('');if(file){const preview=URL.createObjectURL(file);setUrl(preview);return()=>{URL.revokeObjectURL(preview);};}if(path)void forumDocumentUrl(path).then(value=>{if(alive)setUrl(value);}).catch(()=>{});return()=>{alive=false;};},[file,path]);return url?<img className="evidence-preview" src={url} alt="Xem trước ảnh minh chứng sinh viên"/>:null;}
