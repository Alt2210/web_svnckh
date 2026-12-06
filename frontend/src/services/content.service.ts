import { database } from '../integrations/supabase/client';
import { callRpc } from './request';
import type { NetworkEvent } from '../types/domain';

export interface NewsPost { id: string; title: string; category: string; summary: string; body: string; cover_path: string; status: 'draft'|'published'; is_featured: boolean; published_at: string|null; created_at: string; is_demo?: boolean; demo_image?: string }
export interface ContentDocument { id: string; path: string; file_name: string; created_at: string }
export interface FormField { id: string; label: string; type: 'text'|'textarea'|'select'|'radio'|'checkboxes'|'file'|'team_members'|'consent'; required: boolean; section?: string; options?: string[]; accept?: string; max_size_mb?: number; anonymous?: boolean }
export interface ForumSubmission { id: string; anonymous_code: string; user_id: string; answers: Record<string, unknown>; status: string; submitted_at: string }
export interface ContentFeed { events: NetworkEvent[]; news: NewsPost[]; demo_mode?: boolean }

const demoNews: NewsPost[] = [
  { id:'demo-forum-announcement', title:'Diễn đàn SVNCKH 2026 sắp diễn ra tại VinUni', category:'Diễn đàn', summary:'Diễn đàn dự kiến tổ chức ngày 19/12/2026 tại Trường Đại học VinUni. Hạn nhận hồ sơ là ngày 10/12/2026.', body:'', cover_path:'', status:'published', is_featured:false, published_at:'2026-12-06T08:00:00+07:00', created_at:'2026-12-06T08:00:00+07:00', is_demo:true, demo_image:`${import.meta.env.BASE_URL}assets/statement/social-science-talk.jpg` },
  { id:'demo-forum-submission', title:'Chuẩn bị hồ sơ tham dự Diễn đàn SVNCKH 2026', category:'Hướng dẫn tham dự', summary:'Xem thông tin chương trình và các yêu cầu hồ sơ dự kiến trước hạn nhận hồ sơ 10/12/2026.', body:'', cover_path:'', status:'published', is_featured:false, published_at:'2026-12-05T08:00:00+07:00', created_at:'2026-12-05T08:00:00+07:00', is_demo:true, demo_image:`${import.meta.env.BASE_URL}assets/statement/research-awards.jpg` },
];

function missingNewsSchema(error: {code?:string;message?:string}) {
  const message=error.message||'';
  return (error.code==='PGRST205'||/could not find the table/i.test(message))&&/public\.news_posts/i.test(message);
}

export async function listContentFeed(): Promise<ContentFeed> {
  const [events, news] = await Promise.all([
    database().from('events').select('*').in('status', ['published','completed','cancelled']).order('starts_at').limit(200),
    database().from('news_posts').select('*').eq('status','published').order('published_at',{ascending:false}).limit(200),
  ]);
  if (events.error) throw events.error;
  if (news.error&&!missingNewsSchema(news.error)) throw news.error;
  const missingNewsTable=Boolean(news.error&&missingNewsSchema(news.error));
  return { events: (events.data||[]) as NetworkEvent[], news: missingNewsTable?demoNews:(news.data||[]) as NewsPost[], demo_mode:missingNewsTable };
}
export async function listNewsPosts(admin = false) {
  let request = database().from('news_posts').select('*').order('updated_at',{ascending:false}).limit(200);
  if (!admin) request = request.eq('status','published');
  const {data,error} = await request;
  if(error) throw error;
  return (data||[]) as NewsPost[];
}
export async function loadNewsPost(id:string) {
  const [{data:post,error},{data:documents,error:docsError}] = await Promise.all([
    database().from('news_posts').select('*').eq('id',id).maybeSingle(),
    database().from('news_documents').select('*').eq('post_id',id).order('created_at'),
  ]);
  if(error) throw error; if(docsError) throw docsError; if(!post) throw new Error('Không tìm thấy bài viết.');
  return {post:post as NewsPost,documents:documents as ContentDocument[]};
}
export async function loadEventDocuments(id:string) {
  const {data,error}=await database().from('event_documents').select('*').eq('event_id',id).order('created_at');
  if(error) throw error; return (data||[]) as ContentDocument[];
}
export async function loadForumEvent() {
  const {data,error}=await database().from('events').select('*').ilike('title','Diễn đàn SVNCKH 2026').maybeSingle();
  if(error) throw error; return data as NetworkEvent|null;
}
export async function findEventById(id:string) { const {data,error}=await database().from('events').select('*').eq('id',id).maybeSingle(); if(error)throw error; return data as NetworkEvent|null; }
export const saveNewsPost=(id:string|undefined,payload:Record<string,unknown>)=>callRpc<string>('save_news_post',{p_id:id||null,p_payload:payload});
export const setFeatured=(type:'news'|'event',id:string)=>callRpc('set_featured_content',{p_type:type,p_id:id});
export const saveEventForm=(event:string,enabled:boolean,fields:FormField[],opensAt:string|null,closesAt:string|null)=>callRpc('save_event_form',{p_event:event,p_enabled:enabled,p_fields:fields,p_opens_at:opensAt,p_closes_at:closesAt});
export const submitForumApplication=(event:string,answers:Record<string,unknown>)=>callRpc<string>('submit_event_application',{p_event:event,p_answers:answers});
export const listForumSubmissions=(event:string)=>callRpc<ForumSubmission[]>('admin_event_submissions',{p_event:event});

export async function uploadPublicContent(file:File) {
  const ext=file.name.split('.').pop()?.toLowerCase()||'bin';
  const path=`content/${crypto.randomUUID()}.${ext}`;
  const {error}=await database().storage.from('public-content').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
  if(error) throw error; return path;
}
export function publicContentUrl(path:string) {
  const {data}=database().storage.from('public-content').getPublicUrl(path); return data.publicUrl;
}
export const attachContentDocument=(type:'news'|'event',id:string,path:string,name:string)=>callRpc<string>('attach_content_document',{p_type:type,p_id:id,p_path:path,p_file_name:name});
export async function uploadForumFile(userId:string,eventId:string,file:File) {
  const ext=file.name.split('.').pop()?.toLowerCase()||'bin';
  const path=`${userId}/${eventId}/${crypto.randomUUID()}.${ext}`;
  const {error}=await database().storage.from('forum-private').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
  if(error) throw error; return {path,name:file.name,size:file.size,type:file.type};
}
export async function privateForumUrl(path:string) {
  const {data,error}=await database().storage.from('forum-private').createSignedUrl(path,120);
  if(error) throw error; return data.signedUrl;
}
export async function loadFormSubmission(event:string,userId:string) {
  const {data,error}=await database().from('event_submissions').select('answers,anonymous_code,status').eq('event_id',event).eq('user_id',userId).maybeSingle();
  if(error) throw error; return data as {answers:Record<string,unknown>;anonymous_code:string;status:string}|null;
}
export async function attachCover(type:'news'|'event',id:string,path:string) {
  await callRpc(type==='news'?'attach_news_cover':'attach_event_cover',type==='news'?{p_post:id,p_path:path}:{p_event:id,p_path:path});
}
