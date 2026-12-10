// Manual QA fixtures only. Called exclusively by dev-qa; no environment/project access.
import {readFile} from 'node:fs/promises';
import * as XLSX from 'xlsx';
export async function seedAdminReviewQa(qa){
 const id='fa000000-2026-4000-8000-000000000010',owner=qa.users.get('owner@local.invalid'),admin=qa.users.get('admin@local.invalid');
 const fields=[
  {id:'project_title',type:'text',label:'Tên đề tài nghiên cứu',section:'Thông tin đề tài',required:true},
  {id:'research_summary',type:'textarea',label:'Giới thiệu và kết quả bước đầu',section:'Thông tin đề tài',required:true},
  {id:'council_questions',type:'textarea',label:'Câu hỏi gửi Hội đồng',section:'Thông tin đề tài',required:true},
  {id:'research_field',type:'select',label:'Lĩnh vực nghiên cứu',section:'Thông tin đề tài',options:['Khoa học dữ liệu','Liên ngành'],required:true},
  {id:'team_members',type:'team_members',label:'Thông tin nhóm sinh viên',section:'Thông tin thành viên',required:true},
  {id:'extended_abstract',type:'file',label:'Tóm tắt mở rộng (ẩn danh)',section:'Tài liệu hồ sơ',anonymous:true,required:true},
  {id:'advisor_confirmation',type:'file',label:'Xác nhận giảng viên hướng dẫn',section:'Tài liệu hồ sơ',required:true},
  {id:'data_sheet',type:'file',label:'Bảng số liệu Excel',section:'Tài liệu hồ sơ',required:false},
  {id:'extra_files',type:'file',label:'Tài liệu bổ sung',section:'Tài liệu hồ sơ',required:false},
  {id:'participation_pledge',type:'consent',label:'Tôi cam kết thông tin chính xác và tham dự chương trình.',section:'Cam kết',required:true},
 ];
 await qa.sql(`insert into public.events(id,creator_id,title,category,description,location,mode,visibility,status,starts_at,ends_at,registration_opens_at,registration_closes_at,capacity,registration_enabled,form_enabled,form_schema,form_opens_at,form_closes_at,is_unlimited) values($1,$2,$3,'Hội thảo',$4,'Phòng thử nghiệm local','onsite','public','published',now()+interval '7 days',now()+interval '8 days',now()-interval '1 day',now()+interval '6 days',50,true,true,$5,now()-interval '1 day',now()+interval '6 days',true)`,[id,admin.id,'[QA] Diễn đàn 2026 — xem hồ sơ và tệp','Dữ liệu mẫu trong bộ nhớ, chỉ để kiểm tra giao diện Admin. Không có thông tin người thật.',JSON.stringify(fields)]);
 const store=async(name,type,bytes)=>{const path=`${owner.id}/${id}/qa-${name}`;const blob=new Blob([bytes],{type});qa.files.set('event-submission-files/'+path,blob);await qa.sql('insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3)',['event-submission-files',path,{mimetype:type,size:blob.size}]);return {path,name,type,size:blob.size};};
 const pdf=await store('tom-tat-mau.pdf','application/pdf',await readFile(new URL('../frontend/public/documents/ke-hoach.pdf',import.meta.url)));
 const word=await store('xac-nhan-mau.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document',await readFile(new URL('../frontend/public/documents/quy-che.docx',import.meta.url)));
 const portrait=await store('anh-mau.png','image/png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWQkAAAAASUVORK5CYII=','base64'));
 const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([['STT','Chỉ tiêu','Giá trị'],...Array.from({length:205},(_,i)=>[i+1,'Kết quả mẫu '+(i+1),i*1.25])]),'Kết quả nghiên cứu');XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([['Ghi chú','Đây là sheet thứ hai để test'],['Riêng tư','Không có dữ liệu thật']]),'Ghi chú');
 const excel=await store('so-lieu-nghien-cuu.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',XLSX.write(book,{type:'buffer',bookType:'xlsx'}));
 const notes=await store('ghi-chu.txt','text/plain',Buffer.from('Dữ liệu QA, tiếng Việt có dấu.\nKhông sử dụng thông tin người thật.'));
 const unsupported=await store('tep-dinh-dang-la.custom','application/octet-stream',Buffer.from('QA unsupported file'));
 const member=(name,presenter)=>({name,student_id:'QA0001',university:'Đại học QA',major:'Khoa học dữ liệu',year:'3',club:'CLB thử nghiệm',email:'student@local.invalid',phone:'0900000000',presenter,portrait,student_card:pdf});
 const answers={project_title:'Phân tích dữ liệu môi trường — hồ sơ mẫu QA',research_summary:'Đây là câu trả lời dài gồm nhiều dòng.\nMục tiêu: kiểm tra toàn bộ nội dung được hiển thị.\nKết quả bước đầu và phương pháp nghiên cứu được giữ nguyên trong bản xem và ZIP.',council_questions:'1. Làm thế nào đánh giá mô hình?\n2. Hướng mở rộng dữ liệu?',research_field:'Khoa học dữ liệu',team_members:[member('Nguyễn Sinh Viên QA',true),member('Trần Thành Viên QA',false)],extended_abstract:pdf,advisor_confirmation:word,data_sheet:excel,extra_files:[notes,unsupported],participation_pledge:true};
 await qa.sql('insert into public.event_submissions(event_id,user_id,anonymous_code,answers,form_snapshot) values($1,$2,$3,$4,$5)',[id,owner.id,'QA-HS-001',JSON.stringify(answers),JSON.stringify(fields)]);
 const other=qa.users.get('other@local.invalid');
 await qa.sql('insert into public.event_submissions(event_id,user_id,anonymous_code,answers,form_snapshot) values($1,$2,$3,$4,$5)',[id,other.id,'QA-HS-002',JSON.stringify({project_title:'Hồ sơ mẫu thiếu trường tùy chọn',participation_pledge:false}),JSON.stringify(fields)]);
 const legacyId='fa000000-2026-4000-8000-000000000011';
 const oldPayload={title:'[QA] Hồ sơ đã nộp từ biểu mẫu gốc',field:'Khoa học dữ liệu',summary:'Mẫu để kiểm tra tổng hợp không sót nguồn dữ liệu.',questions:['Câu hỏi kiểm thử thứ nhất','Câu hỏi kiểm thử thứ hai'],members:[{id:'qa-member',name:'Sinh viên QA nguồn gốc',university:'Đại học QA',major:'Khoa học dữ liệu',year:'3',email:'student@local.invalid',student_id:'QA0002',club:'CLB QA',presenter:true}],research_confirmed:true,unpublished_confirmed:true,attendance_confirmed:true,rules_confirmed:true,privacy_confirmed:true};
 await qa.sql("insert into public.forum_applications(id,owner_id,code,status,payload,submitted_at) values($1,$2,'QA-DD-001','submitted',$3,now())",[legacyId,owner.id,JSON.stringify(oldPayload)]);
 const oldPath=`${owner.id}/${legacyId}/abstract.pdf`;qa.files.set('forum-private/'+oldPath,qa.files.get('event-submission-files/'+pdf.path));
 await qa.sql('insert into storage.objects(bucket_id,name,metadata) values($1,$2,$3)',['forum-private',oldPath,{mimetype:'application/pdf',size:pdf.size}]);
 await qa.sql("insert into public.forum_documents(application_id,kind,path,file_name) values($1,'abstract',$2,'bai-phan-bien-nguon-goc.pdf')",[legacyId,oldPath]);
 return id;
}
