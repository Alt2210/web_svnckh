import {useEffect,useRef,useState} from 'react';
import {decodePreviewText,loadPreviewFile,previewKind} from '../lib/document-preview';

export function DocumentPreview({src,fileName,title=fileName}:{src:string;fileName:string;title?:string}){
 const kind=previewKind(fileName),host=useRef<HTMLDivElement>(null),viewport=useRef<HTMLDivElement>(null);
 const [loading,setLoading]=useState(kind!=='unsupported'),[error,setError]=useState(''),[objectUrl,setObjectUrl]=useState(''),[text,setText]=useState(''),[zoom,setZoom]=useState(1);
 const fitRef=useRef<()=>void>(()=>{});
 const [sheets,setSheets]=useState<{name:string;rows:string[][]}[]>([]),[sheetIndex,setSheetIndex]=useState(0),[page,setPage]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();let active=true,url='';let observer:ResizeObserver|undefined;
  setError('');setText('');setObjectUrl('');setSheets([]);setSheetIndex(0);setPage(0);setLoading(kind!=='unsupported');
  const element=host.current;
  const shadow=element?(element.shadowRoot||element.attachShadow({mode:'open'})):null;
  shadow?.replaceChildren();
  async function load(){
   if(kind==='unsupported')return;
   try{
    const bytes=await loadPreviewFile(src,controller.signal);if(!active)return;
    if(kind==='text'){setText(decodePreviewText(bytes));}
    else if(kind==='spreadsheet'){
     const XLSX=await import('xlsx');if(!active)return;
     const workbook=XLSX.read(bytes,{type:'array',cellHTML:false,cellFormula:false,bookVBA:false,cellStyles:false});
     const next=workbook.SheetNames.map(name=>{const sheet=workbook.Sheets[name];const range=XLSX.utils.decode_range(sheet['!ref']||'A1');if((range.e.r-range.s.r+1)*(range.e.c-range.s.c+1)>1_000_000)throw new Error('Bảng tính quá lớn để xem trên trình duyệt. Hãy mở bản gốc bằng Excel.');return {name,rows:XLSX.utils.sheet_to_json<string[]>(sheet,{header:1,raw:false,defval:'',blankrows:true})};});
     if(!next.length)throw new Error('Bảng tính không có sheet để xem.');if(active)setSheets(next);
    }
    else if(kind==='docx'&&shadow){
     const {renderAsync}=await import('docx-preview');if(!active)return;
     const body=document.createElement('div'),styles=document.createElement('div');body.className='word-document-body';
     await renderAsync(bytes,body,styles,{className:'docx',inWrapper:true,ignoreWidth:false,ignoreHeight:false,ignoreFonts:false,breakPages:true,ignoreLastRenderedPageBreak:false,renderHeaders:true,renderFooters:true,renderFootnotes:true,renderEndnotes:true,renderComments:false,renderAltChunks:false,useBase64URL:true,hideWrapperOnPrint:true});
     if(!active)return;
     body.querySelectorAll('script,iframe,object,embed').forEach(node=>node.remove());
     body.querySelectorAll('*').forEach(node=>{for(const attr of Array.from(node.attributes)){if(/^on/i.test(attr.name))node.removeAttribute(attr.name);}});
     body.querySelectorAll('a[href]').forEach(node=>{const href=node.getAttribute('href')||'';if(!/^(https?:|mailto:|#)/i.test(href))node.removeAttribute('href');node.setAttribute('rel','noopener noreferrer');node.setAttribute('target','_blank');});
     body.querySelectorAll('img[src]').forEach(node=>{if(!/^(data:|blob:)/i.test(node.getAttribute('src')||''))node.removeAttribute('src');});
     const base=document.createElement('style');base.textContent=':host{display:block;color:#000;font-family:"Times New Roman",serif} .docx-wrapper{padding:16px!important;background:#e9edf3!important} .docx-wrapper>section.docx{box-shadow:0 1px 5px #14243e20!important;margin-bottom:16px!important} @media print{.word-document-body{zoom:1!important}.docx-wrapper{padding:0!important;background:white!important}.docx-wrapper>section.docx{box-shadow:none!important;margin:0!important}}';
     shadow.replaceChildren(base,styles,body);
     const fit=()=>{if(!active)return;body.style.zoom='1';const paper=body.querySelector('section.docx') as HTMLElement|null;const width=(paper?.offsetWidth||794)+32;const available=viewport.current?.clientWidth||width;const next=Math.min(1,Math.max(.25,(available-2)/width));body.style.zoom=String(next);setZoom(next);};
     fitRef.current=fit;fit();if(typeof ResizeObserver!=='undefined'&&viewport.current){let lastWidth=viewport.current.clientWidth;observer=new ResizeObserver(entries=>{const width=entries[0]?.contentRect.width;if(width&&Math.abs(width-lastWidth)>.5){lastWidth=width;fit();}});observer.observe(viewport.current);}
    }else{
     if(kind==='pdf'&&new TextDecoder().decode(bytes.slice(0,1024)).indexOf('%PDF-')<0)throw new Error('Tệp không có định dạng PDF hợp lệ.');
     url=URL.createObjectURL(new Blob([bytes],{type:kind==='pdf'?'application/pdf':`image/${/jpe?g$/i.test(fileName)?'jpeg':fileName.split('.').pop()?.toLowerCase()||'png'}`}));setObjectUrl(url);
    }
   }catch(err){if(active&&!controller.signal.aborted){const message=err instanceof Error?err.message:'';setError(kind==='docx'&&!/^(Không|Tệp|Đường)/.test(message)?'Không mở được Word DOCX. Tệp có thể bị lỗi hoặc có mật khẩu; hãy tải bản gốc để mở bằng Word.':message||'Không xem được tài liệu. Hãy tải bản gốc để mở.');}}
   finally{if(active)setLoading(false);}
  }
  void load();
  return()=>{active=false;controller.abort();observer?.disconnect();if(url)URL.revokeObjectURL(url);shadow?.replaceChildren();};
 },[src,fileName,kind]);
 function changeZoom(step:number){const next=Math.max(.25,Math.min(2,zoom+step));setZoom(next);const body=host.current?.shadowRoot?.lastElementChild as HTMLElement|null;if(body)body.style.zoom=String(next);}
 return <section className="document-preview" aria-label={`Xem trước ${title}`}>
  <div className="document-preview-toolbar no-print"><span>{kind==='docx'?'Word DOCX':kind==='pdf'?'PDF':kind==='image'?'Ảnh':kind==='spreadsheet'?'Bảng tính':kind==='text'?'Văn bản':'Tệp đính kèm'}</span>{kind==='docx'&&!loading&&!error&&<div><button type="button" className="text-button" aria-label="Thu nhỏ tài liệu" onClick={()=>changeZoom(-.1)}>−</button><span>{Math.round(zoom*100)}%</span><button type="button" className="text-button" aria-label="Phóng to tài liệu" onClick={()=>changeZoom(.1)}>+</button><button type="button" className="text-button" onClick={()=>fitRef.current()}>Vừa chiều rộng</button></div>}<a className="text-button" href={src} download={fileName} target="_blank" rel="noopener noreferrer">Tải bản gốc</a></div>
  {loading&&<p role="status" className="document-preview-message">Đang mở tài liệu…</p>}
  {error&&<p role="alert" className="document-preview-message">{error}</p>}
  {kind==='unsupported'&&<p className="document-preview-message">Định dạng này chưa hỗ trợ xem trực tiếp. Bạn có thể tải bản gốc; với Word .doc cũ, hãy mở bằng Word hoặc chuyển sang .docx/PDF.</p>}
  {kind==='docx'&&<div className="word-document-viewport" ref={viewport} tabIndex={0} role="region" aria-label={`Trang Word ${title}`}><div ref={host}/></div>}
  {objectUrl&&kind==='pdf'&&<iframe className="pdf-document-preview" src={objectUrl} title={title}/>}
  {objectUrl&&kind==='image'&&!error&&<img className="image-document-preview" src={objectUrl} alt={title} onError={()=>setError('Không xem được ảnh. Hãy tải bản gốc để mở.')}/>}
  {kind==='text'&&!loading&&!error&&<pre className="text-document-preview" tabIndex={0}>{text}</pre>}
  {kind==='spreadsheet'&&!loading&&!error&&sheets.length>0&&<div className="spreadsheet-preview"><div className="spreadsheet-controls"><label>Sheet<select value={sheetIndex} onChange={e=>{setSheetIndex(Number(e.target.value));setPage(0);}}>{sheets.map((sheet,i)=><option key={i} value={i}>{sheet.name}</option>)}</select></label><span>{sheets[sheetIndex].rows.length} dòng · Giá trị đã lưu trong tệp; không chạy macro hay tính lại công thức.</span></div><div className="spreadsheet-scroll" tabIndex={0} role="region" aria-label={`Nội dung sheet ${sheets[sheetIndex].name}`}><table><tbody>{sheets[sheetIndex].rows.slice(page*100,(page+1)*100).map((row,i)=><tr key={page*100+i}><th scope="row">{page*100+i+1}</th>{row.map((cell,c)=><td key={c}>{String(cell)}</td>)}</tr>)}</tbody></table></div><div className="spreadsheet-controls"><button type="button" className="text-button" disabled={!page} onClick={()=>setPage(p=>p-1)}>100 dòng trước</button><span>Trang {page+1} / {Math.max(1,Math.ceil(sheets[sheetIndex].rows.length/100))}</span><button type="button" className="text-button" disabled={(page+1)*100>=sheets[sheetIndex].rows.length} onClick={()=>setPage(p=>p+1)}>100 dòng tiếp</button></div></div>}
 </section>;
}

export function DocumentAttachment({src,fileName}:{src:string;fileName:string}){
 const [open,setOpen]=useState(false);
 return <div className="document-attachment"><div><a href={src} download={fileName}>{fileName}</a><button type="button" className="text-button" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'Đóng xem trước':'Xem trước'}</button></div>{open&&<DocumentPreview src={src} fileName={fileName}/>}</div>;
}
