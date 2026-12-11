import { database } from '../integrations/supabase/client';
import { callRpc } from './request';
import type { NetworkEvent } from '../types/domain';
import type { Article } from './content.service';

export interface NewsPost { id: string; title: string; category: string; summary: string; body: string; cover_path: string; status: 'draft'|'published'; is_featured: boolean; published_at: string|null; created_at: string }
export interface ContentDocument { id: string; path: string; file_name: string; created_at: string }
export interface FormField { id: string; label: string; type: 'text'|'textarea'|'select'|'radio'|'checkboxes'|'file'|'team_members'|'consent'; required: boolean; section?: string; options?: string[]; accept?: string; max_size_mb?: number; anonymous?: boolean }
export interface ForumSubmission { id: string; anonymous_code: string; user_id: string; answers: Record<string, unknown>; form_snapshot:FormField[]; status: string; submitted_at: string; updated_at?:string; event_id?:string }
export interface EventHighlight {event_id:string;position:number}
export interface ContentFeed { events: NetworkEvent[]; news: NewsPost[]; articles: Article[]; highlights?:EventHighlight[]; schemaPending: boolean }

async function feedRows(table:'events'|'news_posts'|'network_articles',admin=false){
  const rows:unknown[]=[];
  for(let page=0;;page++){
    let query=database().from(table).select('*').order(table==='events'?'starts_at':table==='news_posts'?'published_at':'created_at',{ascending:false}).order('id').range(page*200,page*200+199);
    if(table==='events')query=query.in('status',['published','completed','cancelled']);
    else if(!admin)query=table==='news_posts'?query.eq('status','published'):query.eq('published',true);
    const {data,error}=await query;if(error)return {data:[],error};
    rows.push(...(data||[]));if(!data||data.length<200)return {data:rows,error:null};
  }
}
function missingNewsSchema(error: {code?:string;message?:string}) {
  const message=error.message||'';
  return error.code==='42P01'||((error.code==='PGRST205'||/could not find the table/i.test(message))&&/public\.news_posts/i.test(message));
}

export async function listContentFeed(): Promise<ContentFeed> {
  const [events, news, articles, highlights] = await Promise.all([
    feedRows('events'),feedRows('news_posts'),feedRows('network_articles'),
    database().from('event_highlights').select('*').order('position'),
  ]);
  if (events.error) throw events.error;
  if (news.error&&!missingNewsSchema(news.error)) throw news.error;
  if(articles.error&&!['PGRST205','42P01'].includes(articles.error.code))throw articles.error;
  if(highlights.error&&!['PGRST205','42P01'].includes(highlights.error.code))throw highlights.error;
  return { events: (events.data||[]) as NetworkEvent[], news:(news.data||[]) as NewsPost[], articles:(articles.data||[]) as Article[],highlights:highlights.error?undefined:highlights.data as EventHighlight[], schemaPending:Boolean(news.error||articles.error||highlights.error) };
}
export async function listManagedNews(){const [news,articles]=await Promise.all([feedRows('news_posts',true),feedRows('network_articles',true)]);if(news.error&&!missingNewsSchema(news.error))throw news.error;if(articles.error)throw articles.error;return {news:news.data as NewsPost[],articles:articles.data as Article[],schemaPending:Boolean(news.error)};}
export const saveEventHighlights=(ids:string[])=>callRpc('set_event_highlights',{p_events:ids});
export const setEventPinned=(id:string,pinned:boolean)=>callRpc('set_event_pin',{p_event:id,p_pinned:pinned});
export async function listNewsPosts(admin = false) {
  const {data,error} = await feedRows('news_posts',admin);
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
  const {data,error}=await database().from('events').select('*').ilike('title','%Diễn đàn%2026%').in('status',['published','completed']).order('starts_at',{ascending:false}).limit(1).maybeSingle();
  if(error) throw error; return data as NetworkEvent|null;
}
export async function findEventById(id:string) { const {data,error}=await database().from('events').select('*').eq('id',id).maybeSingle(); if(error)throw error; return data as NetworkEvent|null; }
export const saveNewsPost=(id:string|undefined,payload:Record<string,unknown>)=>callRpc<string>('save_news_post',{p_id:id||null,p_payload:payload});
export const setFeatured=(type:'news'|'event',id:string)=>callRpc('set_featured_content',{p_type:type,p_id:id});
export const setEventPromotion=(id:string,pinned:boolean,featured:boolean)=>callRpc('set_event_promotion',{p_event:id,p_pinned:pinned,p_featured:featured});
export const saveEventForm=(event:string,enabled:boolean,fields:FormField[],opensAt:string|null,closesAt:string|null)=>callRpc('save_event_form',{p_event:event,p_enabled:enabled,p_fields:fields,p_opens_at:opensAt,p_closes_at:closesAt});
export const submitForumApplication=(event:string,answers:Record<string,unknown>)=>callRpc<{code:string;status:string}>('register_event_with_answers',{p_event:event,p_answers:answers});
export async function listForumSubmissions(event:string){
 const rows:ForumSubmission[]=[];
 for(let offset=0;;offset+=200){
  const {data,error}=await database().from('event_submissions').select('*').eq('event_id',event).order('submitted_at').order('id').range(offset,offset+199);
  if(error)throw error;rows.push(...(data||[]) as ForumSubmission[]);if(!data||data.length<200)return rows;
 }
}

export async function uploadPublicContent(file:File) {
  if(!file.size||file.size>25*1024*1024||!['image/jpeg','image/png','image/webp','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation'].includes(file.type))throw new Error('Chọn ảnh JPG/PNG/WebP hoặc tài liệu PDF/Word/PowerPoint, tối đa 25 MB.');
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
  if(!file.size||file.size>10*1024*1024||!['image/jpeg','image/png','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.type))throw new Error('Chọn ảnh JPG/PNG hoặc tài liệu PDF/Word, tối đa 10 MB.');
  const ext=file.name.split('.').pop()?.toLowerCase()||'bin';
  const path=`${userId}/${eventId}/${crypto.randomUUID()}.${ext}`;
  const {error}=await database().storage.from('event-submission-files').upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
  if(error) throw error; return {path,name:file.name,size:file.size,type:file.type};
}
export async function privateForumUrl(path:string) {
  const current=await database().storage.from('event-submission-files').createSignedUrl(path,120);
  if(!current.error)return current.data.signedUrl;
  // TRK95's original files stay in their original bucket; existing RLS still applies.
  const legacy=await database().storage.from('forum-private').createSignedUrl(path,120);
  if(legacy.error)throw current.error;return legacy.data.signedUrl;
}
export async function loadFormSubmission(event:string,userId:string) {
  const {data,error}=await database().from('event_submissions').select('answers,anonymous_code,status').eq('event_id',event).eq('user_id',userId).maybeSingle();
  if(error) throw error; return data as {answers:Record<string,unknown>;anonymous_code:string;status:string}|null;
}
export async function attachCover(type:'news'|'event',id:string,path:string) {
  await callRpc(type==='news'?'attach_news_cover':'attach_event_cover',type==='news'?{p_post:id,p_path:path}:{p_event:id,p_path:path});
}
