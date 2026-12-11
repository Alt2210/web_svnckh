import type {FormField,ForumSubmission} from '../services/event-content.service';
import {answerText,fieldsFor,filesFrom} from './submission-review';
import {styledWorkbook,type ExportSheet} from './styled-xlsx';
export function intakeField(sub:ForumSubmission,fallback:FormField[]=[]){
 const f=fieldsFor(sub,fallback).find(f=>f.id==='research_field')||fieldsFor(sub,fallback).find(f=>/lĩnh vực/i.test(f.label));
 return String(sub.answers[f?.id||'research_field']||'').normalize('NFC').trim()||'Chưa phân loại';
}
export const searchIntake=(sub:ForumSubmission,search:string)=>{const fold=(s:string)=>s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');return fold(sub.anonymous_code+' '+answerText(sub.answers)).includes(fold(search.trim()));};
function hasContent(value:unknown):boolean{
 if(value==null)return false;if(typeof value==='string')return Boolean(value.trim());
 if(Array.isArray(value))return value.some(hasContent);
 if(typeof value==='object')return Object.values(value).some(hasContent);
 return true;
}
// Split only at Excel's cell limit, preserving every character and original paragraph.
function cellChunks(text:string){const chunks:string[]=[];while(text.length>30000){let at=text.lastIndexOf('\n',30000);if(at<15000)at=text.lastIndexOf(' ',30000);if(at<15000)at=30000;if(/[\uD800-\uDBFF]/.test(text[at-1]))at--;chunks.push(text.slice(0,at));text=text.slice(at);}chunks.push(text);return chunks;}
function addBody(sheet:ExportSheet,texts:string[]){
 const chunks=texts.map(cellChunks);
 for(let part=0;part<Math.max(...chunks.map(c=>c.length));part++){
  const values=chunks.map(c=>c[part]||'');
  const height=Math.max(72,...values.map((v,i)=>v.split(/\r\n|\r|\n/).reduce((sum,line)=>sum+Math.max(1,Math.ceil(Array.from(line).length/((sheet.widths[i]-8)*.9))),0)*16+24));
  const count=Math.ceil(height/360),start=sheet.rows.length+1;
  for(let i=0;i<count;i++)sheet.rows.push({values:i?['','','']:values,height:height/count});
  if(count>1){sheet.merges??=[];for(const col of ['A','B','C'])sheet.merges.push(`${col}${start}:${col}${start+count-1}`);}
 }
}
const personalFields:[string,string[]][]=[
 ['Ngày sinh',['date_of_birth','birth_date','birthday','dob','ngay_sinh']],['Giới tính',['gender','sex','gioi_tinh']],['Dân tộc',['ethnicity','ethnic_group','dan_toc']],
 ['Đơn vị đề cử',['nominating_organization','nominating_unit','nomination_unit','don_vi_de_cu']],['Đơn vị công tác',['workplace','employer','working_organization','don_vi_cong_tac']],
 ['Trình độ học vấn',['education_level','education','qualification','trinh_do_hoc_van']],['Học hàm/chức danh khoa học',['academic_title','scientific_title','hoc_ham']],
 ['Ngoại ngữ',['foreign_languages','languages','ngoai_ngu']],['Đoàn thể chính trị',['political_organization','political_affiliation','doan_the_chinh_tri']],['Năng khiếu',['talents','skills','nang_khieu']],
 ['ĐT',['phone','phone_number','telephone','mobile']],['Email',['email','contact_email']],['Website/Facebook',['website','facebook','social_url']],
 ['Link file công văn đề cử',['nomination_document','nomination_file','nomination_document_url']],['Link video giới thiệu bản thân',['introduction_video','intro_video','video_url']],
];
const present=(v:unknown):string=>hasContent(v)?answerText(v):'';
function findValue(data:Record<string,unknown>,keys:string[],fields:FormField[]=[],label=''){
 for(const key of keys)if(hasContent(data[key]))return present(data[key]);
 const f=fields.find(f=>f.label.replace(/[:*]/g,'').trim().toLocaleLowerCase('vi')===label.toLocaleLowerCase('vi'));
 return f?present(data[f.id]):'';
}
function groupText(sub:ForumSubmission,fields:FormField[]){
 const team=fields.find(f=>f.type==='team_members'),value=team?sub.answers[team.id]:null;
 const members=Array.isArray(value)?value as Record<string,unknown>[]:[sub.answers];
 return members.map((m,i)=>{
  const name=findValue(m,['name','full_name'],team?[]:fields,'Họ và tên');
  const basics=[['Mã sinh viên',m.student_id],['Trường / đơn vị',m.university],['Ngành học',m.major],['Năm học',m.year],['CLB trực thuộc',m.club]].filter(([,v])=>hasContent(v)).map(([k,v])=>`${k}: ${present(v)}`);
  const rows=personalFields.flatMap(([label,keys])=>{const value=findValue(m,keys,team?[]:fields,label);return value?[`${label}: ${value}`]:[];});
  if(typeof m.presenter==='boolean')basics.push('Đại diện trình bày: '+(m.presenter?'Có':'Không'));
  return name||basics.length||rows.length?[`THÀNH VIÊN ${i+1}${name?' — '+name:''}`,...basics,...rows].join('\n'):'';
 }).filter(Boolean).join('\n\n');
}
export async function intakeWorkbook(submissions:ForumSubmission[],fallback:FormField[]=[]){
 const summary:ExportSheet={name:'Danh sách',widths:[7,24,55,45,55,25],frozen:1,filter:true,rows:[{values:['STT','Mã hồ sơ','Tên đề tài','Thành viên','Lĩnh vực','Ngày nộp'],style:1,height:30}]};
 const sheets:ExportSheet[]=[],groups=new Map<string,ForumSubmission[]>();
 for(const [i,sub]of submissions.entries()){
  const fields=fieldsFor(sub,fallback),team=fields.find(f=>f.type==='team_members'),members=Array.isArray(sub.answers[team?.id||''])?sub.answers[team!.id] as Record<string,unknown>[]:[];
  const field=intakeField(sub,fallback);if(!groups.has(field))groups.set(field,[]);groups.get(field)!.push(sub);
  summary.rows.push({values:[String(i+1),sub.anonymous_code,String(sub.answers.project_title||sub.answers[fields.find(f=>f.type==='text')?.id||'']||''),members.map(m=>String(m.name||'')).join('\n'),field,new Date(sub.submitted_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})],height:Math.max(45,members.length*18)});
 }
 for(const [field,rows]of groups){
  const base=field.replace(/[\\/*?:\[\]']/g,' ').trim().slice(0,27)||'Lĩnh vực';let name=base,n=1;while(name.toLowerCase()===summary.name.toLowerCase()||sheets.some(s=>s.name.toLowerCase()===name.toLowerCase()))name=base.slice(0,26)+' '+(++n);
  const sheet:ExportSheet={name,widths:[52,68,68],frozen:2,rows:[{values:['LĨNH VỰC: '+field],span:3,style:3,height:34},{values:['THÔNG TIN CÁ NHÂN / NHÓM','GIỚI THIỆU ĐỀ TÀI','CÂU HỎI GỬI HỘI ĐỒNG'],style:4,height:30}]};sheets.push(sheet);
  for(const sub of rows){
   const fields=fieldsFor(sub,fallback),team=fields.find(f=>f.type==='team_members'),questions=fields.find(f=>f.id==='council_questions')||fields.find(f=>/câu hỏi.*hội đồng/i.test(f.label));
   const personalIds=new Set([...personalFields.flatMap(([,keys])=>keys),'name','full_name','university','major','year','club','student_id']);
   const personalLabels=new Set(personalFields.map(([label])=>label.toLocaleLowerCase('vi')));
   const project=fields.filter(f=>f.id!==team?.id&&f.id!==questions?.id&&f.type!=='consent'&&f.type!=='file'&&!personalIds.has(f.id)&&!personalLabels.has(f.label.replace(/[:*]/g,'').trim().toLocaleLowerCase('vi'))&&hasContent(sub.answers[f.id])).map(f=>f.label+':\n'+present(sub.answers[f.id])).join('\n\n');
   const council=present(sub.answers[questions?.id||'council_questions']);
   sheet.rows.push({values:[sub.anonymous_code+' — '+String(sub.answers.project_title||'Hồ sơ đăng ký')],span:3,style:2,height:28});
   addBody(sheet,[groupText(sub,fields),project,council]);
   const extra=filesFrom(sub.answers).map(f=>f.name).join('; ');if(extra)for(const part of cellChunks('Tệp đính kèm: '+extra))sheet.rows.push({values:[part],span:3,height:Math.min(360,Math.max(30,Math.ceil(part.length/160)*16+12))});
  }
 }
 sheets.push(summary);
 return styledWorkbook(sheets);
}
