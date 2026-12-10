import type {FormField,ForumSubmission} from '../services/event-content.service';
export interface SubmissionFile {path:string;name:string;size?:number;type?:string}
export const isSubmissionFile=(value:unknown):value is SubmissionFile=>Boolean(value&&typeof value==='object'&&'path' in value&&typeof value.path==='string');
export function filesFrom(value:unknown):SubmissionFile[]{
 if(isSubmissionFile(value))return [value];
 if(Array.isArray(value))return value.flatMap(filesFrom);
 if(value&&typeof value==='object')return Object.values(value).flatMap(filesFrom);
 return [];
}
export function fieldsFor(sub:ForumSubmission,fallback:FormField[]):FormField[]{
 const original=sub.form_snapshot?.length?sub.form_snapshot:fallback;
 return [...original,...Object.keys(sub.answers).filter(id=>!original.some(f=>f.id===id)).map(id=>({id,label:`Thông tin bổ sung: ${id}`,type:'text' as const,required:false}))];
}
export const memberLabels:Record<string,string>={name:'Họ và tên',student_id:'Mã số sinh viên',university:'Trường / đơn vị',major:'Ngành học',year:'Năm học',club:'CLB trực thuộc (nếu có)',email:'Email',phone:'Số điện thoại',presenter:'Đại diện trình bày',portrait:'Ảnh chân dung',student_card:'Thẻ sinh viên'};
export const answerText=(value:unknown):string=>value==null||value===''?'Chưa cung cấp':typeof value==='boolean'?(value?'Đã xác nhận':'Chưa xác nhận'):Array.isArray(value)?value.map(answerText).join('\n'):isSubmissionFile(value)?value.name||'Tệp đính kèm':typeof value==='object'?Object.entries(value).map(([k,v])=>`${memberLabels[k]||k}: ${answerText(v)}`).join('\n'):String(value);
export function safeSegment(value:string){return value.normalize('NFC').replace(/[<>:"/\\|?*#%\u0000-\u001f]/g,'-').replace(/\.{2,}/g,'-').replace(/[. ]+$/g,'').trim().slice(0,80)||'khong-ten';}
export const escapeHtml=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function readableSubmissionHtml(sub:ForumSubmission,fields:FormField[],links:Map<string,string>){
 const valueHtml=(value:unknown):string=>isSubmissionFile(value)?`<a href="${escapeHtml(links.get(value.path)||'')}">${escapeHtml(value.name||'Tệp đính kèm')}</a>`:Array.isArray(value)?value.map((v,i)=>`<div class="item"><strong>${i+1}.</strong> ${valueHtml(v)}</div>`).join(''):value&&typeof value==='object'?`<dl>${Object.entries(value).map(([k,v])=>`<dt>${escapeHtml(memberLabels[k]||k)}</dt><dd>${valueHtml(v)}</dd>`).join('')}</dl>`:`<div class="value">${escapeHtml(answerText(value))}</div>`;
 return `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Hồ sơ ${escapeHtml(sub.anonymous_code)}</title><style>body{font:16px/1.6 Arial,sans-serif;max-width:1000px;margin:40px auto;padding:20px;color:#17263e}section{border-top:1px solid #ddd;padding:18px 0}h2{font-size:19px}dt{font-weight:bold}dd{margin:0 0 12px}.value{white-space:pre-wrap;overflow-wrap:anywhere}.item{padding:10px 0}a{color:#063e91}</style><h1>Hồ sơ ${escapeHtml(sub.anonymous_code)}</h1><p>Ngày nộp: ${escapeHtml(sub.submitted_at)} · Trạng thái: ${escapeHtml(sub.status)}</p>${fields.map((f,i)=>`<section>${f.section?`<small>${escapeHtml(f.section)}</small>`:''}<h2>${i+1}. ${escapeHtml(f.label)}</h2>${valueHtml(sub.answers[f.id])}</section>`).join('')}</html>`;
}
