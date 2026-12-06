import { database } from '../integrations/supabase/client';
import { callRpc } from './request';
import { legacyActivities } from '../lib/legacy-activities';
export interface Article {
    id: string;
    kind: 'news' | 'event';
    title: string;
    summary: string;
    body: string;
    published: boolean;
    pinned: boolean;
    created_at: string;
    updated_at: string;
    source_url?: string;
    slug?:string|null;
    published_at?:string|null;
}
export interface ArticleFile {
    id: string;
    article_id: string;
    kind: 'cover' | 'image' | 'attachment';
    path: string;
    file_name: string;
    url: string;
}
export async function listArticles(page = 0, search = '', kind = '', admin = false) { let q = database().from('network_articles').select('*', { count: 'exact' }).order('pinned', { ascending: false }).order('created_at', { ascending: false }).range(page * 12, page * 12 + 11); if (!admin)
    q = q.eq('published', true); if (kind)
    q = q.eq('kind', kind); if (search.trim())
    q = q.ilike('title', `%${search.replace(/[%_]/g, '')}%`); const { data, error, count } = await q; if (error)
    throw error; return { rows: data as Article[], total: count || 0 }; }
export async function articleFiles(id: string) { const { data, error } = await database().from('article_files').select('*').eq('article_id', id).order('created_at'); if (error)
    throw error; return Promise.all((data || []).map(async (f) => ({ ...f, url: await articleFileUrl(f.path) }))) as Promise<ArticleFile[]>; }
export async function articleFileUrl(path: string) { const { data, error } = await database().storage.from('article-files').createSignedUrl(path, 60); if (error)
    throw error; return data.signedUrl; }
export async function loadArticle(id: string) {
    const legacy = legacyActivities.find(a => a.id === id);
    if (legacy)
        return { article: { id, kind: 'event', title: legacy.title, summary: legacy.text, body: legacy.details.join('\n\n') + '\n\nĐây là chương trình đã được giới thiệu trên website SVNCKH. Thông tin chi tiết và cập nhật được đăng tại nguồn tham khảo bên dưới.', published: true, pinned: false, created_at: '', updated_at: '', source_url: legacy.source } as Article, files: [{ id: legacy.id, article_id: legacy.id, kind: 'cover', path: '', file_name: legacy.imageAlt, url: import.meta.env.BASE_URL + legacy.image }] as ArticleFile[] };
    const { data, error } = await database().from('network_articles').select('*').eq(/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id)?'id':'slug', id).single();
    if (error)
        throw error;
    return { article: data as Article, files: await articleFiles(data.id) };
}
export const saveArticle = (id: string | undefined, payload: Omit<Article, 'id' | 'created_at' | 'updated_at'>) => callRpc<string>('save_network_article', { p_id: id || null, p_payload: payload });
export async function uploadArticleFile(id: string, kind: ArticleFile['kind'], file: File) { const types = kind === 'attachment' ? ['application/pdf'] : ['image/jpeg', 'image/png', 'image/webp']; if (!types.includes(file.type) || !file.size || file.size > 10 * 1024 * 1024)
    throw new Error('Ảnh JPG/PNG/WebP hoặc văn bản PDF theo loại đã chọn, tối đa 10 MB.'); const path = `${id}/${crypto.randomUUID()}.${file.type === 'application/pdf' ? 'pdf' : file.type.split('/')[1]}`; const { error } = await database().storage.from('article-files').upload(path, file, { upsert: false, contentType: file.type }); if (error)
    throw error; await callRpc('attach_article_file', { p_id: id, p_kind: kind, p_path: path, p_name: file.name }); }
