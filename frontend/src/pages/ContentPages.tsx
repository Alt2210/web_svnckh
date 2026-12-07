import { DocumentAttachment } from '../components/DocumentPreview';
import { FORUM_SELECTION_NOTE } from '../lib/forum';
import { Fragment, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import { EventShell } from './EventsPage';
import { FeaturedEventsCarousel } from '../components/FeaturedEventsCarousel';
import { highlightedEvents } from '../lib/event-highlights';
import { EventCover } from '../components/EventCover';
import { EmptyState, Notice, PortalLayout } from '../components/PortalLayout';
import { useAuth } from '../contexts/AuthContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { dateLabel } from '../types/domain';
import { findEventById, listContentFeed, loadFormSubmission, loadForumEvent, loadNewsPost, publicContentUrl, submitForumApplication, uploadForumFile, type FormField } from '../services/event-content.service';
import { articleFiles } from '../services/content.service';
import { contentCatalog, filterCatalog, type CatalogItem, type CatalogFilters } from '../lib/content-catalog';
import { readableError } from '../lib/errors';

function CatalogImage({item}:{item:CatalogItem}) {
 const query=useAsyncData(()=>item.articleId?articleFiles(item.articleId):Promise.resolve([]),item.articleId||item.id);
 const cover=query.data?.filter(file=>file.kind==='cover').at(-1)?.url;
 if(item.event)return <EventCover event={item.event}/>;
 const image=cover||(item.image?.startsWith('content/')?publicContentUrl(item.image):item.image);
 return image?<img src={image} alt="" loading="lazy"/>:<div className="content-image-empty"><span>SVNCKH</span><small>{item.kind==='event'?'Sự kiện':'Tin tức'}</small></div>;
}
export function ContentTile({item}:{item:CatalogItem}) {
 return <article className="content-tile"><a className="content-tile-image" href={item.href} aria-label={item.title}><CatalogImage item={item}/></a><div className="content-tile-copy"><small>{item.kind==='event'?'Sự kiện':'Tin tức'} · {item.category}{item.pinned?' · Đã ghim':''}</small><h3><a href={item.href}>{item.title}</a></h3>{item.date?<time dateTime={item.date}>{dateLabel(item.date)}</time>:<span className="content-archive-label">Tư liệu chương trình</span>}</div></article>;
}
export function LandingContentSection({feed,loading,error}:{feed:import('../services/event-content.service').ContentFeed|null;loading:boolean;error:string}){
 const query={data:feed,loading,error};const all=contentCatalog(feed||undefined);
 const news=filterCatalog(all,{search:'',kind:'news',category:'all',from:'',to:'',sort:'newest'}).slice(0,4);
 return <section className="activities section-pad" id="su-kien"><div className="section-kicker"><span>02</span><i/>TIN TỨC &amp; SỰ KIỆN</div>{query.loading?<Notice>Đang tải…</Notice>:<>{query.error&&<Notice tone="error">{query.error}</Notice>}<FeaturedEventsCarousel events={highlightedEvents(query.data)}/><div className="activities-heading"><h2>Tin tức</h2><a className="underlined-link" href="#/tin-tuc">Tất cả tin tức →</a></div>{news.length?<div className="home-content-grid">{news.map(item=><ContentTile key={item.id} item={item}/>)}</div>:<p>Các thông báo mới sẽ được đăng tại đây.</p>}<a className="underlined-link" href="#/su-kien">Xem tất cả sự kiện →</a></>}</section>;
}
const initialFilters:CatalogFilters={search:'',kind:'all',category:'all',from:'',to:'',sort:'newest'};
export function NewsEventsPage({kind='event'}:{kind?:'news'|'event'}) {
 const query=useAsyncData(listContentFeed,'news-events-feed');
 const defaults={...initialFilters,kind};
 const [draft,setDraft]=useState(defaults),[filters,setFilters]=useState(defaults),[page,setPage]=useState(0);
 const all=useMemo(()=>contentCatalog(query.data||undefined),[query.data]);
 const items=useMemo(()=>filterCatalog(all,filters),[all,filters]);
 const categories=[...new Set(all.filter(item=>item.kind===kind).map(item=>item.category))].sort((a,b)=>a.localeCompare(b,'vi'));
 function update(key:keyof CatalogFilters,value:string){setDraft(current=>({...current,[key]:value}));}
 function apply(event:FormEvent){event.preventDefault();setFilters(draft);setPage(0);}
 return <PortalLayout title={kind==='news'?'Tin tức':'Sự kiện'} subtitle={kind==='news'?'Bài viết và thông báo của Mạng lưới SVNCKH.':'Chương trình và đăng ký tham gia sự kiện.'}><nav className="content-kind-tabs" aria-label="Tin tức và sự kiện"><a href="#/tin-tuc" aria-current={kind==='news'?'page':undefined}>Tin tức</a><a href="#/su-kien" aria-current={kind==='event'?'page':undefined}>Sự kiện</a></nav>{kind==='event'&&<FeaturedEventsCarousel events={highlightedEvents(query.data)}/>}<div className="content-browser"><aside className="content-filters"><h2>Bộ lọc</h2><form onSubmit={apply}><label>Tìm kiếm<span className="content-search"><Search size={17}/><input type="search" value={draft.search} onChange={e=>update('search',e.target.value)} placeholder="Tìm tin, sự kiện…"/></span></label><details><summary>Khoảng thời gian</summary><label>Từ ngày<input type="date" value={draft.from} max={draft.to||undefined} onChange={e=>update('from',e.target.value)}/></label><label>Đến ngày<input type="date" value={draft.to} min={draft.from||undefined} onChange={e=>update('to',e.target.value)}/></label><small>Ngày diễn ra sự kiện hoặc ngày đăng tin, theo giờ Việt Nam.</small></details><details><summary>Chủ đề</summary><label>Chọn chủ đề<select value={draft.category} onChange={e=>update('category',e.target.value)}><option value="all">Tất cả chủ đề</option>{categories.map(category=><option key={category}>{category}</option>)}</select></label></details><button className="p-btn" type="submit">Áp dụng</button><button type="button" className="text-button" onClick={()=>{setDraft(defaults);setFilters(defaults);setPage(0);}}>Xóa bộ lọc</button></form></aside><section className="content-results" aria-label="Kết quả tin tức và sự kiện"><div className="content-results-toolbar"><span role="status">{query.loading?'Đang tải…':items.length+' kết quả'}</span><label>Sắp xếp<select value={filters.sort} onChange={e=>{const sort=e.target.value;setFilters(current=>({...current,sort}));setDraft(current=>({...current,sort}));setPage(0);}}><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option></select></label></div>{query.error&&<Notice tone="error">Không tải được nội dung mới: {query.error}</Notice>}{query.data?.schemaPending&&<Notice>Một phần bảng tin chưa được cấu hình. Các nội dung hiện có vẫn được hiển thị.</Notice>}{!query.loading&&<><div className="content-grid">{items.slice(page*12,page*12+12).map(item=><ContentTile key={item.id} item={item}/>)}</div>{!items.length&&<EmptyState title="Chưa có nội dung phù hợp" description="Thử đổi từ khóa hoặc bộ lọc."/>}{items.length>12&&<nav className="page-actions" aria-label="Phân trang"><button disabled={!page} onClick={()=>setPage(page-1)}>Trang trước</button><span>Trang {page+1} / {Math.ceil(items.length/12)}</span><button disabled={(page+1)*12>=items.length} onClick={()=>setPage(page+1)}>Trang sau</button></nav>}</>}</section></div></PortalLayout>;
}

export function NewsPostDetailPage({id}:{id:string}) {
  const query=useAsyncData(()=>loadNewsPost(id),id);
  const data=query.data;
  return <EventShell title={data?.post.title||'Tin tức'} subtitle={data?.post.category}><a className="p-back" href="#/tin-tuc"><ArrowLeft size={16}/> Tất cả tin tức</a>{query.error&&<Notice tone="error">{query.error}</Notice>}{data&&<article className="news-detail">{data.post.cover_path&&<img className="news-detail-cover" src={publicContentUrl(data.post.cover_path)} alt=""/>}<span className="portal-eyebrow">{data.post.category}</span><h1>{data.post.title}</h1><time>{data.post.published_at&&dateLabel(data.post.published_at)}</time><p className="news-summary">{data.post.summary}</p><div className="news-body">{data.post.body.split(/\n{2,}/).filter(Boolean).map((paragraph,i)=><p key={i}>{paragraph}</p>)}</div>{data.documents.length>0&&<section className="news-downloads"><h2>Tài liệu đính kèm</h2>{data.documents.map(doc=><DocumentAttachment key={doc.id} src={publicContentUrl(doc.path)} fileName={doc.file_name}/>)}</section>}</article>}</EventShell>;
}

type FileAnswer={path:string;name:string;size:number;type:string};
function FieldInput({field,value,onChange,onFile}:{field:FormField;value:unknown;onChange:(value:unknown)=>void;onFile:(file:File)=>void}) {
  const choices=field.options||[];
  if(field.type==='textarea')return <textarea id={'event-field-'+field.id} aria-label={field.label} required={field.required} value={String(value||'')} rows={4} onChange={e=>onChange(e.target.value)}/>;
  if(field.type==='select')return <select id={'event-field-'+field.id} aria-label={field.label} required={field.required} value={String(value||'')} onChange={e=>onChange(e.target.value)}><option value="">Chọn một phương án</option>{choices.map(c=><option key={c}>{c}</option>)}</select>;
  if(field.type==='radio')return <div className="forum-options">{choices.map(c=><label key={c}><input name={field.id} type="radio" required={field.required&&!value} checked={value===c} onChange={()=>onChange(c)}/>{c}</label>)}</div>;
  if(field.type==='checkboxes')return <div className="forum-options">{choices.map(c=><label key={c}><input type="checkbox" checked={Array.isArray(value)&&value.includes(c)} onChange={e=>onChange(e.target.checked?[...(Array.isArray(value)?value:[]),c]:(Array.isArray(value)?value:[]).filter(x=>x!==c))}/>{c}</label>)}</div>;
  if(field.type==='consent')return <label className="forum-consent"><input aria-label={field.label} type="checkbox" required={field.required} checked={value===true} onChange={e=>onChange(e.target.checked)}/><span>{field.label}</span></label>;
  if(field.type==='file')return <><input id={'event-field-'+field.id} aria-label={field.label} type="file" required={field.required&&!value} accept={field.accept||'.pdf,.doc,.docx,.jpg,.jpeg,.png'} onChange={e=>{const file=e.target.files?.[0];if(file)onFile(file)}}/><small>{value&&typeof value==='object'?(value as FileAnswer).name:`Tối đa ${field.max_size_mb||10} MB${field.anonymous?' · tệp này sẽ xuất trong gói phản biện ẩn danh':''}`}</small></>;
  return <input id={'event-field-'+field.id} aria-label={field.label} type="text" required={field.required} maxLength={500} value={String(value||'')} onChange={e=>onChange(e.target.value)}/>;
}

export function ForumSubmissionPage({id}:{id?:string}) {
 const auth=useAuth();
 const query=useAsyncData(()=>id?findEventById(id):loadForumEvent(),id||'forum-event');
 const event=query.data;
 const previous=useAsyncData(()=>event&&auth.session?loadFormSubmission(event.id,auth.session.user.id):Promise.resolve(null),event?.id+':'+auth.session?.user.id);
 const [answers,setAnswers]=useState<Record<string,unknown>>({}),[files,setFiles]=useState<Record<string,File>>({}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState<{code:string;status:string}|null>(null);
 const fields=event?.form_schema||[];
 useEffect(()=>{if(previous.data)setAnswers(previous.data.answers);else if(!previous.loading&&event)setAnswers(Object.fromEntries((event.form_schema||[]).filter(f=>f.type==='team_members').map(f=>[f.id,[{name:'',student_id:'',university:'',major:'',year:'',club:'',email:'',phone:'',presenter:true}]])));},[previous.data,previous.loading,event]);
 function setAnswer(key:string,value:unknown){setAnswers(current=>({...current,[key]:value}));}
 async function selectFile(file:File,key:string){const field=fields.find(f=>key.startsWith('team:')?f.type==='team_members':f.id===key);if(!file.size||file.size>(field?.max_size_mb||10)*1024*1024){setError('Tệp trống hoặc vượt dung lượng cho phép.');return;}setFiles(current=>({...current,[key]:file}));setError('');}
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!event||!auth.session)return;setBusy(true);setError('');
  try{const next={...answers};
   for(const [key,file]of Object.entries(files)){
    const uploaded=await uploadForumFile(auth.session.user.id,event.id,file);
    if(key.startsWith('team:')){const [,index,attachment]=key.split(':');const field=fields.find(f=>f.type==='team_members');if(field){const members=[...((next[field.id] as TeamMember[])||[])];members[Number(index)]={...members[Number(index)],[attachment]:uploaded};next[field.id]=members;}}
    else next[key]=uploaded;
    setAnswers({...next});setFiles(current=>{const copy={...current};delete copy[key];return copy;});
   }
   setResult(await submitForumApplication(event.id,next));
  }catch(err){setError(readableError(err));}finally{setBusy(false);}
 }
 const closed=event&&(!event.form_enabled||!event.registration_enabled||event.status!=='published'||!event.form_opens_at||!event.form_closes_at||Date.now()<Date.parse(event.form_opens_at)||Date.now()>=Date.parse(event.form_closes_at)||Date.now()<Date.parse(event.registration_opens_at)||Date.now()>=Date.parse(event.registration_closes_at));
 return <EventShell title={event?'Đăng ký: '+event.title:'Đăng ký sự kiện'}><a className="p-back" href={id?'#/hoat-dong/'+id:'#/su-kien'}>← Thông tin sự kiện</a>{query.error&&<Notice tone="error">{query.error}</Notice>}{previous.error&&<Notice tone="error">{previous.error}</Notice>}{(query.loading||previous.loading)&&<Notice>Đang tải biểu mẫu…</Notice>}{event&&<p>{dateLabel(event.starts_at)} · {event.location} · Nhận đăng ký đến {event.form_closes_at?dateLabel(event.form_closes_at):'—'}.</p>}{event&&/diễn đàn.*2026/i.test(event.title)&&<Notice>{FORUM_SELECTION_NOTE}</Notice>}{previous.data&&<Notice>Đã lưu biểu mẫu với mã {previous.data.anonymous_code}. Bạn có thể cập nhật trong thời gian nhận đăng ký.</Notice>}{result?<Notice tone="success">Đã lưu đăng ký. Mã: <strong>{result.code}</strong>. {result.status==='waitlisted'?'Bạn đang trong danh sách chờ, chưa được xác nhận chỗ.':'Chỗ tham gia đã được xác nhận.'} <a href={'#/hoat-dong/'+id}>Xem trạng thái đăng ký</a></Notice>:closed?<Notice>Sự kiện chưa mở hoặc đã đóng biểu mẫu đăng ký.</Notice>:event&&!query.loading&&!previous.loading&&!previous.error&&<form className="forum-form" onSubmit={e=>{void submit(e);}}><fieldset disabled={busy}>
 {fields.map((field,index)=><Fragment key={field.id}>{field.section&&(!index||fields[index-1].section!==field.section)&&<h2 className="forum-section-heading">{field.section}</h2>}<section className="forum-field">{field.type!=='consent'&&<label htmlFor={'event-field-'+field.id}><span className="forum-field-number">{index+1}</span>{field.label}{field.required&&<b> *</b>}</label>}{field.type==='team_members'?<TeamMembers value={(answers[field.id] as TeamMember[])||[{name:'',student_id:'',university:'',email:'',phone:'',presenter:true}]} onChange={v=>setAnswer(field.id,v)} files={files} onFile={selectFile} maxSize={field.max_size_mb||10}/>:<FieldInput field={field} value={answers[field.id]} onChange={v=>setAnswer(field.id,v)} onFile={f=>{void selectFile(f,field.id);}}/>}</section></Fragment>)}
 {error&&<Notice tone="error">{error}</Notice>}<button className="p-btn" disabled={busy||!auth.session?.user.email_confirmed_at}>{busy?'Đang gửi…':'Gửi đăng ký tham gia'}</button></fieldset></form>}</EventShell>;
}

