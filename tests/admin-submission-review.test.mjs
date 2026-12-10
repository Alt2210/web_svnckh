import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';

test('admin reads the submitted schema, nested files, complete spreadsheet sheets and a readable safe ZIP',async()=>{
 const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://127.0.0.1:5187/'});
 for(const key of ['window','document','navigator','HTMLElement','Node','Element','MutationObserver'])Object.defineProperty(globalThis,key,{configurable:true,writable:true,value:dom.window[key]});
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const originalFetch=globalThis.fetch;const revoked=[];URL.createObjectURL=()=> 'blob:qa-preview';URL.revokeObjectURL=url=>revoked.push(url);
 const server=await createServer({configFile:false,root:fileURLToPath(new URL('../frontend',import.meta.url)),cacheDir:fileURLToPath(new URL('../node_modules/.vite-admin-review-tests',import.meta.url)),optimizeDeps:{noDiscovery:true,include:[]},esbuild:{jsx:'automatic'},server:{middlewareMode:true,hmr:false},appType:'custom'});
 const {createElement}=await import('react');const {render,screen,waitFor,cleanup,fireEvent}=await import('@testing-library/react');
 try{
  const {fieldsFor}=await server.ssrLoadModule('/src/lib/submission-review.ts');
  const {administrativePackage}=await server.ssrLoadModule('/src/lib/submission-package.ts');
  const {buildZip}=await server.ssrLoadModule('/src/lib/zip.ts');
  const {SubmissionFormReview}=await server.ssrLoadModule('/src/components/SubmissionFormReview.tsx');
  const {DocumentPreview}=await server.ssrLoadModule('/src/components/DocumentPreview.tsx');
  const file={path:'owner/event/private-file',name:'../../nghiên-cứu #1.pdf'};
  const sub={id:'sub-1',anonymous_code:'QA-001',user_id:'owner',status:'submitted',submitted_at:'2026-12-10T10:00:00Z',form_snapshot:[{id:'project_title',label:'Tên đề tài gốc',type:'text',section:'Đề tài',required:true},{id:'team',label:'Nhóm sinh viên',type:'team_members',section:'Nhóm',required:true},{id:'files',label:'Tài liệu bổ sung',type:'file',section:'Tài liệu',required:false},{id:'pledge',label:'Cam kết tham dự',type:'consent',section:'Cam kết',required:true}],answers:{project_title:'=FORMULA <script>alert(1)</script>',team:[{name:'Nguyễn QA',student_id:'A001',presenter:true,portrait:{path:'owner/event/photo',name:'portrait.png'}}],files:[file,{path:'owner/event/second',name:'duplicate.pdf'},file],pledge:true,old_extra:'Thông tin cũ vẫn phải hiển thị'}};
  const before=JSON.stringify(sub);const definitions=fieldsFor(sub,[{id:'project_title',label:'Câu hỏi đã sửa sau khi nộp',type:'text'}]);
  assert.equal(definitions[0].label,'Tên đề tài gốc');assert.ok(definitions.some(f=>f.id==='old_extra'));
  const calls=[];globalThis.fetch=async()=>new Response(new Uint8Array([137,80,78,71]));
  render(createElement(SubmissionFormReview,{fields:definitions,answers:sub.answers,resolveUrl:async path=>{calls.push(path);return '/qa/'+path;},showFiles:false}));
  assert.ok(screen.getByText('Tên đề tài gốc'));assert.ok(screen.getByText('Nguyễn QA'));assert.ok(screen.getByText('A001'));assert.ok(screen.getByText('Thông tin cũ vẫn phải hiển thị'));assert.equal(document.querySelector('script'),null);assert.equal(document.querySelector('form'),null);assert.equal(calls.length,0);
  cleanup();
  render(createElement(SubmissionFormReview,{fields:definitions.slice(1,2),answers:sub.answers,resolveUrl:async path=>{calls.push(path);return '/qa/'+path;}}));
  await screen.findByRole('img',{name:'portrait.png'});assert.deepEqual(calls,['owner/event/photo']);cleanup();assert.ok(revoked.includes('blob:qa-preview'));
  const pack=administrativePackage([sub],[]);assert.equal(pack.files.length,4);assert.equal(new Set(pack.files.map(f=>f.name)).size,4);assert.ok(pack.files.every(f=>!f.name.includes('..')&&!f.name.includes('#')));
  for(const entry of pack.files)pack.entries.push({name:entry.name,data:new TextEncoder().encode('original-file-bytes')});
  const archive=await JSZip.loadAsync(await buildZip(pack.entries).arrayBuffer());assert.ok(archive.file('BAT-DAU.html'));assert.ok(archive.file('danh-sach-ho-so.csv'));
  const summaryName=Object.keys(archive.files).find(n=>n.endsWith('/01-ho-so.html'));
  const html=await archive.file(summaryName).async('string');assert.match(html,/Nguyễn QA/);assert.match(html,/A001/);assert.doesNotMatch(html,/<script>/);assert.match(html,/&lt;script&gt;/);
  const summaryDom=new JSDOM(html);for(const link of summaryDom.window.document.querySelectorAll('a')){const target=summaryName.slice(0,summaryName.lastIndexOf('/')+1)+link.getAttribute('href');assert.ok(archive.file(target),'each attachment link points to a real ZIP entry');}summaryDom.window.close();
  const json=JSON.parse(await archive.file(Object.keys(archive.files).find(n=>n.endsWith('/du-lieu-goc.json'))).async('string'));assert.deepEqual(json.answers,sub.answers);assert.match(await archive.file('danh-sach-ho-so.csv').async('string'),/"'=FORMULA/);assert.equal(JSON.stringify(sub),before,'review/export do not mutate saved submissions');
  const workbook=XLSX.utils.book_new();XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet(Array.from({length:205},(_,i)=>['Dòng '+(i+1),i===0?'<img src=x onerror=alert(1)>':i])),'Kết quả');XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet([['Nội dung sheet thứ hai']]),'Sheet riêng');
  for(const [format,name]of [['xlsx','sample.xlsx'],['biff8','sample.xls']]){
   const bytes=XLSX.write(workbook,{type:'array',bookType:format});globalThis.fetch=async()=>new Response(bytes);
   render(createElement(DocumentPreview,{src:'/qa/'+name,fileName:name}));await screen.findByText('Dòng 1');assert.equal(document.querySelector('img'),null);
   fireEvent.click(screen.getByRole('button',{name:'100 dòng tiếp'}));await screen.findByText('Dòng 101');fireEvent.click(screen.getByRole('button',{name:'100 dòng tiếp'}));await screen.findByText('Dòng 205');
   fireEvent.change(screen.getByLabelText('Sheet'),{target:{value:'1'}});await screen.findByText('Nội dung sheet thứ hai');cleanup();
  }
 }finally{cleanup();globalThis.fetch=originalFetch;await server.close();dom.window.close();}
});
