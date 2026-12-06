import { Fragment, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, Download, Search } from 'lucide-react';
import { EventShell } from './EventsPage';
import { EventCover } from '../components/EventCover';
import { EmptyState, Notice } from '../components/PortalLayout';
import { useAuth } from '../contexts/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { dateLabel, type NetworkEvent } from '../types/domain';
import { findEventById, listContentFeed, loadEventDocuments, loadFormSubmission, loadForumEvent, loadNewsPost, publicContentUrl, submitForumApplication, uploadForumFile, type FormField, type NewsPost } from '../services/content.service';
import { readableError } from '../lib/errors';

type ContentItem = {kind:'event';event:NetworkEvent}|{kind:'news';post:NewsPost};
const dateOf=(item:ContentItem)=>item.kind==='event'?item.event.starts_at:item.post.published_at||item.post.created_at;
const titleOf=(item:ContentItem)=>item.kind==='event'?item.event.title:item.post.title;
const categoryOf=(item:ContentItem)=>item.kind==='event'?item.event.category:item.post.category;
const isForum=(item:ContentItem)=>item.kind==='event'&&item.event.title.trim().toLocaleLowerCase('vi')==='diễn đàn svnckh 2026';
function itemLink(item:ContentItem) { return item.kind==='event'?`#/hoat-dong/${item.event.id}`:item.post.is_demo?'#/dien-dan-svnckh-2026':`#/su-kien/tin/${item.post.id}`; }

