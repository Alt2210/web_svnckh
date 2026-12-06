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
  const info=render(Info);assert.match(info,/19\/12\/2026/);assert.match(info,/10\/12\/2026/);assert.match(info,/#\/dien-dan\/2026\/ho-so/);
  const {default:Document}=await server.ssrLoadModule('/src/pages/DocumentPage.tsx');
  const rules=render(Document,{id:'the-le'});assert.match(rules,/THỂ LỆ/);assert.match(rules,/Điều 6/);assert.doesNotMatch(rules,/QUY CHẾ/);
  const regulation=render(Document,{id:'quy-che'});assert.match(regulation,/Điều 18/);
  const {default:Landing}=await server.ssrLoadModule('/src/pages/LandingPage.tsx');
  const landing=render(Landing);assert.match(landing,/Sự kiện/);assert.match(landing,/Xem Quy chế/);assert.match(landing,/Nộp hồ sơ Diễn đàn/);assert.doesNotMatch(landing,/Th\?nh vi\?n/);
 } finally {await server.close();}
});
