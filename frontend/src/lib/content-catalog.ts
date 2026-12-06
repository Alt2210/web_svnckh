import { FORUM_TITLE, FORUM_LOCATION, FORUM_START } from './forum';
import type { ContentFeed } from '../services/event-content.service';
import { legacyActivities } from './legacy-activities';

export interface CatalogItem {
  id: string; kind: 'news'|'event'; title: string; summary: string; category: string;
  date: string; href: string; pinned: boolean; featured: boolean;
  event?: ContentFeed['events'][number]; image?: string; articleId?: string;
}
export function contentCatalog(feed?: ContentFeed): CatalogItem[] {
  const items: CatalogItem[] = [
    ...(feed?.events||[]).map(event=>({id:`event:${event.id}`,kind:'event' as const,title:event.title,summary:event.description,category:event.category,date:event.starts_at,href:`#/hoat-dong/${event.id}`,pinned:event.status==='published'&&Boolean(event.is_pinned),featured:event.status==='published'&&Boolean(event.is_featured),event})),
    ...(feed?.news||[]).map(post=>({id:`news:${post.id}`,kind:'news' as const,title:post.title,summary:post.summary,category:post.category,date:post.published_at||post.created_at,href:`#/su-kien/tin/${post.id}`,pinned:false,featured:post.is_featured,image:post.cover_path})),
    ...(feed?.articles||[]).map(article=>({id:`article:${article.id}`,kind:'news' as const,title:article.title,summary:article.summary,category:'Tin tức',date:article.published_at||article.created_at,href:`#/tin-tuc/${article.slug||article.id}`,pinned:article.pinned,featured:false,articleId:article.id})),
    ...legacyActivities.map(item=>({id:`archive:${item.id}`,kind:'event' as const,title:item.title,summary:item.text,category:'Tư liệu hoạt động',date:'',href:`#/tin-tuc/${item.id}`,pinned:false,featured:false,image:`${import.meta.env.BASE_URL}${item.image}`})),
  ];
  // A documented programme stays discoverable before an admin publishes its event record.
  // This links to its existing information page and never creates a fake registration/database row.
  if(!items.some(item=>item.kind==='event'&&/diễn đàn.*(?:svnckh|sinh viên nghiên cứu khoa học).*2026/i.test(item.title)))items.push({id:'forum-info-2026',kind:'event',title:FORUM_TITLE,summary:`19/12/2026 tại ${FORUM_LOCATION}. Xem chương trình, thể lệ và hướng dẫn gửi hồ sơ.`,category:'Diễn đàn',date:FORUM_START,href:'#/su-kien/dien-dan-svnckh-2026',pinned:false,featured:false});
  return items;
}
export interface CatalogFilters {search:string;kind:string;category:string;from:string;to:string;sort:string}
export function filterCatalog(items:CatalogItem[],filters:CatalogFilters) {
  const search=filters.search.trim().toLocaleLowerCase('vi');
  const day=(date:string)=>date?new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(date)):'';
  return items.filter(item=>(filters.kind==='all'||item.kind===filters.kind)&&(filters.category==='all'||item.category===filters.category)&&(!search||`${item.title} ${item.summary} ${item.category}`.toLocaleLowerCase('vi').includes(search))&&(!filters.from||day(item.date)>=filters.from)&&(!filters.to||Boolean(item.date)&&day(item.date)<=filters.to))
    .sort((a,b)=>Number(b.pinned)-Number(a.pinned)||(filters.sort==='oldest'?1:-1)*((a.date?Date.parse(a.date):0)-(b.date?Date.parse(b.date):0))||a.title.localeCompare(b.title,'vi'));
}