function ContentTile({item}:{item:ContentItem}) {
  const image=item.kind==='event'?item.event.cover_path:item.post.cover_path;
  const fallback=item.kind==='event'?<EventCover event={item.event}/>:null;
  const featured=item.kind==='event'?item.event.is_featured:item.post.is_featured;
  const demoImage=item.kind==='news'&&item.post.is_demo?item.post.demo_image:null;
  return <article className="content-tile"><a className="content-tile-image" href={itemLink(item)}>{demoImage?<img src={demoImage} alt="Ảnh minh họa cho nội dung demo" loading="lazy"/>:image?<img src={publicContentUrl(image)} alt="" loading="lazy"/>:fallback}<span>{item.kind==='news'&&item.post.is_demo?'Demo':featured?'Nổi bật':item.kind==='event'?'Sự kiện':'Tin tức'}</span></a><div className="content-tile-copy"><small>{categoryOf(item)}</small><h3><a href={itemLink(item)}>{titleOf(item)}</a></h3><time>{dateLabel(dateOf(item))}</time><p>{item.kind==='event'?item.event.description:item.post.summary}</p><a className="content-read-more" href={itemLink(item)}>{item.kind==='news'&&item.post.is_demo?'Xem thông tin diễn đàn':'Đọc chi tiết'} <ArrowUpRight size={15}/></a></div></article>;
}
export function LandingContentSection() {
  const query=useAsyncData(listContentFeed,'home-news-events');
  const items=useMemo(()=>[...(query.data?.events||[]).map(event=>({kind:'event' as const,event})),...(query.data?.news||[]).map(post=>({kind:'news' as const,post}))].sort((a,b)=>Number(b.kind==='event'?b.event.is_featured:b.post.is_featured)-Number(a.kind==='event'?a.event.is_featured:a.post.is_featured)||Number(isForum(b))-Number(isForum(a))||new Date(dateOf(b)).getTime()-new Date(dateOf(a)).getTime()).slice(0,4),[query.data]);
  const hasForum=items.some(isForum);
  return <section className="activities section-pad" id="hoat-dong"><div className="section-kicker"><span>02</span><i/>TIN TỨC – SỰ KIỆN</div><div className="activities-heading"><h2>Chuyện mới<br/><em>từ Mạng lưới.</em></h2><p>Theo dõi chương trình, cơ hội và những dấu ấn nghiên cứu của cộng đồng sinh viên.</p></div>{query.error&&<Notice tone="error">{query.error}</Notice>}{query.loading?<Notice>Đang tải tin tức – sự kiện…</Notice>:<>{query.data?.demo_mode&&<Notice>Nội dung bên dưới là dữ liệu demo vì cơ sở dữ liệu Tin tức – Sự kiện chưa được khởi tạo.</Notice>}{!hasForum&&<div className="forum-inline-feature"><span className="portal-eyebrow">DIỄN ĐÀN · HẠN NỘP HỒ SƠ 10.12.2026</span><h3>Diễn đàn SVNCKH 2026</h3><p>19/12/2026 · Trường Đại học VinUni</p><a className="p-btn" href="#/dien-dan-svnckh-2026">Xem thông tin và nộp hồ sơ <ArrowUpRight size={16}/></a></div>}{items.length>0&&<div className="home-content-grid">{items.map(item=><ContentTile key={`${item.kind}:${item.kind==='event'?item.event.id:item.post.id}`} item={item}/>)}</div>}</>}<a className="underlined-link" href="#/su-kien">Xem tất cả Tin tức – Sự kiện <ArrowUpRight size={17}/></a></section>;
}
export function NewsEventsPage() {
  const query=useAsyncData(listContentFeed,'news-events-feed');
  const [search,setSearch]=useState(''),[kind,setKind]=useState('all'),[category,setCategory]=useState('all'),[sort,setSort]=useState('newest');
  const items=useMemo(()=>{
    const all:ContentItem[]=[...(query.data?.events||[]).map(event=>({kind:'event' as const,event})),...(query.data?.news||[]).map(post=>({kind:'news' as const,post}))];
    const q=search.trim().toLocaleLowerCase('vi');
    return all.filter(item=>(kind==='all'||item.kind===kind)&&(category==='all'||categoryOf(item)===category)&&(!q||`${titleOf(item)} ${categoryOf(item)} ${item.kind==='event'?item.event.location:item.post.summary}`.toLocaleLowerCase('vi').includes(q)))
      .sort((a,b)=>Number(b.kind==='event'?b.event.is_featured:b.post.is_featured)-Number(a.kind==='event'?a.event.is_featured:a.post.is_featured)||Number(isForum(b))-Number(isForum(a))||(sort==='newest'?new Date(dateOf(b)).getTime()-new Date(dateOf(a)).getTime():new Date(dateOf(a)).getTime()-new Date(dateOf(b)).getTime()));
  },[query.data,search,kind,category,sort]);
  const categories=[...new Set([...(query.data?.events||[]).map(e=>e.category),...(query.data?.news||[]).map(n=>n.category)])].sort();
  const hasPinnedFallback=kind==='all'&&category==='all'&&!items.some(isForum)&&!items.some(item=>item.kind==='event'?item.event.is_featured:item.post.is_featured);
  return <EventShell title="Tin tức – Sự kiện" subtitle="Cập nhật chương trình, cơ hội và câu chuyện nghiên cứu của Mạng lưới."><div className="content-browser">
    <aside className="content-filters"><h2>Bộ lọc</h2><label>Tìm kiếm<span className="content-search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Tìm tin, sự kiện…"/></span></label><label>Chuyên mục<select value={kind} onChange={e=>setKind(e.target.value)}><option value="all">Tất cả</option><option value="news">Tin tức</option><option value="event">Sự kiện</option></select></label><label>Chủ đề<select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">Tất cả chủ đề</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button className="p-btn secondary" onClick={()=>{setSearch('');setKind('all');setCategory('all')}}>Xóa bộ lọc</button></aside>
    <div className="content-results"><div className="content-results-toolbar"><span>{query.loading?'Đang tải…':`${items.length+(hasPinnedFallback?1:0)} kết quả`}</span><label>Sắp xếp<select value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option></select></label></div>
      {!query.loading&&hasPinnedFallback&&<a className="content-forum-pin" href="#/dien-dan-svnckh-2026"><span>HẠN NỘP HỒ SƠ · 10/12/2026</span><strong>Diễn đàn SVNCKH 2026</strong><small>19/12/2026 · Trường Đại học VinUni</small><b>Xem thông tin <ArrowUpRight size={16}/></b></a>}
      {!query.loading&&query.data?.demo_mode&&<Notice>Nội dung demo để xem trước giao diện. Tin thật sẽ được hiển thị sau khi quản trị viên cấu hình cơ sở dữ liệu.</Notice>}
      {query.error&&<Notice tone="error">{query.error}</Notice>}
      {!query.loading&&<div className="content-grid">{items.map(item=><ContentTile key={`${item.kind}:${item.kind==='event'?item.event.id:item.post.id}`} item={item}/>)}</div>}
      {!query.loading&&!items.length&&!hasPinnedFallback&&!query.error&&<EmptyState title="Chưa có nội dung phù hợp" description="Thử đổi từ khóa hoặc bộ lọc."/>}
    </div>
  </div></EventShell>;
}

