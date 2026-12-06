import { ArticleBody } from '../components/ArticleBody';
import { legacyActivities } from '../lib/legacy-activities';
import { useState, type FormEvent } from 'react';
import { PortalLayout, Notice, EmptyState } from '../components/PortalLayout';
import { useAsyncData } from '../hooks/useAsyncData';
import { listArticles, loadArticle, articleFiles, articleFileUrl, saveArticle, uploadArticleFile, type Article, type ArticleFile } from '../services/content.service';
import { listEvents } from '../services/events.service';
import { EventCard } from './EventsPage';
import { ForumCallout } from './ForumInfoPage';
import { dateLabel } from '../types/domain';
import { readableError } from '../lib/errors';
export function ArticleCard({ article }: {
    article: Article;
}) { const q = useAsyncData(() => articleFiles(article.id), article.id); const cover = q.data?.filter(f => f.kind === 'cover').slice(-1)[0]; return <article className="p-card news-card">{cover && <a href={`#/tin-tuc/${article.slug||article.id}`}><img src={cover.url} alt={article.title} loading="lazy"/></a>}<span>{article.kind === 'news' ? 'TIN TỨC' : 'SỰ KIỆN'} · {dateLabel(article.published_at||article.created_at)}</span><h3><a href={`#/tin-tuc/${article.slug||article.id}`}>{article.title}</a></h3><p>{article.summary}</p><a href={`#/tin-tuc/${article.slug||article.id}`}>Xem chi tiết ↗</a></article>; }
export function LatestArticles() { const q = useAsyncData(() => listArticles(), 'latest-news'); return q.data?.rows.length ? <div className="news-grid">{q.data.rows.slice(0, 3).map(a => <ArticleCard key={a.id} article={a}/>)}</div> : null; }
export default function NewsPage() { const [page, setPage] = useState(0), [search, setSearch] = useState(''), [kind, setKind] = useState(''); const q = useAsyncData(() => listArticles(page, search, kind), `${page}:${search}:${kind}`); const events = useAsyncData(listEvents, 'legacy-events'); return <PortalLayout title="Tin tức – Sự kiện" subtitle="Thông tin, chương trình và cơ hội dành cho cộng đồng nghiên cứu trẻ."><ForumCallout /><div className="table-toolbar"><label>Tìm bài viết<input type="search" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }}/></label><label>Chuyên mục<select value={kind} onChange={e => { setKind(e.target.value); setPage(0); }}><option value="">Tất cả</option><option value="news">Tin tức</option><option value="event">Sự kiện</option></select></label></div>{q.loading ? <Notice>Đang tải tin bài…</Notice> : q.error ? <Notice>Tin bài đang được cập nhật. Bạn vẫn có thể xem thông tin và nộp hồ sơ Diễn đàn ở trên.</Notice> : q.data?.rows.length ? <div className="news-grid">{q.data.rows.map(a => <ArticleCard key={a.id} article={a}/>)}</div> : <EmptyState title="Các tin mới đang được chuẩn bị" description="Theo dõi Diễn đàn SVNCKH 2026 và các chương trình của Mạng lưới."/>}<div className="page-actions"><button disabled={!page} onClick={() => setPage(page - 1)}>Trang trước</button><span>Trang {page + 1}</span><button disabled={(page + 1) * 12 >= (q.data?.total || 0)} onClick={() => setPage(page + 1)}>Trang sau</button></div>{page === 0 && kind !== 'news' && <section><h2>Các chương trình đã giới thiệu</h2><div className="news-grid">{legacyActivities.filter(a => (a.title + ' ' + a.text).toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi'))).map(a => <article className="p-card news-card" key={a.id}><a href={`#/tin-tuc/${a.id}`}><img src={import.meta.env.BASE_URL + a.image} alt={a.imageAlt}/></a><span>{a.tag}</span><h3>{a.title}</h3><p>{a.text}</p><a href={`#/tin-tuc/${a.id}`}>Xem chi tiết ↗</a></article>)}</div></section>}{!search && kind !== 'news' && Boolean(events.data?.length) && <section><h2>Các chương trình đã công bố</h2><div className="events-grid">{events.data?.map(e => <EventCard key={e.id} event={e}/>)}</div></section>}</PortalLayout>; }
export function NewsDetailPage({ id }: {
    id: string;
}) { const q = useAsyncData(() => loadArticle(id), id); const [error, setError] = useState(''); async function open(f: ArticleFile) { try {
    window.open(await articleFileUrl(f.path), '_blank', 'noopener,noreferrer');
}
catch (e) {
    setError(readableError(e));
} } const a = q.data?.article; return <PortalLayout title={a?.title || 'Bài viết'}><a href="#/su-kien">← Tin tức – Sự kiện</a>{(q.error || error) && <Notice tone="error">{q.error || error}</Notice>}{q.loading && <Notice>Đang tải…</Notice>}{a && <article className="p-card document-reader"><p>{a.published ? 'Đã công bố' : 'BẢN NHÁP'} · {a.created_at ? dateLabel(a.published_at||a.created_at) : 'Tư liệu chương trình'}</p><p>{a.summary}</p>{q.data?.files.filter(f => f.kind === 'cover').slice(-1).map(f => <img className="article-image" key={f.id} src={f.url} alt={a.title}/>)}<ArticleBody body={a.body}/>{q.data?.files.filter(f => f.kind === 'image').map(f => <figure key={f.id}><img className="article-image" src={f.url} alt={f.file_name}/></figure>)}<h2>Văn bản đính kèm</h2><ul>{q.data?.files.filter(f => f.kind === 'attachment').map(f => <li key={f.id}><button className="text-button" onClick={() => { void open(f); }}>{f.file_name} ↗</button></li>)}</ul>{a.source_url && <p><a href={a.source_url} target="_blank" rel="noreferrer">Đọc thông tin tại nguồn tham khảo ↗</a></p>}{a.updated_at && <small>Cập nhật: {dateLabel(a.updated_at)}</small>}</article>}</PortalLayout>; }
export function NewsAdminPage() { const [id, setId] = useState<string | null>(null), [page, setPage] = useState(0); const q = useAsyncData(() => listArticles(page, '', '', true), 'admin-articles:' + page); return <PortalLayout title="Quản lý Tin tức – Sự kiện">{id === null ? <><button className="p-btn" onClick={() => setId('')}>Soạn bài mới</button>{q.error && <Notice tone="error">{q.error}</Notice>}<div className="application-picker">{q.data?.rows.map(a => <button key={a.id} onClick={() => setId(a.id)}><strong>{a.title}</strong><span>{a.published ? 'Đã công bố' : 'Bản nháp'}{a.pinned ? ' · Đã ghim' : ''}</span></button>)}</div><div className="page-actions"><button disabled={!page} onClick={() => setPage(page - 1)}>Trang trước</button><span>Trang {page + 1}</span><button disabled={(page + 1) * 12 >= (q.data?.total || 0)} onClick={() => setPage(page + 1)}>Trang sau</button></div></> : <ArticleEditor key={id} id={id} onBack={() => { setId(null); q.reload(); }}/>}</PortalLayout>; }
function ArticleEditor({ id, onBack }: {
    id: string;
    onBack: () => void;
}) { const q = useAsyncData(() => id ? loadArticle(id) : Promise.resolve(null), id || 'new'); return q.loading ? <Notice>Đang tải…</Notice> : q.error ? <><Notice tone="error">{q.error}</Notice><button onClick={onBack}>Quay lại</button></> : <ArticleEditorForm initial={q.data?.article} onBack={onBack}/>; }
function ArticleEditorForm({ initial, onBack }: {
    initial?: Article;
    onBack: () => void;
}) {
    const [id, setId] = useState(initial?.id), [kind, setKind] = useState<'news' | 'event'>(initial?.kind || 'news'), [body, setBody] = useState(initial?.body || ''), [preview, setPreview] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [message, setMessage] = useState('');
    async function save(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); setBusy(true); setError(''); setMessage(''); try {
        const payload = { kind, title: String(f.get('title')), summary: String(f.get('summary')), slug:String(f.get('slug')||''), body, published: false, pinned: f.get('pinned') === 'on' };
        const saved = await saveArticle(id, payload);
        setId(saved);
        for (const k of ['cover', 'image', 'attachment'] as const) {
            const files = f.getAll(k) as File[];
            for (const file of files)
                if (file.size)
                    await uploadArticleFile(saved, k, file);
        }
        const publish = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'publish';
        if (publish)
            await saveArticle(saved, { ...payload, published: true });
        form.querySelectorAll<HTMLInputElement>('input[type=file]').forEach(input => { input.value = ''; });
        setMessage(publish ? 'Đã công bố bài viết.' : 'Đã lưu bản nháp; bài đã gỡ khỏi danh sách công khai.');
    }
    catch (err) {
        setError(readableError(err));
    }
    finally {
        setBusy(false);
    } }
    return <section className="p-card"><button className="text-button" disabled={busy} onClick={onBack}>← Danh sách bài</button>{error && <Notice tone="error">{error}</Notice>}{message && <Notice tone="success">{message}</Notice>}{id && <p><a href={`#/tin-tuc/${id}`} target="_blank">Xem bài đã lưu ↗</a></p>}<form className="p-form" onSubmit={e => { void save(e); }}><fieldset disabled={busy}><label>Chuyên mục<select value={kind} onChange={e => setKind(e.target.value as 'news' | 'event')}><option value="news">Tin tức</option><option value="event">Sự kiện</option></select></label><label>Tiêu đề<input name="title" defaultValue={initial?.title} required minLength={5} maxLength={180}/></label><label>Đường dẫn tùy chọn<input name="slug" defaultValue={initial?.slug||''} maxLength={180} pattern="[a-z][a-z0-9]*(-[a-z0-9]+)*" placeholder="ten-bai-viet"/><small>Chữ thường không dấu, số và dấu gạch nối; bắt đầu bằng chữ. Để trống để dùng mã bài ổn định.</small></label><label>Mô tả ngắn<textarea name="summary" defaultValue={initial?.summary} maxLength={1000}/></label><label>Nội dung<textarea value={body} onChange={e => setBody(e.target.value)} required minLength={20} maxLength={100000} rows={15}/><small>Dùng dòng trống để ngăn đoạn, ## cho đề mục, - cho danh sách. Nội dung HTML không được thực thi.</small></label><button type="button" className="text-button" onClick={() => setPreview(!preview)}>{preview ? 'Đóng xem trước' : 'Xem trước nội dung'}</button>{preview && <ArticleBody body={body}/>}<label>Ảnh bìa<input name="cover" type="file" accept="image/jpeg,image/png,image/webp"/></label><label>Ảnh trong bài<input name="image" type="file" multiple accept="image/jpeg,image/png,image/webp"/></label><label>Văn bản PDF đính kèm<input name="attachment" type="file" multiple accept="application/pdf,.pdf"/></label><small>Tối đa 10 MB mỗi tệp. Tệp cũ được giữ khi bổ sung ảnh/văn bản mới.</small><label className="p-checkbox"><input type="checkbox" name="pinned" defaultChecked={initial?.pinned}/>Ghim bài lên đầu</label><div className="form-actions"><button className="p-btn" value="publish">Lưu và công bố</button><button className="p-btn secondary" value="draft">Lưu nháp / Gỡ công khai</button></div></fieldset></form></section>;
}
