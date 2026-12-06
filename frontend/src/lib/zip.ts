export interface ZipEntry { name:string; data:Uint8Array }
const encoder=new TextEncoder();
const crcTable=(()=>{const table=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;table[n]=c>>>0}return table})();
function crc32(data:Uint8Array){let c=0xffffffff;for(const byte of data)c=crcTable[(c^byte)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function u16(view:DataView,offset:number,value:number){view.setUint16(offset,value,true)}function u32(view:DataView,offset:number,value:number){view.setUint32(offset,value,true)}
export function buildZip(entries:ZipEntry[]) {
  const local:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0;
  for(const entry of entries){const name=encoder.encode(entry.name),data=entry.data,crc=crc32(data);const header=new Uint8Array(30+name.length),view=new DataView(header.buffer);u32(view,0,0x04034b50);u16(view,4,20);u16(view,6,0x0800);u16(view,8,0);u16(view,10,0);u16(view,12,0x21);u32(view,14,crc);u32(view,18,data.length);u32(view,22,data.length);u16(view,26,name.length);u16(view,28,0);header.set(name,30);local.push(header,data);
    const c=new Uint8Array(46+name.length),cv=new DataView(c.buffer);u32(cv,0,0x02014b50);u16(cv,4,20);u16(cv,6,20);u16(cv,8,0x0800);u16(cv,10,0);u16(cv,12,0);u16(cv,14,0x21);u32(cv,16,crc);u32(cv,20,data.length);u32(cv,24,data.length);u16(cv,28,name.length);u16(cv,30,0);u16(cv,32,0);u16(cv,34,0);u16(cv,36,0);u32(cv,38,0);u32(cv,42,offset);c.set(name,46);central.push(c);offset+=header.length+data.length;
  }
  const centralSize=central.reduce((n,a)=>n+a.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);u32(ev,0,0x06054b50);u16(ev,4,0);u16(ev,6,0);u16(ev,8,entries.length);u16(ev,10,entries.length);u32(ev,12,centralSize);u32(ev,16,offset);u16(ev,20,0);
  const parts=[...local,...central,end],size=parts.reduce((total,part)=>total+part.byteLength,0),archive=new ArrayBuffer(size),bytes=new Uint8Array(archive);let position=0;for(const part of parts){bytes.set(part,position);position+=part.byteLength;}
  return new Blob([archive],{type:'application/zip'});
}
export function saveBlob(blob:Blob,fileName:string){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=fileName;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