export function NewsPostDetailPage({id}:{id:string}) {
  const query=useAsyncData(()=>loadNewsPost(id),id);
  const data=query.data;
  return <EventShell title={data?.post.title||'Tin tức – Sự kiện'} subtitle={data?.post.category}><a className="p-back" href="#/su-kien"><ArrowLeft size={16}/> Tất cả tin tức – sự kiện</a>{query.error&&<Notice tone="error">{query.error}</Notice>}{data&&<article className="news-detail">{data.post.cover_path&&<img className="news-detail-cover" src={publicContentUrl(data.post.cover_path)} alt=""/>}<span className="portal-eyebrow">{data.post.category}</span><h1>{data.post.title}</h1><time>{data.post.published_at&&dateLabel(data.post.published_at)}</time><p className="news-summary">{data.post.summary}</p><div className="news-body">{data.post.body.split(/\n{2,}/).filter(Boolean).map((paragraph,i)=><p key={i}>{paragraph}</p>)}</div>{data.documents.length>0&&<section className="news-downloads"><h2>Tài liệu đính kèm</h2>{data.documents.map(doc=><a key={doc.id} href={publicContentUrl(doc.path)} download={doc.file_name}><Download size={17}/>{doc.file_name}</a>)}</section>}</article>}</EventShell>;
}

type FileAnswer={path:string;name:string;size:number;type:string};
function FieldInput({field,value,onChange,onFile}:{field:FormField;value:unknown;onChange:(value:unknown)=>void;onFile:(file:File)=>void}) {
  const choices=field.options||[];
  if(field.type==='textarea')return <textarea required={field.required} value={String(value||'')} rows={4} onChange={e=>onChange(e.target.value)}/>;
  if(field.type==='select')return <select required={field.required} value={String(value||'')} onChange={e=>onChange(e.target.value)}><option value="">Chọn một phương án</option>{choices.map(c=><option key={c}>{c}</option>)}</select>;
  if(field.type==='radio')return <div className="forum-options">{choices.map(c=><label key={c}><input type="radio" required={field.required&&!value} checked={value===c} onChange={()=>onChange(c)}/>{c}</label>)}</div>;
  if(field.type==='checkboxes')return <div className="forum-options">{choices.map(c=><label key={c}><input type="checkbox" checked={Array.isArray(value)&&value.includes(c)} onChange={e=>onChange(e.target.checked?[...(Array.isArray(value)?value:[]),c]:(Array.isArray(value)?value:[]).filter(x=>x!==c))}/>{c}</label>)}</div>;
  if(field.type==='consent')return <div className="forum-consent"><input aria-label={field.label} type="checkbox" required={field.required} checked={value===true} onChange={e=>onChange(e.target.checked)}/><span>{field.label}</span></div>;
  if(field.type==='file')return <><input type="file" required={field.required&&!value} accept={field.accept||'.pdf,.doc,.docx,.jpg,.jpeg,.png'} onChange={e=>{const file=e.target.files?.[0];if(file)onFile(file)}}/><small>{value&&typeof value==='object'?(value as FileAnswer).name:`Tối đa ${field.max_size_mb||10} MB${field.anonymous?' · tệp này sẽ xuất trong gói phản biện ẩn danh':''}`}</small></>;
  return <input type="text" required={field.required} maxLength={500} value={String(value||'')} onChange={e=>onChange(e.target.value)}/>;
}

