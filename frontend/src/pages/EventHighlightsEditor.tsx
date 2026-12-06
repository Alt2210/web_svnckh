import {useState} from 'react';
import {Notice} from '../components/PortalLayout';
import {useAsyncData} from '../hooks/useAsyncData';
import {listContentFeed,saveEventHighlights} from '../services/event-content.service';
import {readableError} from '../lib/errors';
import type {NetworkEvent} from '../types/domain';
export default function EventHighlightsEditor(){
 const query=useAsyncData(listContentFeed,'admin-event-highlights');
 if(query.loading)return <Notice>Đang tải sự kiện nổi bật…</Notice>;
 if(query.error)return <Notice tone="error">{query.error}</Notice>;
 const data=query.data;if(!data)return null;
 const initial=data.highlights?.map(row=>row.event_id)||data.events.filter(event=>event.is_featured&&event.visibility==='public').slice(0,5).map(event=>event.id);
 return <Editor events={data.events} initial={initial}/>;
}
function Editor({events,initial}:{events:NetworkEvent[];initial:string[]}){
 const [ids,setIds]=useState(initial),[choice,setChoice]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false);
 const available=events.filter(event=>event.status==='published'&&event.visibility==='public'&&!ids.includes(event.id));
 function reorder(index:number,offset:number){const next=[...ids];[next[index],next[index+offset]]=[next[index+offset],next[index]];setIds(next);setSaved(false);}
 async function save(){setBusy(true);setError('');try{await saveEventHighlights(ids);setSaved(true);}catch(err){setError(readableError(err));}finally{setBusy(false);}}
 return <details className="p-card highlights-editor"><summary aria-label="Cấu hình sự kiện nổi bật"><h2>Carousel sự kiện nổi bật</h2><span>{ids.length}/5 sự kiện</span></summary><p>Chọn tối đa 5 sự kiện công khai đã công bố. Thứ tự dưới đây là thứ tự trên trang chủ.</p>{error&&<Notice tone="error">{error}</Notice>}{saved&&<Notice tone="success">Đã lưu carousel sự kiện nổi bật.</Notice>}<fieldset disabled={busy}><ol>{ids.map((id,index)=><li key={id}><span><strong>{events.find(event=>event.id===id)?.title||'Sự kiện không còn công khai'}</strong></span><div><button type="button" aria-label={`Đưa sự kiện ${index+1} lên`} disabled={!index} onClick={()=>reorder(index,-1)}>↑</button><button type="button" aria-label={`Đưa sự kiện ${index+1} xuống`} disabled={index===ids.length-1} onClick={()=>reorder(index,1)}>↓</button><button type="button" aria-label={`Bỏ sự kiện ${index+1} khỏi carousel`} onClick={()=>{setIds(ids.filter(value=>value!==id));setSaved(false);}}>Bỏ chọn</button></div></li>)}</ol><div className="highlight-add"><label>Thêm sự kiện nổi bật<select value={choice} disabled={ids.length>=5} onChange={e=>setChoice(e.target.value)}><option value="">Chọn sự kiện</option>{available.map(event=><option key={event.id} value={event.id}>{event.title}</option>)}</select></label><button className="p-btn secondary" type="button" disabled={!choice||ids.length>=5} onClick={()=>{setIds([...ids,choice]);setChoice('');setSaved(false);}}>Thêm vào carousel</button></div><div className="form-actions"><button className="p-btn" type="button" onClick={()=>{void save();}}>{busy?'Đang lưu…':'Lưu carousel'}</button><span>{ids.length}/5 sự kiện</span></div></fieldset></details>;
}
