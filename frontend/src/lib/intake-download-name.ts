// ASCII colons are invalid in Windows filenames. Keep Vietnam time with safe separators.
export function intakeDownloadName(kind:'summary'|'full'|'review',at=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(at);
 const part=(type:Intl.DateTimeFormatPartTypes)=>parts.find(p=>p.type===type)!.value;
 const name={summary:'Bảng tổng hợp',full:'Hồ sơ đầy đủ',review:'Tài liệu gửi Hội đồng'}[kind];
 return `${name} ${part('day')}_${part('month')}_${part('year')} ${part('hour')}-${part('minute')}-${part('second')}.${kind==='summary'?'xlsx':'zip'}`;
}
