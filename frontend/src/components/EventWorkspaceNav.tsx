import {useRoute} from '../lib/navigation';
export function EventWorkspaceNav({id,isForum=false}:{id:string;isForum?:boolean}){
 const route=useRoute().split('?')[0],base=`/admin/su-kien/${id}`;
 const links=[['sua','Thông tin'],['bieu-mau','Biểu mẫu'],['nguoi-tham-gia','Người tham gia'],['dang-ky',isForum?'Hồ sơ Diễn đàn':'Câu trả lời đăng ký'],...(isForum?[['ho-so-dien-dan','Hồ sơ nghiên cứu trước đây']]:[])];
 return <><a className="p-back" href="#/admin/su-kien">← Quản lý sự kiện</a><nav className="event-workspace-nav" aria-label="Quản lý sự kiện đang chọn">{links.map(([path,label])=><a key={path} href={`#${base}/${path}`} aria-current={route===`${base}/${path}`?'page':undefined}>{label}</a>)}</nav></>;
}
