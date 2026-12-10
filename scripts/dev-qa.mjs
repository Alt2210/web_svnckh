// Isolated manual QA only. Never reads .env files or connects to a Supabase project.
// Optional --snapshot=PATH imports a private, previously exported local copy.
import {createServer as createHttpServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createServer as createViteServer} from 'vite';
import react from '@vitejs/plugin-react';
import {createLocalSupabase,TEST_PASSWORD} from '../tests/helpers/local-supabase.mjs';
import {seedAdminReviewQa} from './seed-admin-review-qa.mjs';
import {loadPrivateQaSnapshot} from './load-private-qa-snapshot.mjs';

const portArg=(name,fallback)=>{const value=Number(process.argv.find(arg=>arg.startsWith('--'+name+'='))?.split('=')[1]||fallback);if(!Number.isInteger(value)||value<1024||value>65535)throw new Error('Invalid QA port');return value;};
const uiPort=portArg('port',5187),apiPort=portArg('api-port',54329);
if(uiPort===apiPort)throw new Error('QA UI and API need different ports');
const UI='http://127.0.0.1:'+uiPort,LOCAL_API='http://127.0.0.1:'+apiPort;
const snapshotArg=process.argv.find(arg=>arg.startsWith('--snapshot='))?.slice('--snapshot='.length);
const snapshotPath=snapshotArg?path.resolve(snapshotArg):null;
// Tailwind's existing content globs are relative to the frontend working directory.
process.chdir(fileURLToPath(new URL('../frontend',import.meta.url)));
const qa=await createLocalSupabase({apiOrigin:LOCAL_API});
const imported=snapshotPath?await loadPrivateQaSnapshot(qa,snapshotPath):null;
const reviewEventId=imported?.eventId||await seedAdminReviewQa(qa);
const dataNotice=imported?`Bản sao dữ liệu thật lúc ${imported.captured_at}. Đang xem bản sao cục bộ, không kết nối database thật. Khởi động lại sẽ nạp lại bản sao, bỏ các thay đổi thử trong bộ nhớ.`:'Chỉ có dữ liệu giả trong bộ nhớ. Khởi động lại sẽ xóa dữ liệu thử.';
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const api=createHttpServer(async(req,res)=>{
 try{
  // Restrict browser access to the two local QA origins, including control actions.
  if(req.headers.origin&&![UI,LOCAL_API].includes(req.headers.origin)){res.writeHead(403);res.end('QA origin only');return;}
  res.setHeader('Access-Control-Allow-Origin',req.headers.origin||UI);
  res.setHeader('Vary','Origin');
  res.setHeader('Access-Control-Allow-Methods','GET,HEAD,POST,PUT,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','authorization,apikey,content-type,x-client-info,x-upsert,prefer,range,range-unit,accept-profile,content-profile,x-supabase-api-version');
  res.setHeader('Access-Control-Expose-Headers','content-range');
  res.setHeader('Cache-Control','no-store');
  if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}
  const url=new URL(req.url,LOCAL_API);
  const chunks=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>55*1024*1024)throw new Error('QA upload too large');chunks.push(chunk);}
  const bytes=Buffer.concat(chunks);
  if(url.pathname==='/__qa/confirm'&&req.method==='POST'){
   const email=new URLSearchParams(bytes.toString()).get('email');
   if(!qa.users.has(email)){res.writeHead(404);res.end('Unknown QA user');return;}
   await qa.confirm(email);res.writeHead(303,{Location:'/__qa'});res.end();return;
  }
  if(url.pathname==='/__qa'&&req.method==='GET'){
   res.setHeader('Content-Type','text/html; charset=utf-8');
   res.end(`<!doctype html><html lang="vi"><meta charset="utf-8"><title>SVNCKH Local QA</title>
    <style>body{font:16px system-ui;max-width:900px;margin:40px auto;padding:16px}li{margin:16px 0}button{padding:8px}code{background:#eee;padding:4px}</style>
    <h1>Môi trường thử SVNCKH</h1><p><a href="${UI}">Mở website thử</a>. ${escape(dataNotice)}</p><p><a href="${UI}/#/admin/su-kien/${reviewEventId}/dang-ky">${imported?'Mở bản sao hồ sơ Diễn đàn':'Mở bộ hồ sơ mẫu để test giao diện Admin'}</a> (đăng nhập admin trước).</p>
    <p>Mật khẩu các tài khoản có sẵn: <code>${TEST_PASSWORD}</code>. Tài khoản admin: <code>admin@local.invalid</code>; người nộp: <code>owner@local.invalid</code>, <code>other@local.invalid</code>.</p>
    <h2>Tài khoản thử và xác nhận đăng ký</h2><ul>${[...qa.users.values()].map(u=>`<li>${escape(u.email)} — ${u.verified?'đã xác nhận':`chưa xác nhận <form method="post" action="/__qa/confirm"><input type="hidden" name="email" value="${escape(u.email)}"><button>Xác nhận email thử</button></form>`}</li>`).join('')}</ul>
    <h2>Yêu cầu email mô phỏng</h2><pre>${escape(JSON.stringify(qa.authMail,null,2))}</pre>
    <p>Tải lại trang này để xem yêu cầu mới. Không gửi email thật. Quên mật khẩu/đường dẫn email, chữ ký JWT, PKCE và dịch vụ Storage thật cần kiểm tra thêm trên một Supabase staging riêng.</p>
    <p>${imported?'Thời hạn và trạng thái sự kiện giữ theo bản sao. Chỉ tài khoản QA dùng mật khẩu thử; không sao chép mật khẩu hay phiên đăng nhập thật.':'Hạn nhận hồ sơ thử được đặt từ hôm qua đến ngày mai để thử thao tác. Đây không phải hạn của website thật.'}</p></html>`);return;
  }
  let body;
  if(bytes.length){
   const type=req.headers['content-type']||'';
   body=type.startsWith('multipart/form-data')?await new Request(url,{method:req.method,headers:req.headers,body:bytes,duplex:'half'}).formData():type.includes('json')?bytes.toString():new Blob([bytes],{type});
  }
  const result=await qa.fetch(url.href,{method:req.method,headers:req.headers,body});
  res.writeHead(result.status,Object.fromEntries(result.headers));
  res.end(req.method==='HEAD'?undefined:Buffer.from(await result.arrayBuffer()));
 }catch(error){res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({message:error.message}));}
});
let vite;
try{
 await new Promise((resolve,reject)=>{api.once('error',reject);api.listen(apiPort,'127.0.0.1',resolve);});
 vite=await createViteServer({
  configFile:false,envDir:false,root:fileURLToPath(new URL('../frontend',import.meta.url)),
  cacheDir:fileURLToPath(new URL('../node_modules/.vite-manual-qa',import.meta.url)),plugins:[react()],base:'/',
  define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(LOCAL_API),'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':JSON.stringify('local-public-test-key'),'import.meta.env.VITE_SUPABASE_ANON_KEY':'""'},
  server:{host:'127.0.0.1',port:uiPort,strictPort:true,open:false},
 });
 await vite.listen();
 console.log(`\nLOCAL QA ONLY — ${imported?'private real-data snapshot':'temporary test data'}\nWebsite: ${UI}\nAccounts / simulated emails: ${LOCAL_API}/__qa\nPassword: ${TEST_PASSWORD}\n${dataNotice}\n${imported?JSON.stringify({counts:imported.counts,files:imported.files}):''}\nCtrl+C to stop.\n`);
}catch(error){await vite?.close();await new Promise(resolve=>api.close(resolve));await qa.close();throw error;}
let stopping=false;
async function stop(){if(stopping)return;stopping=true;await vite.close();api.closeAllConnections();await new Promise(resolve=>api.close(resolve));await qa.close();process.exit(0);}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
