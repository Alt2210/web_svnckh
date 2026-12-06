import type { FormField } from '../services/event-content.service';
import { forumFields } from './forum.ts';

// Thể lệ Diễn đàn, mục hồ sơ: giữ mã trường của mẫu TRK95 để đọc lại câu trả lời cũ.
export const forumRegistrationTemplate:FormField[]=[
 {id:'project_title',label:'Tên đề tài nghiên cứu',type:'text',required:true,section:'Thông tin đề tài'},
 {id:'research_field',label:'Lĩnh vực nghiên cứu',type:'select',required:true,section:'Thông tin đề tài',options:forumFields},
 {id:'research_summary',label:'Giới thiệu ngắn / kết quả bước đầu (nếu có)',type:'textarea',required:false,section:'Thông tin đề tài'},
 {id:'council_questions',label:'02–03 câu hỏi cụ thể gửi Hội đồng',type:'textarea',required:true,section:'Thông tin đề tài'},
 {id:'team_members',label:'Thông tin nhóm sinh viên (01–03 người)',type:'team_members',required:true,section:'Thông tin thành viên',max_size_mb:10},
 {id:'extended_abstract',label:'Tóm tắt mở rộng 02–04 trang, IEEE hai cột, ẩn tên tác giả và trường',type:'file',required:true,section:'Tài liệu hồ sơ',accept:'.pdf',max_size_mb:10,anonymous:true},
 {id:'advisor_confirmation',label:'Xác nhận của giảng viên hướng dẫn có chữ ký (PDF)',type:'file',required:true,section:'Tài liệu hồ sơ',accept:'.pdf',max_size_mb:10},
 {id:'research_confirmed',label:'Đề tài đang triển khai, có phương pháp và kết quả bước đầu.',type:'consent',required:true,section:'Cam kết'},
 {id:'unpublished_confirmed',label:'Công trình chưa được chấp nhận đăng toàn văn tại hội nghị hoặc tạp chí.',type:'consent',required:true,section:'Cam kết'},
 {id:'participation_pledge',label:'Tôi cam kết thông tin chính xác và nhóm sẽ tham dự Diễn đàn ngày 19/12/2026.',type:'consent',required:true,section:'Cam kết'},
 {id:'rules_confirmed',label:'Tôi đã đọc và đồng ý Thể lệ tham dự Diễn đàn.',type:'consent',required:true,section:'Cam kết'},
 {id:'privacy_confirmed',label:'Tôi đồng ý cung cấp thông tin và minh chứng sinh viên để ban tổ chức xét hồ sơ.',type:'consent',required:true,section:'Cam kết'},
];

// Bổ sung trường còn thiếu; giữ nguyên mã, cấu hình và thứ tự của mọi câu hỏi hiện có.
export function appendMissingFields(current:FormField[],template:FormField[]):FormField[]{
 const ids=new Set(current.map(field=>field.id));
 return [...current,...template.filter(field=>!ids.has(field.id)).map(field=>({...field,options:field.options?[...field.options]:undefined}))];
}
