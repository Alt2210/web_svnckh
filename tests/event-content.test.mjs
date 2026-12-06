import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
import {createLocalSupabase,LOCAL_API,TEST_PASSWORD} from './helpers/local-supabase.mjs';
import {readFile} from 'node:fs/promises';

test('unlimited registration promotes the queue, exceeds capacity and preserves permissions and existing records',async()=>{
 const qa=await createLocalSupabase();
 const client=()=>createClient(LOCAL_API,'local-public-test-key',{global:{fetch:qa.fetch},auth:{persistSession:false,autoRefreshToken:false}});
 const admin=client(),owner=client(),other=client(),guest=client();
 const rpc=async(c,name,args)=>{const result=await c.rpc(name,args);assert.ifError(result.error);return result.data;};
 try{
  for(const [c,email] of [[admin,'admin'],[owner,'owner'],[other,'other']])assert.ifError((await c.auth.signInWithPassword({email:email+'@local.invalid',password:TEST_PASSWORD})).error);
  const payload={title:'Unlimited registration local test',category:'Workshop',description:'Verify unlimited seats without bypassing permissions or registration deadlines.',location:'QA Room',mode:'onsite',visibility:'public',capacity:1,starts_at:new Date(Date.now()+86400000).toISOString(),ends_at:new Date(Date.now()+90000000).toISOString(),registration_opens_at:new Date(Date.now()-3600000).toISOString(),registration_closes_at:new Date(Date.now()+72000000).toISOString()};
  const id=await rpc(admin,'save_event',{p_id:null,p_payload:payload});
  assert.equal((await qa.sql('select is_unlimited from events where id=$1',[id])).rows[0].is_unlimited,false);
  await rpc(admin,'set_event_status',{p_event:id,p_status:'published',p_reason:''});
  assert.equal(await rpc(owner,'register_event',{p_event:id}),'registered');
  assert.equal(await rpc(other,'register_event',{p_event:id}),'waitlisted');
  const oldRows=(await qa.sql('select id,user_id,queue_at from event_registrations where event_id=$1 order by id',[id])).rows;
  assert.ok((await other.rpc('save_event',{p_id:id,p_payload:{...payload,is_unlimited:true}})).error);
  await rpc(admin,'save_event',{p_id:id,p_payload:{...payload,is_unlimited:true}});
  assert.equal((await qa.sql('select waitlist_count from events where id=$1',[id])).rows[0].waitlist_count,0);
  assert.equal(await rpc(admin,'register_event',{p_event:id}),'registered');
  assert.equal((await qa.sql('select registered_count from events where id=$1',[id])).rows[0].registered_count,3);
  for(const old of oldRows){const current=(await qa.sql('select id,user_id,queue_at from event_registrations where id=$1',[old.id])).rows[0];assert.deepEqual(current,old);}
  await rpc(admin,'save_event',{p_id:id,p_payload:payload});
  assert.equal((await qa.sql('select is_unlimited from events where id=$1',[id])).rows[0].is_unlimited,true,'older clients do not disable unlimited registration');
  assert.ok((await admin.rpc('save_event',{p_id:id,p_payload:{...payload,is_unlimited:false}})).error,'limited capacity cannot drop below existing confirmations');
  assert.equal((await qa.sql('select is_unlimited from events where id=$1',[id])).rows[0].is_unlimited,true,'failed switch rolls back');
  assert.ok((await guest.rpc('register_event',{p_event:id})).error);
  await rpc(admin,'toggle_event_registration',{p_event:id,p_open:false});
  assert.ok((await owner.rpc('register_event',{p_event:id})).error,'unlimited still respects intake closure');
  await rpc(admin,'save_event',{p_id:id,p_payload:{...payload,capacity:3,is_unlimited:false}});
  const before=(await qa.sql('select to_jsonb(e) as data from events e where id=$1',[id])).rows[0].data;
  await qa.exec(await readFile(new URL('../backend/supabase/migrations/202612060011_unlimited_event_registration.sql',import.meta.url),'utf8'));
  assert.deepEqual((await qa.sql('select to_jsonb(e) as data from events e where id=$1',[id])).rows[0].data,before,'migration reapply does not rewrite event data');
 }finally{await qa.close();}
});

