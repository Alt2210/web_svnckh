import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import {createLocalSupabase,LOCAL_API,TEST_PASSWORD} from './helpers/local-supabase.mjs';
import {seedAdminReviewQa} from '../scripts/seed-admin-review-qa.mjs';

test('unified forum intake includes both submitted sources without copying drafts or losing same-owner submissions',async()=>{
 const qa=await createLocalSupabase();const eventId=await seedAdminReviewQa(qa);const originalFetch=globalThis.fetch;globalThis.fetch=qa.fetch;
 const server=await createServer({configFile:false,root:fileURLToPath(new URL('../frontend',import.meta.url)),cacheDir:fileURLToPath(new URL('../node_modules/.vite-intake-tests',import.meta.url)),optimizeDeps:{noDiscovery:true,include:[]},esbuild:{jsx:'automatic'},server:{middlewareMode:true,hmr:false},appType:'custom',define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(LOCAL_API),'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':JSON.stringify('local-public-test-key'),'import.meta.env.BASE_URL':'"/"'}});
 let database;
 try{
  ({database}=await server.ssrLoadModule('/src/integrations/supabase/client.ts'));
  await database().auth.signInWithPassword({email:'admin@local.invalid',password:TEST_PASSWORD});
  const {loadForumIntake,resolveIntakeFile}=await server.ssrLoadModule('/src/services/forum-intake.service.ts');
  const before=JSON.stringify((await qa.sql('select id,status,payload from forum_applications order by id')).rows);
  const event={id:eventId,title:'[QA] Diễn đàn 2026'};
  const rows=await loadForumIntake(event);assert.equal(rows.length,3);assert.equal(rows.filter(s=>s.source==='forum').length,1);assert.equal(rows.filter(s=>s.user_id===qa.users.get('owner@local.invalid').id).length,2);
  const legacy=rows.find(s=>s.source==='forum');assert.equal(legacy.anonymous_code,'QA-DD-001');assert.equal(legacy.answers.team_members[0].name,'Sinh viên QA nguồn gốc');assert.ok(legacy.original_payload);
  const signed=await resolveIntakeFile(legacy.answers.extended_abstract.path);assert.ok(signed.includes('/forum-private/'));assert.equal((await qa.fetch(signed)).status,200);
  assert.equal(JSON.stringify((await qa.sql('select id,status,payload from forum_applications order by id')).rows),before,'loading leaves original applications unchanged');
  await qa.sql("insert into forum_applications(owner_id,status,payload) values($1,'draft',$2)",[qa.users.get('owner@local.invalid').id,JSON.stringify({title:'Unsubmitted draft'})]);
  assert.equal((await loadForumIntake(event)).length,3,'drafts are not misreported as submitted');
  assert.equal((await loadForumIntake({...event,title:'Workshop khác'})).length,2,'unrelated events do not inherit the forum applications');
  for(let i=0;i<4;i++)qa.failNext('/rest/v1/forum_applications','GET');
  await assert.rejects(()=>loadForumIntake(event),'a failed legacy source must not look like a complete modern-only list');
  for(let i=0;i<4;i++)qa.failNext('/rest/v1/event_submissions','GET');
  await assert.rejects(()=>loadForumIntake(event),'a failed modern source must not look like a complete legacy-only list');
  await qa.sql("insert into forum_applications(owner_id,code,status,payload,submitted_at) select $1,'QA-PAGE-OLD-'||i,'submitted','{}'::jsonb,now() from generate_series(1,205) i",[qa.users.get('owner@local.invalid').id]);
  await qa.sql("insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) select md5('qa-page-user-'||i)::uuid,'qa-page-'||i||'@local.invalid',now(),jsonb_build_object('full_name','QA pagination') from generate_series(1,1001) i");
  await qa.sql("insert into event_submissions(event_id,user_id,anonymous_code,answers,form_snapshot) select $1,md5('qa-page-user-'||i)::uuid,'QA-PAGE-NEW-'||i,'{}'::jsonb,'[]'::jsonb from generate_series(1,1001) i",[eventId]);
  const paged=await loadForumIntake(event);assert.equal(paged.length,1209,'load every source page beyond the default 1000-row API cap');assert.equal(new Set(paged.map(s=>s.id)).size,1209,'page boundaries do not repeat submissions');
  await database().auth.signOut();await database().auth.signInWithPassword({email:'other@local.invalid',password:TEST_PASSWORD});
  const own=await loadForumIntake(event);assert.equal(own.length,1);assert.ok(own.every(s=>s.user_id===qa.users.get('other@local.invalid').id),'RLS does not expose other users submissions');
 }finally{await database?.().auth.stopAutoRefresh();await server.close();globalThis.fetch=originalFetch;await qa.close();}
});
