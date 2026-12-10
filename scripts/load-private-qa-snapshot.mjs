// Explicit opt-in LOCAL import. No environment credentials or network access.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const ident=s=>{if(!/^[a-z_][a-z0-9_]*$/i.test(s))throw Error('Invalid snapshot identifier');return '"'+s+'"';};
export async function loadPrivateQaSnapshot(qa,file){
 const full=await fs.realpath(path.resolve(file));
 const privateRoot=await fs.realpath(new URL('../../.local-backups',import.meta.url));
 if(!full.startsWith(privateRoot+path.sep))throw Error('QA snapshot must stay in the private .local-backups directory outside Git');
 const snapshot=JSON.parse(await fs.readFile(full,'utf8'));
 if(snapshot.format!=='svnckh-private-qa-v1')throw Error('Unsupported QA snapshot');
 const columns=(await qa.sql("select table_name,column_name,is_generated,udt_name from information_schema.columns where table_schema='public' order by ordinal_position")).rows;
 const primary=(await qa.sql("select c.relname as table_name,a.attname as column_name from pg_index i join pg_class c on c.oid=i.indrelid join pg_namespace n on n.oid=c.relnamespace join pg_attribute a on a.attrelid=c.oid and a.attnum=any(i.indkey) where i.indisprimary and n.nspname='public'")).rows;
 const dependencies=(await qa.sql("select a.relname as child,b.relname as parent from pg_constraint c join pg_class a on a.oid=c.conrelid join pg_class b on b.oid=c.confrelid where c.contype='f' and a.relnamespace='public'::regnamespace and b.relnamespace='public'::regnamespace")).rows;
 const pending=new Set(Object.keys(snapshot.tables)),ordered=[];
 for(const excluded of ['access_roles','audit_logs','forum_mail_jobs'])if(pending.has(excluded))throw Error('Snapshot includes excluded operational table');
 while(pending.size){const ready=[...pending].filter(t=>!dependencies.some(d=>d.child===t&&d.parent!==t&&pending.has(d.parent)));if(!ready.length)throw Error('Snapshot table dependency cycle');for(const t of ready){if(!columns.some(c=>c.table_name===t))throw Error('Local schema missing '+t);ordered.push(t);pending.delete(t);}}
 const files=[];
 for(const entry of snapshot.files){
  if(!/^file-\d+\.bin$/.test(entry.local))throw Error('Invalid local attachment path');
  const local=await fs.realpath(path.join(path.dirname(full),entry.local));if(!local.startsWith(privateRoot+path.sep))throw Error('Attachment escaped private directory');
  const bytes=await fs.readFile(local);
  if(bytes.length!==entry.size||createHash('sha256').update(bytes).digest('hex')!==entry.sha256)throw Error('QA attachment checksum mismatch');
  files.push([entry.bucket+'/'+entry.name,new Blob([bytes],{type:entry.type})]);
 }
 await qa.exec('begin');
 try{
  // Only minimal local identities: no production password hashes, tokens or sessions.
  for(const p of snapshot.tables.profiles||[])await qa.sql("insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,$2,now(),$3) on conflict(id) do nothing",[p.id,p.email,{full_name:p.full_name}]);
  for(const table of ordered){
   const allowed=columns.filter(c=>c.table_name===table&&c.is_generated==='NEVER').map(c=>c.column_name);
   const keys=primary.filter(p=>p.table_name===table).map(p=>p.column_name);
   for(const row of snapshot.tables[table]){
    if(Object.keys(row).some(k=>!allowed.includes(k)))throw Error('Snapshot columns differ from local schema for '+table);
    const names=Object.keys(row).filter(k=>allowed.includes(k));
    const update=names.filter(k=>!keys.includes(k));
    const conflict=keys.length?' on conflict ('+keys.map(ident).join(',')+') '+(update.length?'do update set '+update.map(k=>ident(k)+'=excluded.'+ident(k)).join(','):'do nothing'):'';
    await qa.sql('insert into public.'+ident(table)+' ('+names.map(ident).join(',')+') values('+names.map((_,i)=>'$'+(i+1)).join(',')+')'+conflict,names.map(k=>['json','jsonb'].includes(columns.find(c=>c.table_name===table&&c.column_name===k)?.udt_name)&&row[k]!==null?JSON.stringify(row[k]):row[k]));
   }
  }
  for(const b of snapshot.buckets)await qa.sql('insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values($1,$2,$3,$4,$5) on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types',[b.id,b.name,b.public,b.file_size_limit,b.allowed_mime_types]);
  for(const o of snapshot.objects)await qa.sql('insert into storage.objects(id,bucket_id,name,metadata) values($1,$2,$3,$4)',[o.id,o.bucket_id,o.name,o.metadata]);
  // Restoring history can queue simulated messages; do not carry operational jobs.
  await qa.sql('delete from public.forum_mail_jobs');
  if(snapshot.tables.forum_applications?.length)await qa.sql("select setval('public.forum_code_seq',greatest(coalesce(max(substring(code from '[0-9]+$')::bigint),1),1),true) from public.forum_applications");
  await qa.exec('commit');
 }catch(e){await qa.exec('rollback');throw e;}
 for(const [key,blob] of files)qa.files.set(key,blob);
 return {captured_at:snapshot.captured_at,files:files.length,counts:Object.fromEntries(Object.entries(snapshot.tables).map(([t,rows])=>[t,rows.length])),eventId:'8fb3dd9a-923e-4ec9-852e-a4255843614c'};
}