test('event forms preserve registrations, enforce permissions and separate pinning from featuring',async()=>{
 const qa=await createLocalSupabase();
 const client=()=>createClient(LOCAL_API,'local-public-test-key',{global:{fetch:qa.fetch},auth:{persistSession:false,autoRefreshToken:false}});
 const admin=client(),owner=client(),other=client(),guest=client();
 const rpc=async(c,name,args)=>{const r=await c.rpc(name,args);assert.ifError(r.error);return r.data;};
 try{
  for(const [c,email]of [[admin,'admin'],[owner,'owner'],[other,'other']])assert.ifError((await c.auth.signInWithPassword({email:email+'@local.invalid',password:TEST_PASSWORD})).error);
  const payload={title:'Local event registration test',category:'Workshop',description:'A local-only event to verify the form and registration transaction.',location:'QA Room',mode:'onsite',visibility:'public',capacity:1,starts_at:new Date(Date.now()+86400000).toISOString(),ends_at:new Date(Date.now()+90000000).toISOString(),registration_opens_at:new Date(Date.now()-3600000).toISOString(),registration_closes_at:new Date(Date.now()+72000000).toISOString()};
  const id=await rpc(admin,'save_event',{p_id:null,p_payload:payload});
  await rpc(admin,'set_event_status',{p_event:id,p_status:'published',p_reason:''});
  const fields=[{id:'name',label:'Full name',type:'text',required:true},{id:'unit',label:'University',type:'select',options:['University A','University B'],required:true},{id:'consent',label:'Consent',type:'consent',required:true}];
  await rpc(admin,'save_event_form',{p_event:id,p_enabled:true,p_fields:fields,p_opens_at:payload.registration_opens_at,p_closes_at:payload.registration_closes_at});
  assert.ok((await owner.rpc('register_event',{p_event:id})).error,'direct registration must not bypass the form');
  assert.ok((await owner.rpc('submit_event_application',{p_event:id,p_answers:{}})).error,'old standalone submission RPC cannot bypass the atomic entry point');
  assert.ok((await guest.rpc('register_event_with_answers',{p_event:id,p_answers:{}})).error);
  assert.ok((await owner.rpc('register_event_with_answers',{p_event:id,p_answers:{name:'A',unit:'Unknown',consent:true}})).error);
  assert.ok((await owner.rpc('register_event_with_answers',{p_event:id,p_answers:{name:'A',unit:'University A',consent:false}})).error);
  const args={p_event:id,p_answers:{name:'Owner',unit:'University A',consent:true}};
  const first=await rpc(owner,'register_event_with_answers',args);assert.equal(first.status,'registered');
  const again=await rpc(owner,'register_event_with_answers',args);assert.equal(again.code,first.code);
  const second=await rpc(other,'register_event_with_answers',{...args,p_answers:{...args.p_answers,name:'Other'}});assert.equal(second.status,'waitlisted');
  assert.equal((await owner.from('event_submissions').select('*')).data.length,1,'applicants see only their own answers');
  assert.equal((await qa.sql('select count(*)::int as n from event_registrations where event_id=$1',[id])).rows[0].n,2);
  const id2=await rpc(admin,'save_event',{p_id:null,p_payload:{...payload,title:'Second event for promotion'}});await rpc(admin,'set_event_status',{p_event:id2,p_status:'published',p_reason:''});
  assert.ok((await owner.rpc('set_event_promotion',{p_event:id,p_pinned:true,p_featured:true})).error);
  await rpc(admin,'set_event_promotion',{p_event:id,p_pinned:true,p_featured:true});
  await rpc(admin,'set_event_promotion',{p_event:id2,p_pinned:false,p_featured:true});
  const row=(await qa.sql('select is_pinned,is_featured from events where id=$1',[id])).rows[0];assert.deepEqual(row,{is_pinned:true,is_featured:true});
  assert.equal((await qa.sql('select count(*)::int as n from events where is_featured')).rows[0].n,2);
  await rpc(admin,'set_event_promotion',{p_event:id2,p_pinned:false,p_featured:false});
  // Closing capacity registration must roll back the form write in the same transaction.
  await rpc(admin,'toggle_event_registration',{p_event:id2,p_open:false});
  await rpc(admin,'save_event_form',{p_event:id2,p_enabled:true,p_fields:fields,p_opens_at:payload.registration_opens_at,p_closes_at:payload.registration_closes_at});
  assert.ok((await owner.rpc('register_event_with_answers',{...args,p_event:id2})).error);
  assert.equal((await qa.sql('select count(*)::int as n from event_submissions where event_id=$1',[id2])).rows[0].n,0);
  await rpc(admin,'toggle_event_registration',{p_event:id,p_open:false});
  assert.ok((await owner.rpc('register_event_with_answers',{...args,p_answers:{...args.p_answers,name:'Must not overwrite'}})).error,'closed registration also blocks edits from an already registered user');
  assert.equal((await qa.sql('select answers->>\'name\' as name from event_submissions where event_id=$1 and user_id=$2',[id,qa.users.get('owner@local.invalid').id])).rows[0].name,'Owner');
  await rpc(admin,'toggle_event_registration',{p_event:id,p_open:true});
  await rpc(owner,'cancel_event_registration',{p_event:id});
  assert.equal((await qa.sql('select status from event_registrations where event_id=$1 and user_id=$2',[id,qa.users.get('other@local.invalid').id])).rows[0].status,'registered');
 }finally{await qa.close();}
});

