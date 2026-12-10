import {useAsyncData} from '../hooks/useAsyncData';
import {loadApplicationHistory,clubDocumentUrl} from '../services/clubs.service';
import type {Club,ClubDocument} from '../types/domain';
import type {ClubRegistration} from '../lib/club-registration';
import {registrationFieldLabels} from '../lib/club-registration';
import type {FormField} from '../services/event-content.service';
import {SubmissionFormReview} from './SubmissionFormReview';
import {PrivateAttachment} from './PrivateAttachment';
import {Notice} from './PortalLayout';

export function ClubSubmittedForm({applicationId,version,club,registration,documents}:{applicationId:string;version:number;club:Club;registration?:ClubRegistration;documents:ClubDocument[]}){
 const query=useAsyncData(()=>loadApplicationHistory(applicationId),`${applicationId}:${version}`);
 if(query.loading)return <p role="status">Đang tải bản hồ sơ đã nộp…</p>;
 if(query.error)return <Notice tone="error">Không tải được bản hồ sơ đã nộp: {query.error}</Notice>;
 const snapshot=query.data?.versions.find(v=>v.version===version)?.snapshot;
 const savedClub=snapshot?.club||club,savedRegistration=snapshot?snapshot.registration_details?.payload:registration;
 const labels:Record<string,string>={name:'Tên câu lạc bộ',abbreviation:'Tên viết tắt',university:'Đơn vị chủ quản',province:'Tỉnh / thành phố',field:'Lĩnh vực',contact_email:'Email liên hệ',description:'Giới thiệu câu lạc bộ'};
 const answers:Record<string,unknown>={...savedClub,...savedRegistration};
 if(answers.registration_type)answers.registration_type=answers.registration_type==='official'?'Thành viên chính thức':'Câu lạc bộ liên kết';
 const fields:FormField[]=[...Object.entries(labels).map(([id,label])=>({id,label,type:'text' as const,required:false,section:'Thông tin câu lạc bộ'})),...Object.entries(registrationFieldLabels).filter(([id])=>id!=='establishment_document').map(([id,label])=>({id,label,type:typeof answers[id]==='boolean'?'consent' as const:'text' as const,required:false,section:'Thông tin đăng ký theo Quy chế'}))];
 return <>{!snapshot&&<Notice>Hồ sơ cũ chưa có bản chụp phiên bản; dưới đây là thông tin hiện có của CLB.</Notice>}<SubmissionFormReview fields={fields} answers={answers} resolveUrl={clubDocumentUrl}/><h3>Minh chứng tại thời điểm nộp</h3>{(snapshot?.documents||documents).map(doc=><PrivateAttachment key={doc.id} path={doc.path} fileName={doc.file_name} resolveUrl={clubDocumentUrl} initialOpen/>)}</>;
}
