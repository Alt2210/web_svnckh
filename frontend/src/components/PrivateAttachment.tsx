import {useState} from 'react';
import {DocumentPreview} from './DocumentPreview';
import {useAsyncData} from '../hooks/useAsyncData';

export function PrivateAttachment({path,fileName,resolveUrl,initialOpen=false}:{path:string;fileName:string;resolveUrl:(path:string)=>Promise<string>;initialOpen?:boolean}){
 const [open,setOpen]=useState(initialOpen);
 const [revision,setRevision]=useState(0);
 const query=useAsyncData(()=>open?resolveUrl(path):Promise.resolve(''),`${path}:${open}:${revision}`);
 return <div className="private-attachment"><div className="private-attachment-heading"><strong>{fileName}</strong><button type="button" className="text-button" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'Ẩn tệp':'Xem tệp'}</button>{open&&<button type="button" className="text-button" onClick={()=>setRevision(n=>n+1)}>Tải lại liên kết</button>}</div>{open&&query.loading&&<p role="status">Đang lấy quyền xem tệp…</p>}{open&&query.error&&<p role="alert">Không mở được tệp: {query.error}</p>}{open&&query.data&&!query.loading&&<DocumentPreview key={revision} src={query.data} fileName={fileName}/>}</div>;
}