export function ForumSubmissionPage({id}:{id?:string}) {
  const auth=useAuth();
  const query=useAsyncData(()=>id?findEventById(id):loadForumEvent(),id||'forum-event');
  const documentsQuery=useAsyncData(()=>query.data?loadEventDocuments(query.data.id):Promise.resolve([]),query.data?.id||'no-forum-docs');
  const previous=useAsyncData(()=>query.data&&auth.session?.user.email_confirmed_at?loadFormSubmission(query.data.id,auth.session.user.id):Promise.resolve(null),`${query.data?.id||''}:${auth.session?.user.id||''}`);
  const [answers,setAnswers]=useState<Record<string,unknown>>({}),[files,setFiles]=useState<Record<string,File>>({}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[code,setCode]=useState('');
  const event=query.data;
  const isForumEvent=!id||event?.title.trim().toLocaleLowerCase('vi')==='diễn đàn svnckh 2026';
  useEffect(()=>{if(previous.data)setAnswers(previous.data.answers)},[previous.data]);
  function setAnswer(id:string,value:unknown){setAnswers(current=>({...current,[id]:value}));}
  async function uploadFile(file:File,key:string) {
    const meta=fieldByKey(key); if(file.size>(meta?.max_size_mb||10)*1024*1024){setError(`Tệp ${file.name} vượt quá ${meta?.max_size_mb||10} MB.`);return;}
    setFiles(current=>({...current,[key]:file}));
  }
  const fields=event?.form_schema||[];
  function fieldByKey(key:string){return fields.find(f=>f.id===key.split(':')[0]);}
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();if(!event||!auth.session)return;setBusy(true);setError('');
    try {
      const next={...answers};
      for(const [key,file] of Object.entries(files)) {
        const uploaded=await uploadForumFile(auth.session.user.id,event.id,file);
        if(key.startsWith('team:')){const [,index,attachment]=key.split(':');const teamField=fields.find(field=>field.type==='team_members');if(teamField){const people=[...((next[teamField.id] as TeamMember[])||[])];people[Number(index)]={...people[Number(index)],[attachment]:uploaded};next[teamField.id]=people}}
        else next[key]=uploaded;
      }
      const result=await submitForumApplication(event.id,next);setCode(result);
    } catch(err){setError(readableError(err));} finally{setBusy(false);}
  }
  return <EventShell title={isForumEvent?'Diễn đàn SVNCKH 2026':`Biểu mẫu sự kiện${event?`: ${event.title}`:''}`} subtitle="Biểu mẫu trực tuyến, tách biệt với đăng ký chỗ dự sự kiện."><a className="p-back" href="#/su-kien"><ArrowLeft size={16}/> Tin tức – Sự kiện</a>{query.error&&<Notice tone="error">{query.error}</Notice>}{query.loading&&<Notice>Đang tải thông tin sự kiện…</Notice>}{event&&previous.data&&<Notice>Đã có hồ sơ với mã ẩn danh <strong>{previous.data.anonymous_code}</strong>. Có thể cập nhật câu trả lời và tệp trước hạn nhận hồ sơ.</Notice>}
    <section className="forum-intro"><span className="portal-eyebrow">{isForumEvent?'DIỄN ĐÀN SVNCKH 2026':'BIỂU MẪU SỰ KIỆN'}</span><h2>{isForumEvent?'19/12/2026 · Trường Đại học VinUni':event?`${dateLabel(event.starts_at)} · ${event.location||'Địa điểm sẽ được công bố'}`:''}</h2><p>{isForumEvent?'Hạn nhận hồ sơ: 10/12/2026.':`Thời gian nhận hồ sơ: ${event?.form_opens_at?dateLabel(event.form_opens_at):'—'} – ${event?.form_closes_at?dateLabel(event.form_closes_at):'—'}.`} Người nộp cần đăng nhập tài khoản đã xác minh email.</p><div className="forum-doc-links">{documentsQuery.data?.map(doc=><a key={doc.id} href={publicContentUrl(doc.path)} download={doc.file_name}>{doc.file_name}<Download size={16}/></a>)}{isForumEvent&&<a href="https://www.ieee.org/conferences/publishing/templates.html" target="_blank" rel="noreferrer">Mẫu IEEE hai cột <ArrowUpRight size={16}/></a>}</div>{isForumEvent&&!documentsQuery.data?.length&&<small>Kế hoạch, thể lệ và mẫu xác nhận GVHD sẽ xuất hiện tại đây khi ban tổ chức tải lên.</small>}</section>
    {isForumEvent&&!event&&!query.loading&&<Notice>Thông tin Diễn đàn đã được công bố. Biểu mẫu nộp hồ sơ sẽ hiển thị tại đây sau khi ban tổ chức cấu hình hệ thống.</Notice>}
    {code?<Notice tone="success">Đã nhận hồ sơ. Mã ẩn danh của nhóm: <strong>{code}</strong>. Bạn có thể quay lại biểu mẫu để cập nhật hồ sơ trước hạn.</Notice>:event&&(!auth.session||!auth.session.user.email_confirmed_at)?<Notice>{auth.session?'Hãy xác minh email trước khi nộp hồ sơ.':'Đăng nhập và xác minh email để nộp hồ sơ.'} {!auth.session&&<a className="p-btn" href={`#/dang-nhap?next=/su-kien/ho-so/${event.id}`}>Đăng nhập để tiếp tục</a>}</Notice>:event&&(!event.form_enabled||!fields.length)?<Notice>Ban tổ chức đang hoàn thiện biểu mẫu tiếp nhận. Vui lòng quay lại sau.</Notice>:event&&<form className="forum-form" onSubmit={e=>{void submit(e)}}>
      {fields.map((field,index)=><Fragment key={field.id}>{field.section&&(!index||fields[index-1].section!==field.section)&&<h2 className="forum-section-heading">{field.section}</h2>}<section className="p-card forum-field"><label><span className="forum-field-number">{String(index+1).padStart(2,'0')}</span>{field.label}{field.required&&<b> *</b>}</label>{field.type==='team_members'?<TeamMembers value={(answers[field.id] as TeamMember[])||[{name:'',student_id:'',university:'',email:'',phone:'',presenter:true}]} onChange={v=>setAnswer(field.id,v)} files={files} onFile={uploadFile} maxSize={field.max_size_mb||10}/>:<FieldInput field={field} value={answers[field.id]} onChange={value=>setAnswer(field.id,value)} onFile={file=>{void uploadFile(file,field.id)}}/>}</section></Fragment>)}
      {error&&<Notice tone="error">{error}</Notice>}<button className="p-btn" disabled={busy}>{busy?'Đang tải tệp và nộp hồ sơ…':'Nộp hồ sơ Diễn đàn'}</button>
    </form>}
  </EventShell>;
}

