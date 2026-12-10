import {vietnamDateInput} from '../src/types/domain.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {forumOpen,FORUM_CLOSE,scoreTotal,needsThirdReview} from '../src/lib/forum.ts';
import {destinationFor,rememberDestination,rememberedDestination,clearDestination} from '../src/lib/auth-destination.ts';
import {provinces} from '../src/lib/club-registration.ts';
test('Vietnam end-of-day cutoff is exclusive and matches the backend configuration',()=>{
 const settings={accepting:true,opens_at:'2026-12-03T00:00:00+07:00',closes_at:FORUM_CLOSE};
 assert.equal(forumOpen(settings,Date.parse('2026-12-10T23:59:59.999+07:00')),true);
 assert.equal(forumOpen(settings,Date.parse('2026-12-11T00:00:00+07:00')),false);
 assert.equal(forumOpen({...settings,accepting:false},Date.parse('2026-12-06T12:00:00+07:00')),false);
 assert.equal(provinces.length,34);assert.equal(new Set(provinces).size,34);
});
test('review weights and the strict third-review threshold match the rules',()=>{
 assert.equal(scoreTotal([5,4,3,2,1]),3.3);
 assert.equal(needsThirdReview([{total:4},{total:3}]),false);
 assert.equal(needsThirdReview([{total:4.1},{total:3}]),true);
 assert.equal(needsThirdReview([{total:4.1},{total:3},{total:4}]),false);
});
test('post-login destinations use an internal allowlist',()=>{
 assert.equal(destinationFor('forum'),'/su-kien/dang-ky/8fb3dd9a-923e-4ec9-852e-a4255843614c');assert.equal(destinationFor('clb'),'/clb');
 for(const path of ['https://bad.test','//bad.test','/admin',null])assert.equal(destinationFor(path),null);
});
test('disabled browser storage does not break login destination handling',()=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
 Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{getItem(){throw new Error('disabled');},setItem(){throw new Error('disabled');},removeItem(){throw new Error('disabled');}}});
 try{rememberDestination('forum');assert.equal(rememberedDestination(),'forum');clearDestination();assert.equal(rememberedDestination(),null);}finally{if(original)Object.defineProperty(globalThis,'sessionStorage',original);else delete globalThis.sessionStorage;}
});

test('date-only form limits follow Vietnam midnight rather than the host timezone',()=>{
 assert.equal(vietnamDateInput(new Date('2026-12-06T16:59:59Z')),'2026-12-06');
 assert.equal(vietnamDateInput(new Date('2026-12-06T17:00:00Z')),'2026-12-07');
 assert.equal(vietnamDateInput(new Date('2026-12-31T17:00:00Z')),'2027-01-01');
});
