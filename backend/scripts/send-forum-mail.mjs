// Run on a trusted server, never in the browser or a public Pages workflow.
// No emails are sent without --send. Env values are never printed.
import { pathToFileURL } from 'node:url';
export async function deliverForumMail(job, { from, apiKey, request = fetch }) {
  const response = await request('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `svnckh-forum/${job.id}` },
    body: JSON.stringify({ from, to: [job.recipient], subject: job.subject, text: job.body }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`mail_provider_http_${response.status}`);
  const result = await response.json();
  if (!result.id) throw new Error('mail_provider_missing_id');
  return result.id;
}
async function main() {
  if (!process.argv.includes('--send')) { console.log('Dry run: no network requests. Use --send only after configuring and testing the mail worker.'); return; }
  const { SVNCKH_SUPABASE_URL: base, SVNCKH_SERVICE_KEY: key, SVNCKH_RESEND_KEY: apiKey, SVNCKH_MAIL_FROM: from } = process.env;
  if (!base || !key || !apiKey || !from || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(base)) throw new Error('Missing or invalid backend mail configuration.');
  async function rpc(name, body) {
    const r=await fetch(`${base}/rest/v1/rpc/${name}`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw new Error(`database_http_${r.status}`);
    const text=await r.text();return text?JSON.parse(text):null;
  }
  for(let i=0;i<20;i++) {
    const job=await rpc('claim_forum_mail',{});if(!job)break;
    let provider=null,error=null;
    try {provider=await deliverForumMail(job,{from,apiKey});}
    catch(e){error=e instanceof Error?e.message:'mail_delivery_failed';}
    await rpc('finish_forum_mail',{p_id:job.id,p_claim:job.claim_id,p_provider:provider,p_error:error});
    console.log(`Mail job ${job.id}: ${error?'failed':'sent'}`);
    if(error)break;
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(()=>{console.error('Mail worker stopped; inspect restricted delivery status. No credentials or recipient data are logged.');process.exitCode=1;});
