import type {FormField,ForumSubmission} from '../services/event-content.service';
import type {ZipEntry} from './zip';
import {createCsv} from './csv';
import {fieldsFor,filesFrom,safeSegment,readableSubmissionHtml,escapeHtml,type SubmissionFile} from './submission-review';

export function administrativePackage(submissions:ForumSubmission[],fallback:FormField[]){
 const entries:ZipEntry[]=[],files:{file:SubmissionFile;name:string}[]=[],rows:unknown[][]=[['Mã hồ sơ','Tên đề tài / đăng ký','Thành viên','Ngày nộp','Trạng thái','Thư mục','Số tệp']];
 const text=(name:string,value:string)=>entries.push({name,data:new TextEncoder().encode(value)});
 for(const sub of submissions){
  const fields=fieldsFor(sub,fallback),titleField=fields.find(f=>f.id==='project_title')||fields.find(f=>f.type==='text');
  const title=String(sub.answers[titleField?.id||'']||'Đăng ký tham gia'),folder=safeSegment(sub.anonymous_code).slice(0,35)+'--'+safeSegment(title).slice(0,40)+'--'+safeSegment(sub.id).slice(0,8);
  const links=new Map<string,string>();let count=0;
  for(const field of fields){
   const value=sub.answers[field.id];
   const collect=(v:unknown,group:string)=>{for(const file of filesFrom(v)){count++;const relative=`${group}/${String(count).padStart(2,'0')}-${safeSegment(file.name||'tep-dinh-kem')}`;files.push({file,name:`${folder}/${relative}`});if(!links.has(file.path))links.set(file.path,relative);}};
   if(field.type==='team_members'&&Array.isArray(value))value.forEach((member,i)=>collect(member,`02-thanh-vien/${String(i+1).padStart(2,'0')}-${safeSegment(String(member?.name||'Thanh-vien')).slice(0,40)}`));
   else collect(value,`03-tai-lieu/${safeSegment(field.label).slice(0,40)}`);
  }
  text(`${folder}/01-ho-so.html`,readableSubmissionHtml(sub,fields,links));
  text(`${folder}/du-lieu-goc.json`,JSON.stringify({anonymous_code:sub.anonymous_code,user_id:sub.user_id,status:sub.status,submitted_at:sub.submitted_at,form_snapshot:sub.form_snapshot||[],display_fields:fields,schema_source:sub.form_snapshot?.length?'submitted':'current_fallback',answers:sub.answers,...('source' in sub?{source:sub.source}:{}),...('original_payload' in sub?{original_payload:sub.original_payload}:{})},null,2));
  const team=fields.filter(f=>f.type==='team_members').flatMap(f=>Array.isArray(sub.answers[f.id])?sub.answers[f.id] as Record<string,unknown>[]:[]).map(m=>String(m.name||'')).join(', ');
  rows.push([sub.anonymous_code,title,team,sub.submitted_at,sub.status,folder,count]);
 }
 text('danh-sach-ho-so.csv',createCsv(rows));
 text('BAT-DAU.html',`<!doctype html><html lang="vi"><meta charset="utf-8"><title>Danh sách hồ sơ</title><body style="font:16px/1.7 Arial;max-width:1100px;margin:40px auto;padding:20px"><h1>Hồ sơ dành cho Ban Tổ chức</h1><p>Giải nén toàn bộ ZIP, sau đó mở file này. Chọn một hồ sơ để đọc thông tin và mở tệp trong đúng thư mục.</p><p>Gói có thông tin cá nhân; chỉ lưu hành nội bộ. Dùng ZIP phản biện ẩn danh riêng khi gửi chuyên gia.</p><ol>${rows.slice(1).map(row=>`<li><a href="${escapeHtml(row[5])}/01-ho-so.html">${escapeHtml(row[0])} — ${escapeHtml(row[1])}</a> · ${escapeHtml(row[2])} · ${escapeHtml(row[6])} tệp</li>`).join('')}</ol></body></html>`);
 text('HUONG-DAN.txt','Giải nén toàn bộ ZIP rồi mở BAT-DAU.html. Mỗi hồ sơ có 01-ho-so.html (bản dễ đọc), du-lieu-goc.json (đầy đủ câu trả lời và cấu trúc câu hỏi), 02-thanh-vien và 03-tai-lieu. Tên tệp gốc được giữ sau số thứ tự. CSV mở bằng Excel. Gói này có thông tin cá nhân, chỉ dùng nội bộ BTC. ZIP phản biện ẩn danh là gói riêng.');
 return {entries,files};
}
