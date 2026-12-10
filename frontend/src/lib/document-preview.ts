export type PreviewKind='docx'|'pdf'|'image'|'text'|'spreadsheet'|'unsupported';
export function previewKind(name:string):PreviewKind {
 const ext=name.split(/[?#]/)[0].split('.').pop()?.toLowerCase();
 if(ext==='docx')return 'docx';
 if(ext==='pdf')return 'pdf';
 if(['xlsx','xls','xlsm','xlsb','ods'].includes(ext||''))return 'spreadsheet';
 if(['jpg','jpeg','png','webp','gif','bmp'].includes(ext||''))return 'image';
 if(['txt','md','csv','log','json','xml','yaml','yml'].includes(ext||''))return 'text';
 return 'unsupported';
}
export function decodePreviewText(bytes:ArrayBuffer):string{
 const signature=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));
 const encoding=signature[0]===0xff&&signature[1]===0xfe?'utf-16le':signature[0]===0xfe&&signature[1]===0xff?'utf-16be':'utf-8';
 return new TextDecoder(encoding).decode(bytes);
}
export async function loadPreviewFile(src:string,signal:AbortSignal):Promise<ArrayBuffer>{
 const url=new URL(src,window.location.href);
 if(!['https:','http:','blob:'].includes(url.protocol))throw new Error('Đường dẫn tài liệu không hợp lệ.');
 const response=await fetch(url.href,{signal});
 if(!response.ok)throw new Error('Không tải được tài liệu để xem trước. Bạn vẫn có thể tải bản gốc.');
 const max=25*1024*1024;
 if(Number(response.headers.get('content-length'))>max)throw new Error('Tệp trên 25 MB; hãy tải bản gốc để mở.');
 const bytes=await response.arrayBuffer();
 if(!bytes.byteLength||bytes.byteLength>max)throw new Error('Tệp trống hoặc quá lớn để xem trực tiếp.');
 return bytes;
}
