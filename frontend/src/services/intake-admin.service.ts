import {database} from '../integrations/supabase/client';
import type {IntakeSubmission} from './forum-intake.service';
export interface AdminDocument {path:string;name:string;kind:string;member_id:string}
export interface IntakeChange {id:string;note:string;actor_id:string;created_at:string}
export async function intakeChanges(sub:IntakeSubmission){
 const {data,error}=await database().from('intake_admin_changes').select('id,note,actor_id,created_at').eq('source',sub.source||'event').eq('submission_id',sub.id).order('created_at',{ascending:false});if(error)throw error;return data as IntakeChange[];
}
export async function editIntake(sub:IntakeSubmission,answers:Record<string,unknown>,documents:AdminDocument[],note:string){
 if(!sub.updated_at)throw new Error('Thiếu phiên bản hồ sơ. Tải lại danh sách trước khi sửa.');
 const {error}=await database().rpc('admin_edit_intake',{p_source:sub.source||'event',p_id:sub.id,p_expected_updated_at:sub.updated_at,p_answers:answers,p_documents:documents,p_note:note});if(error)throw error;
}
export async function uploadIntakeEvidence(sub:IntakeSubmission,eventId:string,adminId:string,file:File){
 if(!file.size||file.size>10*1024*1024)throw new Error('Chọn tệp không trống, tối đa 10 MB.');
 const ext=file.name.split('.').pop()?.toLowerCase()||'';
 const types:Record<string,string>={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
 if(!types[ext])throw new Error('Giấy tờ cần là PDF, Word hoặc ảnh JPG/PNG/WebP.');
 const legacy=sub.source==='forum',path=`${sub.user_id}/${legacy?sub.id:eventId}/admin/${adminId}/${crypto.randomUUID()}.${ext}`;
 const {error}=await database().storage.from(legacy?'forum-private':'event-submission-files').upload(path,file,{contentType:types[ext],upsert:false});if(error)throw error;
 return {path:(legacy?'forum-private:':'')+path,name:file.name,size:file.size,type:types[ext]};
}
