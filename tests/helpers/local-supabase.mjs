// Test-only transport: real application services + SQL/RLS, synthetic Auth and in-memory file bytes.
// No listener, credentials, project connection or outgoing network request is used.
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
export const LOCAL_API='http://127.0.0.1:54329';
export const TEST_PASSWORD='Local-QA-123456';
const ident=value=>{if(!/^[a-z_][a-z0-9_]*$/i.test(value))throw new Error('Invalid test SQL identifier');return '"'+value+'"';};
const reply=(body,status=200,headers={})=>new Response(status===204?null:JSON.stringify(body),{status,headers:{'content-type':'application/json',...headers}});
export async function createLocalSupabase({apiOrigin=LOCAL_API}={}){
 const db=new PGlite();const users=new Map(),tokens=new Map(),files=new Map(),signed=new Map(),requests=[],authMail=[],faults=[];
 let queue=Promise.resolve();
 function serial(work){const next=queue.then(work);queue=next.catch(()=>{});return next;}
 await db.exec(`create role anon nologin;create role authenticated nologin;create role service_role nologin;
 create schema auth;create schema storage;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}');
 create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
 create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,metadata jsonb);
 alter table storage.objects enable row level security;
 grant usage on schema public,auth,storage to anon,authenticated;grant usage on schema public to service_role;
 grant select,insert on storage.objects to authenticated;`);
 for(const name of ['202611160001_initial.sql','202611160002_events.sql','202611160003_simple_applications.sql','202611160004_admin_password_only.sql','202612060005_forum_content.sql','202612060006_club_extensions.sql','202612060007_forum_mail_queue.sql','202612060008_event_forms_content.sql','202612060009_event_registration_promotion.sql','202612060010_event_highlights.sql','202612060011_unlimited_event_registration.sql','202612070012_vietnam_decision_dates.sql','202612110013_admin_intake_edits.sql'])await db.exec(await readFile(new URL('../../backend/supabase/migrations/'+name,import.meta.url),'utf8'));
 await db.exec("set timezone='UTC'");
 async function addUser(email,name,verified=true){const id=randomUUID();const u={id,email,password:TEST_PASSWORD,verified,name};users.set(email,u);await db.query('insert into auth.users values($1,$2,$3,$4)',[id,email,verified?new Date():null,{full_name:name}]);return u;}
 await addUser('owner@local.invalid','QA Owner');await addUser('other@local.invalid','QA Other');
 const admin=await addUser('admin@local.invalid','QA Admin');await db.query("insert into public.access_roles values($1,'admin')",[admin.id]);
 await db.exec("update public.forum_settings set opens_at=now()-interval '1 day',closes_at=now()+interval '1 day'");
 function authUser(u){return {id:u.id,email:u.email,email_confirmed_at:u.verified?'2026-01-01T00:00:00Z':null,confirmed_at:u.verified?'2026-01-01T00:00:00Z':null,created_at:'2026-01-01T00:00:00Z',aud:'authenticated',role:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{full_name:u.name},identities:[],factors:[]};}
 function session(u){const now=Math.floor(Date.now()/1000);const encoded=v=>Buffer.from(JSON.stringify(v)).toString('base64url');const token=encoded({alg:'HS256',typ:'JWT'})+'.'+encoded({sub:u.id,aud:'authenticated',role:'authenticated',aal:'aal1',amr:[{method:'password',timestamp:now}],iat:now,exp:now+3600})+'.local-test-signature';tokens.set(token,u);return {access_token:token,refresh_token:'local-refresh-'+u.id,token_type:'bearer',expires_in:3600,expires_at:now+3600,user:authUser(u)};}
 async function asUser(u,work){await db.exec('set role '+(u?'authenticated':'anon'));try{await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify(u?{sub:u.id,role:'authenticated',aal:'aal1'}:{role:'anon'})]);return await work();}finally{await db.exec('reset role');}}
 async function handle(input,options={}){
  const url=new URL(typeof input==='string'?input:input.url);if(url.origin!==apiOrigin)throw new Error('Blocked nonlocal request in QA: '+url.origin);
  const method=options.method||'GET';const headers=new Headers(options.headers);const token=(headers.get('authorization')||'').replace(/^Bearer /i,'');const user=tokens.get(token);
  const body=typeof options.body==='string'?JSON.parse(options.body):options.body;
  requests.push({path:url.pathname,method,user:user?.email||'anon'});
  const fault=faults.find(f=>url.pathname.startsWith(f.prefix)&&(!f.method||f.method===method));
  if(fault){if(fault.skip>0)fault.skip--;else{faults.splice(faults.indexOf(fault),1);return reply({message:'QA temporary upload failure',statusCode:'503',error:'Local QA fault'},503);}}
  try{
   if(url.pathname.startsWith('/auth/v1/')){
    const endpoint=url.pathname.slice('/auth/v1/'.length);
    if(endpoint==='token'){
     const u=url.searchParams.get('grant_type')==='refresh_token'?[...users.values()].find(u=>'local-refresh-'+u.id===body.refresh_token):users.get(body.email);
     if(!u||(body.password&&u.password!==body.password))return reply({code:'invalid_credentials',msg:'Invalid login credentials'},400);
     if(!u.verified)return reply({code:'email_not_confirmed',msg:'Email not confirmed'},400);
     return reply(session(u));
    }
    if(endpoint==='signup'){const u=await addUser(body.email,body.data?.full_name||'QA Signup',false);u.password=body.password;authMail.push({type:'signup',email:u.email});return reply(authUser(u));}
    if(['recover','resend'].includes(endpoint)){authMail.push({type:endpoint,email:body.email});return reply({});}
    if(endpoint==='logout')return reply(null,204);
    if(endpoint==='user'){if(!user)return reply({code:'bad_jwt',msg:'Invalid JWT'},401);if(method==='PUT'&&body.password)user.password=body.password;return reply(authUser(user));}
    if(endpoint==='factors'&&method==='GET')return reply({all:[],totp:[],phone:[]});
    throw new Error('Unsupported local Auth endpoint '+endpoint);
   }
   if(url.pathname.startsWith('/rest/v1/rpc/')){
    const fn=url.pathname.split('/').at(-1);const entries=Object.entries(body||{});const params=entries.map(([,v])=>v);
    const sql=`select ${fn==='event_attendees'?'* from ':''}public.${ident(fn)}(${entries.map(([key],i)=>`${ident(key)} => $${i+1}`).join(',')})${fn==='event_attendees'?'':' as value'}`;
    const r=await asUser(user,()=>db.query(sql,params));return reply(fn==='event_attendees'?r.rows:r.rows[0]?.value??null);
   }
   if(url.pathname.startsWith('/rest/v1/')){
    if(method!=='GET'&&method!=='HEAD')throw new Error('Direct test table writes are not supported');
    const table=url.pathname.split('/').at(-1),params=[],where=[],order=[];let columns=url.searchParams.get('select')||'*';
    const nested=columns.includes('clubs(name,university)');if(nested)columns=columns.replace(',clubs(name,university)','');
    const select=columns==='*'?'t.*':columns.split(',').map(c=>'t.'+ident(c)).join(',');
    for(const [field,value]of url.searchParams){if(['select','order','offset','limit'].includes(field))continue;const [op,...rest]=value.split('.');const val=rest.join('.');
     if(op==='in'){const list=val.slice(1,-1).split(',').filter(Boolean).map(v=>v.replace(/^"|"$/g,''));where.push(list.length?`t.${ident(field)} in (${list.map(v=>{params.push(v);return '$'+params.length;}).join(',')})`:'false');}
     else if(['eq','neq','gt','gte','lt','lte','ilike'].includes(op)){params.push(val);where.push(`t.${ident(field)} ${{eq:'=',neq:'<>',gt:'>',gte:'>=',lt:'<',lte:'<=',ilike:'ilike'}[op]} $${params.length}`);}
     else throw new Error('Unsupported local query '+op);
    }
    for(const term of (url.searchParams.get('order')||'').split(',').filter(Boolean)){const [field,direction='asc']=term.split('.');order.push('t.'+ident(field)+(direction==='desc'?' desc':' asc'));}
    const base=` from public.${ident(table)} t${where.length?' where '+where.join(' and '):''}`;
    const offset=Math.max(0,Number(url.searchParams.get('offset')||0)),limit=Math.min(1000,Number(url.searchParams.get('limit')||1000));
    const result=await asUser(user,async()=>{const count=(await db.query('select count(*)::int as n'+base,params)).rows[0].n;const rows=(await db.query('select '+select+(nested?`,(select jsonb_build_object('name',c.name,'university',c.university) from public.clubs c where c.id=t.club_id) as clubs`:'')+base+(order.length?' order by '+order.join(','):'')+` limit ${limit} offset ${offset}`,params)).rows;return {count,rows};});
    if(headers.get('accept')?.includes('vnd.pgrst.object+json')){if(result.rows.length!==1)return reply({code:'PGRST116',message:'Expected one row',details:`The result contains ${result.rows.length} rows`},406);return reply(result.rows[0],200,{'content-range':`${offset}-${offset}/${result.count}`});}
    return reply(result.rows,200,{'content-range':`${offset}-${offset+Math.max(0,result.rows.length-1)}/${result.count}`});
   }
   if(url.pathname.startsWith('/storage/v1/')){
    let route=decodeURIComponent(url.pathname.slice('/storage/v1/'.length));
    if(route.startsWith('object/sign/')&&method==='POST'){
     const key=route.slice('object/sign/'.length),[bucket,...parts]=key.split('/');const remote=parts.join('/');
     const available=await asUser(user,()=>db.query('select id from storage.objects where bucket_id=$1 and name=$2',[bucket,remote]));if(!available.rows.length)return reply({message:'Object not accessible',statusCode:'403',error:'Forbidden'},403);
     const signedToken=randomUUID();signed.set(signedToken,{key,expires:Date.now()+(body.expiresIn||60)*1000});return reply({signedURL:'/object/sign/'+key+'?token='+signedToken});
    }
    if(route.startsWith('object/')&&method==='POST'){
     const key=route.slice('object/'.length),[bucket,...parts]=key.split('/');const remote=parts.join('/');
     const file=body?.get?.('')||body;const size=file?.size??0;const type=file?.type||headers.get('content-type')||'application/octet-stream';
     const bucketRow=(await db.query('select * from storage.buckets where id=$1',[bucket])).rows[0];if(!bucketRow||size>Number(bucketRow.file_size_limit)||!bucketRow.allowed_mime_types.includes(type))return reply({message:'Invalid file type or size',statusCode:'400',error:'Invalid file'},400);
     const objectId=randomUUID();await asUser(user,()=>db.query('insert into storage.objects(id,bucket_id,name,metadata) values($1,$2,$3,$4)',[objectId,bucket,remote,{size,mimetype:type}]));files.set(key,file);return reply({Id:objectId,Key:key});
    }
    if(route.startsWith('object/')&&method==='GET'){
     const signing=route.startsWith('object/sign/');const isPublic=route.startsWith('object/public/');const key=route.replace(/^object\/(?:authenticated\/|sign\/|public\/)?/,'');const [bucket,...parts]=key.split('/');const remote=parts.join('/');
     const bucketPublic=isPublic&&Boolean((await db.query('select public from storage.buckets where id=$1',[bucket])).rows[0]?.public);
     const available=bucketPublic||signing?(bucketPublic||(signed.get(url.searchParams.get('token'))?.key===key&&signed.get(url.searchParams.get('token')).expires>Date.now())):Boolean((await asUser(user,()=>db.query('select id from storage.objects where bucket_id=$1 and name=$2',[bucket,remote]))).rows.length);
     if(!available||!files.has(key))return reply({message:'Object not accessible'},403);
     const file=files.get(key);const bytes=typeof file.arrayBuffer==='function'?await file.arrayBuffer():await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsArrayBuffer(file);});return new Response(bytes,{headers:{'content-type':file.type}});
    }
    throw new Error('Unsupported local Storage request '+route);
   }
   throw new Error('Unsupported local request '+url.pathname);
  }catch(e){return reply({code:e.code||'LOCAL_QA_ERROR',message:e.message,details:e.message},e.code==='42501'?403:400);}
 }
 return {fetch:(input,options)=>serial(()=>handle(input,options)),sql:(sql,args=[])=>serial(()=>db.query(sql,args)),exec:sql=>serial(()=>db.exec(sql)),users,requests,authMail,files,
  failNext(prefix,method='POST',skip=0){faults.push({prefix,method,skip});},
  async confirm(email){const u=users.get(email);u.verified=true;await serial(()=>db.query('update auth.users set email_confirmed_at=now() where id=$1',[u.id]));},
  async close(){await queue;await db.close();}};
}