interface TeamMember {name:string;student_id:string;university:string;email:string;phone:string;presenter:boolean;portrait?:FileAnswer;student_card?:FileAnswer}
function TeamMembers({value,onChange,files,onFile,maxSize}:{value:TeamMember[];onChange:(v:TeamMember[])=>void;files:Record<string,File>;onFile:(file:File,key:string)=>Promise<void>;maxSize:number}) {
  const count=Math.max(1,value.length);
  const update=(index:number,key:keyof TeamMember,next:unknown)=>onChange(value.map((m,i)=>i===index?{...m,[key]:next}:m));
  const addFile=(index:number,key:'portrait'|'student_card',file:File)=>{const token=`team:${index}:${key}`;void onFile(file,token);};
  return <div className="team-members"><label>Số thành viên<select value={count} onChange={e=>{const n=Number(e.target.value);const next=Array.from({length:n},(_,i)=>value[i]||{name:'',student_id:'',university:'',email:'',phone:'',presenter:i===0});if(!next.some(m=>m.presenter))next[0].presenter=true;onChange(next)}}>{[1,2,3].map(n=><option key={n} value={n}>{n} sinh viên</option>)}</select></label>{Array.from({length:count},(_,index)=>{const member=value[index]||{name:'',student_id:'',university:'',email:'',phone:'',presenter:index===0};return <fieldset className="team-member" key={index}><legend>Thành viên {index+1}</legend><label>Họ và tên<input required value={member.name} onChange={e=>update(index,'name',e.target.value)}/></label><label>Mã số sinh viên<input required value={member.student_id} onChange={e=>update(index,'student_id',e.target.value)}/></label><label>Trường / đơn vị<input required value={member.university} onChange={e=>update(index,'university',e.target.value)}/></label><div className="form-grid"><label>Email<input type="email" required value={member.email} onChange={e=>update(index,'email',e.target.value)}/></label><label>Số điện thoại<input type="tel" required value={member.phone} onChange={e=>update(index,'phone',e.target.value)}/></label></div><label className="forum-consent"><input type="radio" name="presenter" checked={member.presenter} onChange={()=>onChange(value.map((m,i)=>({...m,presenter:i===index})))}/>Đại diện trình bày</label><label>Ảnh chân dung<input type="file" accept="image/png,image/jpeg" required={!member.portrait} onChange={e=>{const f=e.target.files?.[0];if(f)addFile(index,'portrait',f)}}/><small>{files[`team:${index}:portrait`]?.name||member.portrait?.name||`JPG/PNG · tối đa ${maxSize} MB`}</small></label><label>Thẻ sinh viên<input type="file" accept="image/png,image/jpeg,application/pdf" required={!member.student_card} onChange={e=>{const f=e.target.files?.[0];if(f)addFile(index,'student_card',f)}}/><small>{files[`team:${index}:student_card`]?.name||member.student_card?.name||`PDF/JPG/PNG · tối đa ${maxSize} MB`}</small></label></fieldset>})}</div>;
}