interface TeamMember {name:string;student_id:string;university:string;major?:string;year?:string;club?:string;email:string;phone:string;presenter:boolean;portrait?:FileAnswer;student_card?:FileAnswer}
function TeamMembers({value,onChange,files,onFile,maxSize}:{value:TeamMember[];onChange:(v:TeamMember[])=>void;files:Record<string,File>;onFile:(file:File,key:string)=>Promise<void>;maxSize:number}) {
  const count=Math.max(1,value.length);
  const update=(index:number,key:keyof TeamMember,next:unknown)=>onChange(value.map((m,i)=>i===index?{...m,[key]:next}:m));
  const addFile=(index:number,key:'portrait'|'student_card',file:File)=>{const token=`team:${index}:${key}`;void onFile(file,token);};
  return <div className="team-members"><label>Số thành viên<select value={count} onChange={e=>{const n=Number(e.target.value);const next=Array.from({length:n},(_,i)=>value[i]||{name:'',student_id:'',university:'',email:'',phone:'',presenter:i===0});if(!next.some(m=>m.presenter))next[0].presenter=true;onChange(next)}}>{[1,2,3].map(n=><option key={n} value={n}>{n} sinh viên</option>)}</select></label>{Array.from({length:count},(_,index)=>{const member=value[index]||{name:'',student_id:'',university:'',email:'',phone:'',presenter:index===0};return <fieldset className="team-member" key={index}><legend>Thành viên {index+1}</legend><label>Họ và tên<input required value={member.name} onChange={e=>update(index,'name',e.target.value)}/></label><label>Mã số sinh viên<input required value={member.student_id} onChange={e=>update(index,'student_id',e.target.value)}/></label><label>Trường / đơn vị<input required value={member.university} onChange={e=>update(index,'university',e.target.value)}/></label><div className="form-grid"><label>Ngành học<input required value={member.major||''} onChange={e=>update(index,'major',e.target.value)}/></label><label>Năm học<input required value={member.year||''} onChange={e=>update(index,'year',e.target.value)}/></label></div><label>CLB trực thuộc (nếu có)<input value={member.club||''} onChange={e=>update(index,'club',e.target.value)}/></label><div className="form-grid"><label>Email<input type="email" required value={member.email} onChange={e=>update(index,'email',e.target.value)}/></label><label>Số điện thoại<input type="tel" required value={member.phone} onChange={e=>update(index,'phone',e.target.value)}/></label></div><label className="forum-consent"><input type="radio" name="presenter" checked={member.presenter} onChange={()=>onChange(value.map((m,i)=>({...m,presenter:i===index})))}/>Đại diện trình bày</label><label>Ảnh chân dung<input type="file" accept="image/png,image/jpeg" required={!member.portrait} onChange={e=>{const f=e.target.files?.[0];if(f)addFile(index,'portrait',f)}}/><small>{files[`team:${index}:portrait`]?.name||member.portrait?.name||`JPG/PNG · tối đa ${maxSize} MB`}</small></label><label>Thẻ sinh viên<input type="file" accept="image/png,image/jpeg,application/pdf" required={!member.student_card} onChange={e=>{const f=e.target.files?.[0];if(f)addFile(index,'student_card',f)}}/><small>{files[`team:${index}:student_card`]?.name||member.student_card?.name||`PDF/JPG/PNG · tối đa ${maxSize} MB`}</small></label></fieldset>})}</div>;
}
