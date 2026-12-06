import { useState } from 'react';
import { Notice } from '../components/PortalLayout';
import { saveEventForm, type FormField } from '../services/content.service';
import { readableError } from '../lib/errors';

const blank=(index:number):FormField=>({id:`question_${crypto.randomUUID().slice(0,8)}`,label:`Câu hỏi ${index+1}`,type:'text',required:true,section:'Thông tin hồ sơ'});
const forumTemplate:FormField[]=[
  {id:'project_title',label:'Tên đề tài nghiên cứu',type:'text',required:true,section:'1. Thông tin đề tài'},
  {id:'research_field',label:'Lĩnh vực nghiên cứu',type:'select',required:true,section:'1. Thông tin đề tài',options:['Khoa học tự nhiên','Kỹ thuật và công nghệ','Y dược','Nông nghiệp và môi trường','Khoa học xã hội','Khoa học nhân văn','Khác']},
  {id:'council_questions',label:'Câu hỏi gửi Hội đồng',type:'textarea',required:true,section:'1. Thông tin đề tài'},
  {id:'team_members',label:'Thông tin nhóm (tối đa 03 sinh viên, chọn đúng 01 đại diện trình bày)',type:'team_members',required:true,section:'2. Thông tin nhóm',max_size_mb:10},
  {id:'extended_abstract',label:'Tóm tắt mở rộng ẩn danh (định dạng IEEE hai cột)',type:'file',required:true,section:'3. Hồ sơ đính kèm',accept:'.pdf,.doc,.docx',max_size_mb:10,anonymous:true},
  {id:'advisor_confirmation',label:'Văn bản xác nhận của giảng viên hướng dẫn',type:'file',required:true,section:'3. Hồ sơ đính kèm',accept:'.pdf,.doc,.docx',max_size_mb:10},
  {id:'participation_pledge',label:'Tôi cam kết nhóm sẽ tham dự Diễn đàn ngày 19/12/2026 và thông tin cung cấp là chính xác.',type:'consent',required:true,section:'4. Cam kết'},
];

function localInput(value?:string|null){if(!value)return '';const date=new Date(value);return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16)}

export function EventFormBuilder({eventId,initialFields=[],initialEnabled=false,initialOpensAt,initialClosesAt}:{eventId:string;initialFields?:FormField[];initialEnabled?:boolean;initialOpensAt?:string|null;initialClosesAt?:string|null}) {
  const [fields,setFields]=useState<FormField[]>(initialFields),[enabled,setEnabled]=useState(initialEnabled),[opensAt,setOpensAt]=useState(localInput(initialOpensAt)),[closesAt,setClosesAt]=useState(localInput(initialClosesAt)),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  function update(id:string,changes:Partial<FormField>){setFields(current=>current.map(f=>f.id===id?{...f,...changes}:f));}
  async function save(){setBusy(true);setError('');setMessage('');try{if(enabled&&(!opensAt||!closesAt||new Date(opensAt)>=new Date(closesAt)))throw new Error('Hãy đặt thời gian mở và đóng biểu mẫu riêng, thời điểm đóng phải sau thời điểm mở.');await saveEventForm(eventId,enabled,fields,opensAt?new Date(opensAt).toISOString():null,closesAt?new Date(closesAt).toISOString():null);setMessage('Đã lưu biểu mẫu. Thời hạn hồ sơ được quản lý riêng, không ảnh hưởng đăng ký chỗ dự sự kiện.')}catch(e){setError(readableError(e))}finally{setBusy(false)}}
  return <section className="p-card event-form-builder"><div className="section-toolbar"><div><h2>Biểu mẫu đăng ký / thu hồ sơ</h2><p>Tạo câu hỏi giống biểu mẫu trực tuyến: văn bản, lựa chọn, tệp đính kèm, thông tin nhóm và cam kết.</p></div><label className="form-enable"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> Mở biểu mẫu</label></div>
    {error&&<Notice tone="error">{error}</Notice>}{message&&<Notice tone="success">{message}</Notice>}
    <div className="form-grid form-window"><label>Mở nhận hồ sơ<input type="datetime-local" value={opensAt} onChange={e=>setOpensAt(e.target.value)} required={enabled}/></label><label>Đóng nhận hồ sơ<input type="datetime-local" value={closesAt} onChange={e=>setClosesAt(e.target.value)} required={enabled}/></label><small>Hai mốc này độc lập với hạn đăng ký chỗ của sự kiện. Mẫu Diễn đàn điền sẵn hạn 10/12/2026.</small></div>
    <div className="form-builder-actions"><button className="p-btn secondary" type="button" onClick={()=>setFields([...fields,blank(fields.length)])}>+ Thêm câu hỏi</button><button className="p-btn secondary" type="button" onClick={()=>{setFields(forumTemplate);if(!opensAt)setOpensAt('2026-12-06T00:00');if(!closesAt)setClosesAt('2026-12-10T23:59')}}>Dùng mẫu hồ sơ Diễn đàn</button></div>
    {fields.map((field,index)=><article className="builder-question" key={field.id}><div className="builder-question-heading"><strong>Câu hỏi {index+1}</strong><button className="text-button" type="button" onClick={()=>setFields(fields.filter(f=>f.id!==field.id))}>Xóa</button></div><label>Nội dung câu hỏi<input value={field.label} onChange={e=>update(field.id,{label:e.target.value})}/></label><div className="form-grid"><label>Nhóm thông tin<input value={field.section||''} onChange={e=>update(field.id,{section:e.target.value})} placeholder="Ví dụ: Thông tin đề tài"/></label><label>Loại câu hỏi<select value={field.type} onChange={e=>update(field.id,{type:e.target.value as FormField['type']})}><option value="text">Văn bản ngắn</option><option value="textarea">Văn bản dài</option><option value="select">Danh sách chọn</option><option value="radio">Một lựa chọn</option><option value="checkboxes">Nhiều lựa chọn</option><option value="file">Tải tệp</option><option value="team_members">Nhóm tối đa 03 sinh viên</option><option value="consent">Xác nhận cam kết</option></select></label></div>
      {['select','radio','checkboxes'].includes(field.type)&&<label>Các phương án (mỗi phương án một dòng)<textarea rows={3} value={(field.options||[]).join('\n')} onChange={e=>update(field.id,{options:e.target.value.split('\n').map(x=>x.trim()).filter(Boolean)})}/></label>}
      {field.type==='file'&&<div className="form-grid"><label>Định dạng chấp nhận<input value={field.accept||''} onChange={e=>update(field.id,{accept:e.target.value})} placeholder=".pdf,.doc,.docx"/></label><label>Dung lượng tối đa (MB)<input type="number" min={1} max={10} value={field.max_size_mb||10} onChange={e=>update(field.id,{max_size_mb:Number(e.target.value)})}/></label><label className="form-enable"><input type="checkbox" checked={Boolean(field.anonymous)} onChange={e=>update(field.id,{anonymous:e.target.checked})}/> Tệp xuất vào gói phản biện ẩn danh</label></div>}
      {field.type!=='team_members'&&field.type!=='consent'&&<label className="form-enable"><input type="checkbox" checked={field.required} onChange={e=>update(field.id,{required:e.target.checked})}/> Bắt buộc trả lời</label>}
    </article>)}
    <button className="p-btn" type="button" disabled={busy} onClick={()=>{void save()}}>{busy?'Đang lưu…':'Lưu biểu mẫu'}</button>
  </section>;
}
