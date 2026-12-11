import {Fragment,useState,type FormEvent} from 'react';
import type {FormField} from '../services/event-content.service';
import type {IntakeSubmission} from '../services/forum-intake.service';
import {editIntake,uploadIntakeEvidence,type AdminDocument} from '../services/intake-admin.service';
import {answerText,isSubmissionFile,memberLabels} from '../lib/submission-review';
import {readableError} from '../lib/errors';
import {Notice} from './PortalLayout';

export function AdminIntakeEditor({submission,eventId,adminId,fields,onSaved,onCancel}:{submission:IntakeSubmission;eventId:string;adminId:string;fields:FormField[];onSaved:()=>void;onCancel:()=>void}){
 const [answers,setAnswers]=useState<Record<string,unknown>>(()=>structuredClone(submission.answers));
 const [files,setFiles]=useState<Record<string,File>>({}),[documents,setDocuments]=useState<AdminDocument[]>([]),[note,setNote]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const change=(id:string,value:unknown)=>setAnswers(a=>({...a,[id]:value}));
 const pick=(key:string,file:File|undefined,accept?:string,max=10)=>{
  if(!file)return;
  if(!file.size||file.size>Math.min(max,10)*1024*1024){setError('Tệp trống hoặc vượt dung lượng cho phép (tối đa 10 MB).');return;}
  const parts=accept?.split(',').map(s=>s.trim().toLowerCase());const ext='.'+file.name.split('.').pop()?.toLowerCase();
  if(parts?.length&&!parts.some(p=>p.startsWith('.')?p===ext:p.endsWith('/*')?file.type.startsWith(p.slice(0,-1)):file.type===p)){setError('Tệp không đúng định dạng của trường thông tin.');return;}
  setError('');setFiles(f=>({...f,[key]:file}));
 };
 async function save(e:FormEvent){e.preventDefault();setBusy(true);setError('');let next=structuredClone(answers),uploadedDocs=[...documents];
  try{
   for(const [key,file]of Object.entries(files)){
    const uploaded=await uploadIntakeEvidence(submission,eventId,adminId,file);
    const [fieldId,index,kind]=key.split(':');
    if(index!==undefined){const team=[...(next[fieldId] as Record<string,unknown>[])];team[Number(index)]={...team[Number(index)],[kind]:uploaded};next[fieldId]=team;
     if(submission.source==='forum')uploadedDocs.push({path:uploaded.path.slice(14),name:uploaded.name,kind,member_id:String(team[Number(index)].id||'')});
    }else{next[fieldId]=uploaded;if(submission.source==='forum')uploadedDocs.push({path:uploaded.path.slice(14),name:uploaded.name,kind:fieldId==='extended_abstract'?'abstract':'supervisor',member_id:''});}
    setAnswers(structuredClone(next));setDocuments([...uploadedDocs]);setFiles(current=>{const copy={...current};delete copy[key];return copy;});
   }
   await editIntake(submission,next,uploadedDocs,note);onSaved();
  }catch(err){setError(readableError(err));}finally{setBusy(false);}
 }
 const attachment=(key:string,value:unknown,accept?:string,max=10)=><><p className="submission-value">{files[key]?.name||(isSubmissionFile(value)?value.name:'Chưa có tệp')}</p><input aria-label={`Tải tệp ${key}`} type="file" accept={accept} onChange={e=>pick(key,e.target.files?.[0],accept,max)}/><small>Chọn tệp bổ sung hoặc thay thế. Tệp cũ vẫn được lưu trong lịch sử.</small></>;
 return <form className="forum-form admin-intake-editor" aria-label="Chỉnh sửa hồ sơ đăng ký" onSubmit={e=>{void save(e);}}><Notice>Chỉnh sửa với quyền Admin. Mã hồ sơ, ngày nộp và cam kết của nhóm được giữ nguyên. Cần ghi lý do trước khi lưu.</Notice><fieldset disabled={busy}>
 {fields.map((field,i)=><Fragment key={field.id}>{field.section&&(!i||fields[i-1].section!==field.section)&&<h2 className="forum-section-heading">{field.section}</h2>}<section className="forum-field"><h3>{i+1}. {field.label}</h3>
 {field.type==='consent'?<p>{answerText(answers[field.id])} · Cam kết của người nộp (chỉ đọc)</p>:field.type==='file'?attachment(field.id,answers[field.id],field.accept,field.max_size_mb):field.type==='team_members'&&Array.isArray(answers[field.id])?<div className="team-members">{(answers[field.id] as Record<string,unknown>[]).map((m,index)=><fieldset className="team-member" key={index}><legend>Thành viên {index+1}</legend>{['name','student_id','university','major','year','club','email','phone'].map(key=><label key={key}>{memberLabels[key]}<input aria-label={`Thành viên ${index+1}: ${memberLabels[key]}`} type={key==='email'?'email':'text'} value={String(m[key]||'')} onChange={e=>{const team=[...(answers[field.id] as Record<string,unknown>[])];team[index]={...m,[key]:e.target.value};change(field.id,team);}}/></label>)}<label className="p-checkbox"><input type="radio" name={`presenter-${field.id}`} checked={m.presenter===true} onChange={()=>change(field.id,(answers[field.id] as Record<string,unknown>[]).map((v,j)=>({...v,presenter:index===j})))}/>Đại diện trình bày</label>{['portrait','student_card'].map(kind=><label key={kind}>{memberLabels[kind]}{attachment(`${field.id}:${index}:${kind}`,m[kind],kind==='portrait'?'.jpg,.jpeg,.png,.webp':'.jpg,.jpeg,.png,.webp,.pdf')}</label>)}</fieldset>)}</div>:['select','radio'].includes(field.type)&&field.options?.length?<label>{field.label}<select value={String(answers[field.id]||'')} onChange={e=>change(field.id,e.target.value)}><option value="">Chọn lĩnh vực / lựa chọn</option>{[...new Set([...field.options,...(answers[field.id]?[String(answers[field.id])]:[])])].map(o=><option key={o}>{o}</option>)}</select></label>:field.type==='checkboxes'?<div>{field.options?.map(o=><label className="p-checkbox" key={o}><input type="checkbox" checked={Array.isArray(answers[field.id])&&(answers[field.id] as string[]).includes(o)} onChange={e=>{const value=Array.isArray(answers[field.id])?answers[field.id] as string[]:[];change(field.id,e.target.checked?[...value,o]:value.filter(v=>v!==o));}}/>{o}</label>)}</div>:typeof answers[field.id]==='object'&&answers[field.id]!==null?<p>{answerText(answers[field.id])} · Thông tin bổ sung được giữ nguyên.</p>:<label>{field.label}{field.type==='textarea'?<textarea rows={5} value={String(answers[field.id]??'')} onChange={e=>change(field.id,e.target.value)}/>:<input value={String(answers[field.id]??'')} onChange={e=>change(field.id,e.target.value)}/>}</label>}
 </section></Fragment>)}
 <section className="admin-edit-footer"><label htmlFor="admin-edit-reason">Lý do chỉnh sửa / bổ sung</label><textarea id="admin-edit-reason" aria-describedby="admin-edit-reason-help" required minLength={5} maxLength={2000} rows={4} value={note} onChange={e=>setNote(e.target.value)} placeholder="Ví dụ: bổ sung xác nhận giảng viên theo email của nhóm."/><p id="admin-edit-reason-help">Nội dung này sẽ được lưu trong lịch sử chỉnh sửa hồ sơ.</p>{error&&<Notice tone="error">{error}</Notice>}<div className="admin-edit-actions"><button className="p-btn" disabled={busy}>{busy?'Đang lưu…':'Lưu chỉnh sửa'}</button><button className="p-btn secondary" type="button" disabled={busy} onClick={onCancel}>Hủy chỉnh sửa</button></div></section></fieldset></form>;
}
