import {useState} from 'react';
import {EventCover} from './EventCover';
import {dateLabel,type NetworkEvent} from '../types/domain';
export function FeaturedEventsCarousel({events}:{events:NetworkEvent[]}){
 const [index,setIndex]=useState(0),items=events.slice(0,5),active=Math.min(index,Math.max(0,items.length-1));
 if(!items.length)return null;
 const event=items[active];
 function move(step:number){setIndex((active+step+items.length)%items.length);}
 return <section className="featured-events" aria-label="Sự kiện nổi bật" aria-roledescription="carousel" tabIndex={0} onKeyDown={e=>{if(e.target!==e.currentTarget)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}}}>
  <div className="featured-events-heading"><h2>Sự kiện nổi bật</h2><a href="#/su-kien">Tất cả sự kiện →</a></div>
  <div className="featured-event-slide" role="group" aria-roledescription="slide" aria-label={`${active+1} / ${items.length}`}><a href={`#/hoat-dong/${event.id}`} aria-label={event.title}><EventCover event={event}/></a><div className="featured-event-copy" aria-live="polite"><span>{event.category}</span><h3><a href={`#/hoat-dong/${event.id}`}>{event.title}</a></h3><p className="featured-event-date">{dateLabel(event.starts_at)} · {event.location}</p><p className="featured-event-description">{event.description}</p><a href={`#/hoat-dong/${event.id}`}>Thông tin &amp; đăng ký →</a></div></div>
  {items.length>1&&<div className="featured-event-controls"><button type="button" aria-label="Sự kiện nổi bật trước" onClick={()=>move(-1)}>←</button><div>{items.map((item,i)=><button type="button" key={item.id} aria-label={`Xem sự kiện nổi bật ${i+1}: ${item.title}`} aria-pressed={i===active} onClick={()=>setIndex(i)}>{i+1}</button>)}</div><button type="button" aria-label="Sự kiện nổi bật tiếp theo" onClick={()=>move(1)}>→</button></div>}
 </section>;
}