test('reapplying the additive integration preserves all existing public rows and storage metadata',async()=>{
 const qa=await createLocalSupabase();
 try{
  const uid=qa.users.get('owner@local.invalid').id;
  await qa.sql("insert into network_articles(kind,title,body,author_id,published) values('news','Existing article preserved','Existing article body remains byte-for-byte unchanged',$1,true)",[uid]);
  await qa.sql("insert into storage.objects(bucket_id,name,metadata) values('forum-private','existing/object.pdf','{\"size\":42}')");
  const tables=(await qa.sql("select tablename from pg_tables where schemaname='public' order by tablename")).rows.map(row=>row.tablename);
  const snapshot=async()=>{
   const state={};for(const table of tables)state[table]=(await qa.sql(`select to_jsonb(t) as row from public."${table}" t order by to_jsonb(t)::text`)).rows;
   state.storage=(await qa.sql('select * from storage.objects order by name')).rows;return state;
  };
  const before=await snapshot();
  for(const name of ['202612060008_event_forms_content.sql','202612060009_event_registration_promotion.sql','202612060010_event_highlights.sql'])await qa.exec(await readFile(new URL('../backend/supabase/migrations/'+name,import.meta.url),'utf8'));
  assert.deepEqual(await snapshot(),before);
 }finally{await qa.close();}
});

test('carousel saves at most five public events, preserves order, rejects unauthorized/invalid changes atomically',async()=>{
 const qa=await createLocalSupabase();const make=()=>createClient(LOCAL_API,'local-public-test-key',{global:{fetch:qa.fetch},auth:{persistSession:false,autoRefreshToken:false}});
 const admin=make(),owner=make(),guest=make();
 const rpc=async(name,args)=>{const r=await admin.rpc(name,args);assert.ifError(r.error);return r.data;};
 try{
  assert.ifError((await admin.auth.signInWithPassword({email:'admin@local.invalid',password:TEST_PASSWORD})).error);assert.ifError((await owner.auth.signInWithPassword({email:'owner@local.invalid',password:TEST_PASSWORD})).error);
  const ids=[];const date=hours=>new Date(Date.now()+hours*3600000).toISOString();
  for(let i=0;i<6;i++){const id=await rpc('save_event',{p_id:null,p_payload:{title:'Carousel QA event '+i,description:'An isolated event for the carousel ordering and permissions test.',category:'Workshop',location:'QA Room',mode:'onsite',visibility:'public',capacity:50,starts_at:date(48),ends_at:date(50),registration_opens_at:date(-1),registration_closes_at:date(47)}});await rpc('set_event_status',{p_event:id,p_status:'published',p_reason:''});ids.push(id);}
  const selected=[ids[3],ids[1],ids[4],ids[0],ids[2]];
  await rpc('set_event_highlights',{p_events:selected});
  const visible=await guest.from('event_highlights').select('*').order('position');assert.ifError(visible.error);assert.deepEqual(visible.data.map(row=>row.event_id),selected);
  await rpc('set_event_pin',{p_event:ids[3],p_pinned:true});
  assert.deepEqual((await guest.from('event_highlights').select('*').order('position')).data.map(row=>row.event_id),selected,'pinning never changes the carousel order or membership');
  for(const c of [owner,guest])assert.ok((await c.rpc('set_event_highlights',{p_events:[]})).error);
  assert.ok((await admin.rpc('set_event_highlights',{p_events:ids})).error);
  assert.ok((await admin.rpc('set_event_highlights',{p_events:[ids[0],ids[0]]})).error);
  assert.ok((await admin.rpc('set_event_promotion',{p_event:ids[5],p_pinned:false,p_featured:true})).error);
  assert.deepEqual((await qa.sql('select event_id from event_highlights order by position')).rows.map(row=>row.event_id),selected,'rejected changes keep the complete old selection');
  await rpc('set_event_status',{p_event:ids[1],p_status:'cancelled',p_reason:'Cancelled for QA test'});
  assert.equal((await guest.from('event_highlights').select('*')).data.length,4,'cancelled event disappears from public carousel');
  await rpc('set_event_highlights',{p_events:[ids[4],ids[3]]});
  assert.deepEqual((await guest.from('event_highlights').select('*').order('position')).data.map(row=>row.event_id),[ids[4],ids[3]]);
  await rpc('set_event_highlights',{p_events:[]});assert.equal((await guest.from('event_highlights').select('*')).data.length,0);
 }finally{await qa.close();}
});
