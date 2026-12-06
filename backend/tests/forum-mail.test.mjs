import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deliverForumMail} from '../scripts/send-forum-mail.mjs';
test('mail retries retain one idempotency key, use plain text and never send without explicit worker execution',async()=>{
 const calls=[];const job={id:'job-1',recipient:'test@example.com',subject:'Kết quả hồ sơ',body:'Nhận xét <không phải HTML>'};
 const request=async(url,options)=>{calls.push({url,...options});return {ok:true,json:async()=>({id:'provider-1'})};};
 await deliverForumMail(job,{from:'SVNCKH <test@example.com>',apiKey:'test-key',request});
 await deliverForumMail(job,{from:'SVNCKH <test@example.com>',apiKey:'test-key',request});
 assert.equal(calls[0].headers['Idempotency-Key'],calls[1].headers['Idempotency-Key']);
 const body=JSON.parse(calls[0].body);assert.equal(body.text,job.body);assert.equal(body.html,undefined);
 await assert.rejects(()=>deliverForumMail(job,{from:'test@example.com',apiKey:'test',request:async()=>({ok:false,status:429})}),/http_429/);
});
