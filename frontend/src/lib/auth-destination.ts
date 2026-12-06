import { FORUM_FORM } from './forum.ts';
let transientNext:string|null=null;
export function destinationFor(next: string | null) {
 if(next==='forum')return FORUM_FORM;
 if(next==='clb')return '/clb';
 const event=next?.match(/^(event|event-form):([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i);
 return event?(event[1].toLowerCase()==='event-form'?'/su-kien/dang-ky/':'/hoat-dong/')+event[2]:null;
}
export function rememberDestination(next: string | null) {
 if(!destinationFor(next))return;
 transientNext=next;
 try{sessionStorage.setItem('svnckh:return-to',next!);}catch{/* Navigation still works when browser storage is unavailable. */}
}
export function rememberedDestination() {
 let next=transientNext;
 try{next=sessionStorage.getItem('svnckh:return-to')||next;}catch{/* Use only the allowlisted in-memory destination. */}
 return destinationFor(next)?next:null;
}
export function clearDestination() {
 transientNext=null;
 try{sessionStorage.removeItem('svnckh:return-to');}catch{/* Storage may be disabled. */}
}
