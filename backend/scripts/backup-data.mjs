// Read-only backup utility. Inert unless explicitly run with --backup.
// Never writes to frontend/public and never prints credentials or user records.
import { mkdir,writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
if(!process.argv.includes('--backup')) {
 console.log('Dry run: no network requests. --backup requires backend credentials and pg_dump; output goes to the local private .local-backups directory.');
} else {
 try {
  const {SVNCKH_DATABASE_URL:dbUrl,SVNCKH_SUPABASE_URL:api,SVNCKH_SERVICE_KEY:key}=process.env;
  if(!dbUrl||!api||!key)throw new Error('Missing backup configuration');
  const project=new URL(api);const db=new URL(dbUrl);const ref=project.hostname.split('.')[0];
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(api)||!['postgres:','postgresql:'].includes(db.protocol)||!(db.hostname===`db.${ref}.supabase.co`||(decodeURIComponent(db.username)===`postgres.${ref}`&&db.hostname.endsWith('.pooler.supabase.com'))))throw new Error('Backup database and Storage must be from the same Supabase project');
  const root=fileURLToPath(new URL('../../../.local-backups/',import.meta.url));
  await mkdir(root,{recursive:true});
  const target=path.join(root,'data-'+new Date().toISOString().replace(/[:.]/g,'-'));
  await mkdir(target); // Existing backup directories are never overwritten.
  const dump=path.join(target,'database.dump');
  await new Promise((resolve,reject)=>{
   const child=spawn('pg_dump',['--format=custom','--file',dump],{shell:false,windowsHide:true,env:{...process.env,PGDATABASE:dbUrl},stdio:'ignore'});
   child.on('error',()=>reject(new Error('pg_dump unavailable')));child.on('exit',code=>code===0?resolve():reject(new Error('pg_dump failed')));
  });
  const client=createClient(api,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const {data:buckets,error}=await client.storage.listBuckets();if(error)throw new Error('Cannot list Storage buckets');
  const manifest=[];
  for(const bucket of buckets) {
   const queue=[''];
   while(queue.length) {
    const prefix=queue.shift();
    for(let offset=0;;offset+=100) {
     const {data:items,error:listError}=await client.storage.from(bucket.id).list(prefix,{limit:100,offset,sortBy:{column:'name',order:'asc'}});
     if(listError)throw new Error('Cannot list Storage objects');
     for(const item of items) {
      if(!item.name||item.name==='.'||item.name==='..'||/[\\/:]/.test(item.name))throw new Error('Unexpected Storage path');
      const remote=prefix?`${prefix}/${item.name}`:item.name;
      if(!item.id){queue.push(remote);continue;}
      const destination=path.resolve(target,'storage',bucket.id,...remote.split('/'));
      if(!destination.startsWith(path.resolve(target,'storage')+path.sep))throw new Error('Unsafe backup path');
      const {data:file,error:downloadError}=await client.storage.from(bucket.id).download(remote);if(downloadError)throw new Error('Cannot download Storage object');
      const bytes=Buffer.from(await file.arrayBuffer());await mkdir(path.dirname(destination),{recursive:true});await writeFile(destination,bytes,{flag:'wx'});
      manifest.push({bucket:bucket.id,path:remote,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
     }
     if(items.length<100)break;
    }
   }
  }
  await writeFile(path.join(target,'complete.json'),JSON.stringify({project_ref:ref,completed_at:new Date().toISOString(),objects:manifest},null,2),{flag:'wx'});
  console.log(`Backup completed locally: ${target}. Verify restore in a separate project before deployment.`);
 } catch {console.error('Backup incomplete. No source data was changed. Check configuration, pg_dump access and disk space; partial backups have no complete.json marker.');process.exitCode=1;}
}
