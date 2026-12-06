import { database } from '../integrations/supabase/client';
import { callRpc } from './request';
import type { ForumApplication, ForumPayload, ForumDocument, ForumHistory, ForumReview } from '../lib/forum';
export async function getForumSettings() { const { data, error } = await database().from('forum_settings').select('*').eq('id', '2026').single(); if (error)
    throw error; return data as {
    accepting: boolean;
    opens_at: string;
    closes_at: string;
}; }
export async function listForumApplications(page = 0, search = '', status = '') { let q = database().from('forum_applications').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(page * 25, page * 25 + 24); if (status)
    q = q.eq('status', status); if (search.trim())
    q = q.ilike('code', `%${search.replace(/[%_]/g, '')}%`); const { data, error, count } = await q; if (error)
    throw error; return { rows: data as ForumApplication[], total: count || 0 }; }
export async function loadForum(id: string) { const results = await Promise.all([database().from('forum_applications').select('*').eq('id', id).single(), database().from('forum_documents').select('*').eq('application_id', id).order('created_at', { ascending: false }), database().from('forum_history').select('*').eq('application_id', id).order('created_at'), database().from('forum_reviews').select('*').eq('application_id', id).order('created_at'), database().from('forum_mail_jobs').select('id,status,attempts,last_error,created_at').eq('application_id', id).order('created_at')]); for (const r of results)
    if (r.error)
        throw r.error; return { application: results[0].data as ForumApplication, documents: results[1].data as ForumDocument[], history: results[2].data as ForumHistory[], reviews: results[3].data as ForumReview[], delivery: results[4].data as {
        id: string;
        status: string;
        attempts: number;
        last_error: string | null;
        created_at: string;
    }[] }; }
export const saveForum = (id: string | undefined, payload: ForumPayload) => callRpc<string>('save_forum_application', { p_id: id || null, p_payload: payload });
export const submitForum = (id: string) => callRpc('submit_forum_application', { p_id: id });
export const reviewForum = (id: string, status: string, note: string, checked: boolean) => callRpc('review_forum_application', { p_id: id, p_status: status, p_note: note, p_anonymous: checked });
export const recordReview = (id: string, reviewer: string, university: string, scores: number[], comment: string, confirmed: boolean) => callRpc('record_forum_review', { p_id: id, p_reviewer: reviewer, p_university: university, p_scores: scores, p_comment: comment, p_no_conflict: confirmed });
export const respondForum = (id: string, response: string) => callRpc('respond_forum_invitation', { p_id: id, p_response: response });
export const configureForum = (accepting: boolean) => callRpc('configure_forum', { p_accepting: accepting });
export const recordCouncilScore = (id: string, score: number, note: string) => callRpc('record_forum_council_score', { p_id: id, p_score: score, p_note: note });
export const forumRanking = (page: number) => callRpc<{
    id: string;
    code: string;
    title: string;
    status: string;
    council_score: number | null;
    two_review_average: number | null;
    review_count: number;
    min_score: number;
    max_score: number;
}[]>('forum_ranking', { p_page: page });
export function validateForumFile(file: File, kind: ForumDocument['kind']) { const pdf = ['abstract', 'supervisor'].includes(kind); const allowed = pdf ? ['application/pdf'] : ['image/jpeg', 'image/png', 'image/webp']; if (!allowed.includes(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024)
    throw new Error(pdf ? 'Cần tệp PDF, tối đa 10 MB.' : 'Cần ảnh JPG, PNG hoặc WebP, tối đa 10 MB.'); }
export async function uploadForumFile(id: string, userId: string, kind: ForumDocument['kind'], member: string, file: File) { validateForumFile(file, kind); const extension = file.type === 'application/pdf' ? 'pdf' : file.type.split('/')[1]; const path = `${id}/${userId}/${crypto.randomUUID()}.${extension}`; const { error } = await database().storage.from('forum-private').upload(path, file, { upsert: false, contentType: file.type }); if (error)
    throw error; await callRpc('attach_forum_document', { p_application: id, p_kind: kind, p_member: member, p_path: path, p_name: file.name }); }
export async function forumDocumentUrl(path: string) { const { data, error } = await database().storage.from('forum-private').createSignedUrl(path, 60); if (error)
    throw error; return data.signedUrl; }
export async function downloadAnonymousPaper(application: ForumApplication, document: ForumDocument) { await callRpc('log_forum_export', { p_id: application.id }); const { data, error } = await database().storage.from('forum-private').download(document.path); if (error)
    throw error; const url = URL.createObjectURL(data); const link = documentOwnerLink(url, `${application.code}-v${application.version}.pdf`); link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
function documentOwnerLink(url: string, name: string) { const link = window.document.createElement('a'); link.href = url; link.download = name; return link; }
