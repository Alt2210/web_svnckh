import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';

test('home banner follows public pins, ignores ended events and expires without reloading',async()=>{
 const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://127.0.0.1:5187/'});
 for(const key of ['window','document','navigator','HTMLElement','Node','Element','MutationObserver'])Object.defineProperty(globalThis,key,{configurable:true,writable:true,value:dom.window[key]});
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const server=await createServer({configFile:false,root:fileURLToPath(new URL('../frontend',import.meta.url)),cacheDir:fileURLToPath(new URL('../node_modules/.vite-banner-tests',import.meta.url)),optimizeDeps:{noDiscovery:true,include:[]},esbuild:{jsx:'automatic'},server:{middlewareMode:true,hmr:false},appType:'custom'});
 const {createElement}=await import('react');const {render,screen,cleanup,waitFor}=await import('@testing-library/react');
 try{
  const {bannerEvent}=await server.ssrLoadModule('/src/lib/event-banner.ts');
  const {EventAnnouncement}=await server.ssrLoadModule('/src/components/EventAnnouncement.tsx');
  const now=Date.parse('2026-12-19T18:44:59+07:00');
  const event={id:'a',title:'Sự kiện được quản trị',is_pinned:true,status:'published',visibility:'public',starts_at:'2026-12-19T08:30:00+07:00',ends_at:'2026-12-19T18:45:00+07:00',location:'VinUni',form_enabled:true,form_closes_at:'2026-12-11T00:00:00+07:00'};
  assert.equal(bannerEvent([event],now)?.id,'a');
  assert.equal(bannerEvent([event],now+1000),undefined,'hidden at the exact end, even while still published');
  for(const changed of [{is_pinned:false},{status:'draft'},{status:'completed'},{status:'cancelled'},{visibility:'authenticated'},{ends_at:'invalid'},{starts_at:'invalid'}])assert.equal(bannerEvent([{...event,...changed}],now),undefined);
  const later={...event,id:'b',starts_at:'2026-12-20T08:30:00+07:00',ends_at:'2026-12-20T18:45:00+07:00'};
  assert.equal(bannerEvent([later,event],now)?.id,'a','earliest start wins regardless of feed order');
  assert.equal(bannerEvent([event,later],now+1000)?.id,'b','next active pin replaces an expired one');
  assert.equal(bannerEvent([{...event,id:'b'},event],now)?.id,'a','ties are deterministic');
  assert.equal(bannerEvent([],now),undefined);
  const props={events:[{...event,ends_at:new Date(Date.now()+300).toISOString()}]};
  const view=render(createElement(EventAnnouncement,props));
  assert.ok(screen.getByText(event.title));assert.equal(screen.getByRole('link',{name:/Thông tin/}).getAttribute('href'),'#/hoat-dong/a');
  await waitFor(()=>assert.ok(!screen.queryByRole('complementary')),{timeout:3000});
  view.rerender(createElement(EventAnnouncement,{events:[{...event,title:'Nội dung đã chỉnh',is_pinned:false,ends_at:new Date(Date.now()+10000).toISOString()}]}));
  assert.ok(!screen.queryByText('Nội dung đã chỉnh'));
  view.rerender(createElement(EventAnnouncement,{events:[{...event,title:'Nội dung đã chỉnh',ends_at:new Date(Date.now()+10000).toISOString()}]}));
  assert.ok(screen.getByText('Nội dung đã chỉnh'));
  view.rerender(createElement(EventAnnouncement,{events:[{...event,status:'cancelled'}]}));assert.ok(!screen.queryByRole('complementary'));
 }finally{cleanup();await server.close();dom.window.close();}
});
