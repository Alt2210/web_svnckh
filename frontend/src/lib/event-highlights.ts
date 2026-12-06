import type {ContentFeed} from '../services/event-content.service';
export function highlightedEvents(feed?:ContentFeed|null){
 if(!feed)return [];
 const ids=feed.highlights?[...feed.highlights].sort((a,b)=>a.position-b.position).map(row=>row.event_id):feed.events.filter(event=>event.is_featured).map(event=>event.id);
 return [...new Set(ids)].map(id=>feed.events.find(event=>event.id===id)).filter(event=>event?.status==='published'&&event.visibility==='public').slice(0,5) as ContentFeed['events'];
}
