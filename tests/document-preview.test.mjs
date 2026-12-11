import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';

test('real supplied DOCX documents render original page geometry, fonts and tables',async()=>{
 const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://127.0.0.1:5187/'});
 for(const key of ['window','document','DOMParser','XMLSerializer','Node','Element','HTMLElement','SVGElement','Image','HTMLImageElement','HTMLTableElement'])Object.defineProperty(globalThis,key,{configurable:true,writable:true,value:dom.window[key]});
 const {renderAsync}=await import('docx-preview');
 try{
  for(const [name,title] of [['ke-hoach','KẾ HOẠCH'],['the-le','THỂ LỆ'],['quy-che','QUY CHẾ']]){
   const bytes=await readFile(new URL('../frontend/public/documents/'+name+'.docx',import.meta.url));
   const host=document.createElement('div');const shadow=host.attachShadow({mode:'open'});const body=document.createElement('div'),styles=document.createElement('div');shadow.append(styles,body);document.body.append(host);
   await renderAsync(bytes,body,styles,{className:'docx',inWrapper:true,ignoreWidth:false,ignoreHeight:false,ignoreFonts:false,breakPages:true,ignoreLastRenderedPageBreak:false,useBase64URL:true,renderAltChunks:false});
   assert.ok(body.textContent.includes(title),name+' contains the supplied title');
   const paper=body.querySelector('section.docx');assert.ok(paper,name+' renders a paper page');assert.ok(paper.style.width,name+' retains paper width');assert.ok(paper.style.paddingLeft,name+' retains page margins');
   assert.ok(styles.textContent.includes('Times New Roman'),name+' retains the original font');
   if(name!=='the-le')assert.ok(body.querySelector('table'),name+' retains native Word tables');
   assert.equal(body.querySelector('.p-table'),null,'website table styling is not applied to Word');
   assert.equal(document.querySelector('.docx'),null,'Word styles and markup stay in the isolated shadow tree');host.remove();
  }
 }finally{dom.window.close();}
});

test('multi-format preview handles PDF, images, Unicode text, unsupported files and download fallback',async()=>{
 const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://127.0.0.1:5187/'});
 for(const key of ['window','document','navigator','DOMParser','XMLSerializer','HTMLElement','HTMLAnchorElement','SVGElement','HTMLTableElement','Node','Element','MutationObserver'])Object.defineProperty(globalThis,key,{configurable:true,writable:true,value:dom.window[key]});
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;globalThis.ResizeObserver=undefined;
 const revoked=[];URL.createObjectURL=()=> 'blob:preview-test';URL.revokeObjectURL=value=>revoked.push(value);
 const originalFetch=globalThis.fetch;
 const server=await createServer({configFile:false,root:fileURLToPath(new URL('../frontend',import.meta.url)),cacheDir:fileURLToPath(new URL('../node_modules/.vite-preview-tests',import.meta.url)),optimizeDeps:{noDiscovery:true,include:[]},esbuild:{jsx:'automatic'},server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const {createElement}=await import('react');const {render,screen,cleanup,waitFor,fireEvent}=await import('@testing-library/react');
  const {DocumentPreview}=await server.ssrLoadModule('/src/components/DocumentPreview.tsx');
  const {previewKind,decodePreviewText}=await server.ssrLoadModule('/src/lib/document-preview.ts');
  for(const [file,kind] of [['FILE.DOCX','docx'],['paper.pdf?download=1','pdf'],['photo.jpeg','image'],['photo.webp','image'],['notes.txt','text'],['table.csv','text'],['notes.md','text'],['legacy.doc','unsupported'],['script.html','unsupported']])assert.equal(previewKind(file),kind);
  assert.equal(decodePreviewText(Uint8Array.from([255,254,65,0,66,0]).buffer),'AB');
  globalThis.fetch=async()=>new Response('%PDF-1.7\npreview fixture');render(createElement(DocumentPreview,{src:'/paper.pdf',fileName:'paper.pdf'}));
  await screen.findByTitle('paper.pdf');assert.equal(document.querySelector('iframe').getAttribute('src'),'blob:preview-test');cleanup();assert.ok(revoked.includes('blob:preview-test'));
  const docxBytes=await readFile(new URL('../frontend/public/documents/ke-hoach.docx',import.meta.url));globalThis.fetch=async()=>new Response(docxBytes);render(createElement(DocumentPreview,{src:'/ke-hoach.docx',fileName:'ke-hoach.docx'}));await screen.findByRole('button',{name:'Vừa chiều rộng'},{timeout:10000});const shadow=document.querySelector('.word-document-viewport>div').shadowRoot;assert.ok(shadow.querySelector('section.docx'));assert.ok(shadow.textContent.includes('KẾ HOẠCH'));fireEvent.click(screen.getByRole('button',{name:'Phóng to tài liệu'}));await waitFor(()=>assert.ok(screen.getByText('110%')));cleanup();
  globalThis.fetch=async()=>new Response('image fixture');render(createElement(DocumentPreview,{src:'/photo.png',fileName:'photo.png'}));await screen.findByAltText('photo.png');cleanup();
  globalThis.fetch=async()=>new Response('<script>bad()</script> Văn bản');render(createElement(DocumentPreview,{src:'/notes.txt',fileName:'notes.txt'}));await screen.findByText('<script>bad()</script> Văn bản');assert.equal(document.querySelector('script'),null);cleanup();
  render(createElement(DocumentPreview,{src:'/legacy.doc',fileName:'legacy.doc'}));assert.ok(screen.getByText(/Định dạng này chưa hỗ trợ/));assert.ok(screen.getByRole('link',{name:'Tải bản gốc'}));cleanup();
  globalThis.fetch=async()=>new Response('denied',{status:403});render(createElement(DocumentPreview,{src:'/denied.docx',fileName:'denied.docx'}));await screen.findByRole('alert');assert.ok(screen.getByRole('link',{name:'Tải bản gốc'}));cleanup();
 }finally{globalThis.fetch=originalFetch;await server.close();dom.window.close();}
});
