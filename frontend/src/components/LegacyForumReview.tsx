import {SubmissionFormReview} from './SubmissionFormReview';
import {forumDocumentUrl} from '../services/forum.service';
import type {FormField} from '../services/event-content.service';

const definitions:FormField[]=[
 {id:'title',label:'Tên đề tài nghiên cứu',type:'text',section:'Thông tin đề tài',required:true},
 {id:'field',label:'Lĩnh vực nghiên cứu',type:'text',section:'Thông tin đề tài',required:true},
 {id:'summary',label:'Giới thiệu và kết quả bước đầu',type:'textarea',section:'Thông tin đề tài',required:false},
 {id:'questions',label:'Câu hỏi gửi Hội đồng',type:'textarea',section:'Thông tin đề tài',required:true},
 {id:'members',label:'Thông tin nhóm sinh viên',type:'team_members',section:'Thông tin thành viên',required:true},
 ...Object.entries({research_confirmed:'Đề tài đang triển khai, có phương pháp và kết quả bước đầu.',unpublished_confirmed:'Công trình chưa được chấp nhận đăng toàn văn.',attendance_confirmed:'Cam kết tham dự trực tiếp.',rules_confirmed:'Đồng ý Thể lệ tham dự.',privacy_confirmed:'Đồng ý xử lý thông tin để xét hồ sơ.'}).map(([id,label])=>({id,label,type:'consent' as const,section:'Cam kết',required:true})),
];
export function LegacyForumReview({payload}:{payload:object}){return <SubmissionFormReview fields={definitions} answers={payload as Record<string,unknown>} resolveUrl={forumDocumentUrl}/>;}
