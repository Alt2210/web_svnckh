import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createElement} from 'react';
import {renderToString} from 'react-dom/server';
import {fileURLToPath} from 'node:url';
test('public pages render forum links and supplied documents without using live data',async()=>{
 // No real Supabase URL/key is passed into these server-side rendering checks.
 const server=await createServer({configFile:false,root:fileURLToPath(new URL('../frontend',import.meta.url)),cacheDir:fileURLToPath(new URL('../node_modules/.vite-render-tests',import.meta.url)),optimizeDeps:{noDiscovery:true,include:[]},esbuild:{jsx:'automatic'},server:{middlewareMode:true,hmr:false},appType:'custom',define:{'import.meta.env.VITE_SUPABASE_URL':'""','import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':'""','import.meta.env.VITE_SUPABASE_ANON_KEY':'""','import.meta.env.BASE_URL':'"/"'}});
 try {
  const {AuthProvider}=await server.ssrLoadModule('/src/contexts/AuthContext.tsx');
  const render=(Component,props={})=>renderToString(createElement(AuthProvider,null,createElement(Component,props)));
  const {default:Info}=await server.ssrLoadModule('/src/pages/ForumInfoPage.tsx');
  const {FORUM_TITLE,FORUM_DESCRIPTION,FORUM_DAYTIME_END}=await server.ssrLoadModule('/src/lib/forum.ts');assert.equal(FORUM_TITLE,'Diễn đàn “Sinh viên nghiên cứu khoa học” năm 2026');assert.match(FORUM_DESCRIPTION,/tối đa 20 nhóm/);assert.match(FORUM_DESCRIPTION,/chưa có giờ kết thúc cụ thể/);assert.equal(FORUM_DAYTIME_END,'2026-12-19T18:45:00+07:00');
  const info=render(Info);assert.match(info,/Sinh viên nghiên cứu khoa học/);assert.match(info,/19\/12\/2026/);assert.match(info,/10\/12\/2026/);assert.match(info,/#\/dien-dan\/2026\/ho-so/);
  const {default:Document}=await server.ssrLoadModule('/src/pages/DocumentPage.tsx');
  const rules=render(Document,{id:'the-le'});assert.match(rules,/Thể lệ tham dự/);assert.match(rules,/documents\/the-le.pdf/);assert.match(rules.replace(/<!--.*?-->/g,''),/Tải bản PDF/);assert.doesNotMatch(rules,/QUY CHẾ/);
  const regulation=render(Document,{id:'quy-che'});assert.match(regulation,/Điều 18/);
  const {default:Landing}=await server.ssrLoadModule('/src/pages/LandingPage.tsx');
  const landing=render(Landing);assert.match(landing,/Sự kiện/);assert.match(landing,/Xem Quy chế/);assert.match(landing,/href="#\/tin-tuc">Tin tức/);assert.match(landing,/href="#\/su-kien">Sự kiện/);assert.match(landing,/landing-forum-banner/);assert.ok(landing.indexOf('landing-forum-banner')<landing.indexOf('hero-track'));assert.match(landing,/Xem trước Quy chế/);const {DocumentText}=await server.ssrLoadModule('/src/components/DocumentContent.tsx');assert.match(render(DocumentText,{id:'quy-che'}),/Điều 18/);assert.match(landing,/documents\/quy-che.docx/);assert.doesNotMatch(landing,/Th\?nh vi\?n/);
  const {NewsEventsPage}=await server.ssrLoadModule('/src/pages/ContentPages.tsx');
  const listing=render(NewsEventsPage);assert.match(listing,/content-browser/);assert.match(listing,/Khoảng thời gian/);assert.match(listing,/Áp dụng/);assert.doesNotMatch(listing,/events-hero-orbit/);
  const {filterCatalog,contentCatalog}=await server.ssrLoadModule('/src/lib/content-catalog.ts');
  const {destinationFor}=await server.ssrLoadModule('/src/lib/auth-destination.ts');
  const uuid='12345678-1234-1234-1234-123456789abc';
  assert.equal(destinationFor('event:'+uuid),'/hoat-dong/'+uuid);assert.equal(destinationFor('event-form:'+uuid),'/su-kien/dang-ky/'+uuid);assert.equal(destinationFor('event:https://example.com'),null);
  const base={kind:'news',title:'A research update',summary:'',category:'Research',href:'#',featured:false,pinned:false};
  const items=[{...base,id:'pinned',date:'2026-12-01T00:00:00Z',pinned:true},{...base,id:'newer',date:'2026-12-07T00:00:00Z'},{...base,id:'vn-day-six',kind:'event',date:'2026-12-05T18:00:00Z'}];
  const filters={search:'',kind:'all',category:'all',from:'',to:'',sort:'newest'};
  assert.deepEqual(filterCatalog(items,filters).map(x=>x.id),['pinned','newer','vn-day-six']);
  assert.deepEqual(filterCatalog(items,{...filters,from:'2026-12-06',to:'2026-12-06'}).map(x=>x.id),['vn-day-six']);
  assert.deepEqual(filterCatalog(items,{...filters,kind:'news',sort:'oldest'}).map(x=>x.id),['pinned','newer']);
  assert.equal(filterCatalog(items,{...filters,search:'no match'}).length,0);
  const catalog=contentCatalog({events:[{id:'forum',title:'Diễn đàn SVNCKH 2026',status:'published',category:'Diễn đàn',description:'',starts_at:'2026-12-19T01:30:00Z'}],news:[],articles:[],schemaPending:false});
  assert.equal(catalog.filter(item=>/diễn đàn/i.test(item.title)).length,1);
  const newsOnly=contentCatalog({events:[],news:[{id:'announcement',title:'Diễn đàn SVNCKH 2026',category:'Thông báo',summary:'',published_at:'2026-12-06T00:00:00Z',created_at:'2026-12-06T00:00:00Z'}],articles:[],schemaPending:false});
  assert.ok(newsOnly.some(item=>item.id==='forum-info-2026'&&item.kind==='event'),'a news announcement must not hide the forum event');
  const {forumRegistrationTemplate,appendMissingFields}=await server.ssrLoadModule('/src/lib/event-form-templates.ts');
  for(const id of ['project_title','research_field','council_questions','team_members','extended_abstract','advisor_confirmation','participation_pledge'])assert.ok(forumRegistrationTemplate.some(field=>field.id===id&&field.required));
  assert.equal(forumRegistrationTemplate.find(field=>field.id==='extended_abstract').anonymous,true);
  const existing=[{id:'project_title',label:'Tên đề tài đã chỉnh',type:'text',required:false},{id:'custom',label:'Câu hỏi riêng đã tạo',type:'textarea',required:true}];
  const expanded=appendMissingFields(existing,forumRegistrationTemplate);
  assert.deepEqual(expanded.slice(0,2),existing);assert.equal(expanded.filter(field=>field.id==='project_title').length,1);
  assert.deepEqual(appendMissingFields(expanded,forumRegistrationTemplate),expanded,'applying the template twice must not duplicate or change fields');
  const {highlightedEvents}=await server.ssrLoadModule('/src/lib/event-highlights.ts');
  const events=Array.from({length:6},(_,i)=>({id:'event-'+i,title:'Event '+i,category:'Workshop',status:'published',visibility:'public',starts_at:'2026-12-19T01:30:00Z',description:'QA event',location:'QA Room'}));
  const feed={events,news:[],articles:[],schemaPending:false,highlights:events.map((e,i)=>({event_id:e.id,position:6-i}))};
  assert.deepEqual(highlightedEvents(feed).map(e=>e.id),['event-5','event-4','event-3','event-2','event-1']);
  const {FeaturedEventsCarousel}=await server.ssrLoadModule('/src/components/FeaturedEventsCarousel.tsx');
  const carousel=render(FeaturedEventsCarousel,{events});assert.match(carousel,/aria-roledescription="carousel"/);assert.match(carousel,/Xem sự kiện nổi bật 5:/);assert.doesNotMatch(carousel,/Xem sự kiện nổi bật 6:/);
  const classified=contentCatalog({events:[],news:[],articles:[{id:'old-post',kind:'event',title:'An existing written post',summary:'',created_at:'2026-12-06T00:00:00Z'}],schemaPending:false});assert.equal(classified.find(item=>item.id==='article:old-post').kind,'news');
  const newsListing=render(NewsEventsPage,{kind:'news'});assert.match(newsListing,/>Tin tức<\/h1>/);assert.doesNotMatch(newsListing,/Loại nội dung/);

 } finally {await server.close();}
});
