import {database} from '../integrations/supabase/client';
import {listForumSubmissions,privateForumUrl,type ForumSubmission,type FormField} from './event-content.service';
import {forumDocumentUrl} from './forum.service';
import type {ForumApplication,ForumDocument} from '../lib/forum';
export interface IntakeSubmission extends ForumSubmission {source?:'event'|'forum';original_payload?:unknown}
export const resolveIntakeFile=(path:string)=>path.startsWith('forum-private:')?forumDocumentUrl(path.slice(14)):privateForumUrl(path);
export async function loadForumIntake(event:{id:string;title:string}):Promise<IntakeSubmission[]>{
 const current=await listForumSubmissions(event.id);
 if(!/diễn đàn.*2026/i.test(event.title))return current;
 const old:ForumApplication[]=[];
 for(let offset=0;;offset+=200){const {data,error}=await database().from('forum_applications').select('*').order('created_at').order('id').range(offset,offset+199);if(error)throw error;old.push(...data as ForumApplication[]);if(!data||data.length<200)break;}
 const submitted=old.filter(a=>Boolean(a.submitted_at)&&a.status!=='draft');
 const combined:IntakeSubmission[]=[...current.map(s=>({...s,source:'event' as const}))];
 for(const a of submitted){
  const {data,error}=await database().from('forum_documents').select('*').eq('application_id',a.id).order('created_at',{ascending:false});if(error)throw error;
  const docs=data as (ForumDocument&{application_id:string})[];
  const file=(d:ForumDocument|undefined)=>d?{path:'forum-private:'+d.path,name:d.file_name}:undefined;
  const answers:Record<string,unknown>={project_title:a.payload.title,research_field:a.payload.field,research_summary:a.payload.summary,council_questions:a.payload.questions?.join('\n'),team_members:a.payload.members?.map(m=>({...m,portrait:file(docs.find(d=>d.kind==='portrait'&&d.member_id===m.id)),student_card:file(docs.find(d=>d.kind==='student_card'&&d.member_id===m.id))})),extended_abstract:file(docs.find(d=>d.kind==='abstract')),advisor_confirmation:file(docs.find(d=>d.kind==='supervisor')),research_confirmed:a.payload.research_confirmed,unpublished_confirmed:a.payload.unpublished_confirmed,participation_pledge:a.payload.attendance_confirmed,rules_confirmed:a.payload.rules_confirmed,privacy_confirmed:a.payload.privacy_confirmed};
  const definitions:[string,string,FormField['type'],string][]=[['project_title','Tên đề tài nghiên cứu','text','Thông tin đề tài'],['research_field','Lĩnh vực nghiên cứu','text','Thông tin đề tài'],['research_summary','Giới thiệu và kết quả bước đầu','textarea','Thông tin đề tài'],['council_questions','Câu hỏi gửi Hội đồng','textarea','Thông tin đề tài'],['team_members','Thông tin nhóm sinh viên','team_members','Thông tin thành viên'],['extended_abstract','Tóm tắt mở rộng (ẩn danh)','file','Tài liệu hồ sơ'],['advisor_confirmation','Xác nhận giảng viên hướng dẫn','file','Tài liệu hồ sơ'],['research_confirmed','Nghiên cứu đang triển khai','consent','Cam kết'],['unpublished_confirmed','Chưa được chấp nhận đăng toàn văn','consent','Cam kết'],['participation_pledge','Cam kết tham dự','consent','Cam kết'],['rules_confirmed','Đồng ý Thể lệ','consent','Cam kết'],['privacy_confirmed','Đồng ý xử lý dữ liệu hồ sơ','consent','Cam kết']];
  combined.push({id:a.id,user_id:a.owner_id,anonymous_code:a.code,status:a.status,submitted_at:a.submitted_at!,updated_at:a.updated_at,answers,form_snapshot:definitions.map(([id,label,type,section])=>({id,label,type,section,required:false,anonymous:id==='extended_abstract'})),source:'forum',original_payload:a.payload});
 }
 // Keep two real submissions by the same user distinct. Never merge on owner alone.
 return combined.sort((a,b)=>Date.parse(a.submitted_at)-Date.parse(b.submitted_at)||a.id.localeCompare(b.id));
}
