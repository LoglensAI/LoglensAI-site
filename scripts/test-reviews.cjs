'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),Module=require('node:module');
const {PGlite}=require('@electric-sql/pglite');
delete process.env.BREVO_API_KEY;
const mail=[];let failMail=false,failGitHub=false,issues=[],ghPosts=0,adminUser;
const load=Module._load;
Module._load=function(name,...args){if(name==='nodemailer')return {createTransport:opts=>({sendMail:async m=>{assert.equal(opts.requireTLS,true);if(failMail)throw Error('mock SMTP');mail.push(m);}})};return load.call(this,name,...args);};
Object.assign(process.env,{SUPABASE_URL:'https://test.supabase.invalid',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_mock',SUPABASE_SECRET_KEY:'sb_secret_mock',REVIEW_SECRET:'qa-only-'.repeat(8),TURNSTILE_SITE_KEY:'sitekey-mock',TURNSTILE_SECRET_KEY:'captcha-secret-mock',SMTP_USER:'mock',SMTP_PASS:'mock',GH_APP_ID:'1234',GH_APP_KEY:crypto.generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'}),GH_WEBHOOK_SECRET:'webhook-mock-secret',SITE_URL:'https://loglensai.com'});
const submit=require('../api/review'),confirm=require('../api/review-confirm'),pub=require('../api/reviews-public'),admin=require('../api/review-admin'),webhook=require('../api/review-github-webhook'),release=require('../api/release-status'),config=require('../api/review-config'),GH=require('../server/_review-github'),A=require('../server/_review-admin');
const response=(x,status=200)=>({ok:status>=200&&status<300,status,json:async()=>x});
function res(){return{statusCode:0,body:null,headers:{},setHeader(k,v){this.headers[k]=v;},status(s){this.statusCode=s;return this;},json(b){this.body=b;return this;}}}
async function request(fn,body,opts={}){const r=res();await fn({method:opts.method||'POST',body,query:opts.query||{},headers:{'x-forwarded-for':opts.ip||'192.0.2.1',origin:opts.origin??'https://loglensai.com',...(opts.headers||{})},socket:{}},r);return r;}
const base={rating:2,categories:{setup:3,detection:2},text:'I evaluated staging service logs and found that some incident grouping needed improvements.',name:'Mock reviewer',role:'Engineer',company:'QA',version:'1.0.0',usage:'staging',github:'sample-user',email:'qa@example.invalid',consent:true,turnstileToken:'valid-token'};
(async()=>{
 const db=new PGlite();await db.exec('create role anon; create role authenticated; create role service_role bypassrls; create publication supabase_realtime;');await db.exec(fs.readFileSync('supabase/001_reviews.sql','utf8'));
 adminUser={id:A.ADMIN_ID,email:A.ADMIN_EMAIL,email_confirmed_at:'2026-12-28T00:00:00Z'};
 global.fetch=async(url,opts={})=>{
  const u=new URL(url),b=opts.body?JSON.parse(opts.body):null,m=opts.method||'GET';
  if(u.hostname==='challenges.cloudflare.com')return response({success:b.response==='valid-token',hostname:'loglensai.com',action:'review'});
  if(u.hostname==='test.supabase.invalid'){
   if(u.pathname.startsWith('/rest/v1/rpc/')){
    assert.equal(opts.headers.apikey,process.env.SUPABASE_SECRET_KEY);
    const name=u.pathname.split('/').at(-1);assert(/^ll_review_/.test(name));
    const args=Object.values(b),p=args.map((_,i)=>'$'+(i+1)).join(',');
    return response((await db.query('select public.'+name+'('+p+') as value',args)).rows[0].value);
   }
   if(u.pathname.startsWith('/rest/v1/')){
    const table=u.pathname.split('/').at(-1);assert(['ll_review_public','ll_review_records'].includes(table));
    if(table==='ll_review_public')assert.equal(opts.headers.apikey,process.env.SUPABASE_PUBLISHABLE_KEY);else assert.equal(opts.headers.apikey,process.env.SUPABASE_SECRET_KEY);
    const select=u.searchParams.get('select');assert(/^[a-z_,]+$/.test(select));
    const args=[];let where='';for(const col of ['status','source'])if(u.searchParams.has(col)){args.push(u.searchParams.get(col).slice(3));where+=(where?' and ':' where ')+col+'=$'+args.length;}
    const order=u.searchParams.get('order');assert(!order||['published_at.desc,id.desc','created_at.desc,id.desc','created_at.desc'].includes(order));
    const sqlOrder=order?' order by '+order.split(',').map(x=>x.replace('.desc',' desc')).join(','):'';
    return response((await db.query('select '+select+' from public.'+table+where+sqlOrder+' limit '+Number(u.searchParams.get('limit')||1000)+' offset '+Number(u.searchParams.get('offset')||0),args)).rows);
   }
   if(u.pathname==='/auth/v1/token')return b.password==='test-password'?response({user:adminUser,access_token:'mock-session-token',expires_in:3600}):response({},400);
   if(u.pathname==='/auth/v1/user')return opts.headers.Authorization==='Bearer mock-session-token'?response(adminUser):response({},401);
   if(u.pathname==='/auth/v1/logout')return response(null,204);
  }
  if(u.hostname==='pypi.org')return response({info:{version:'0.13.1'}});
  if(u.hostname==='api.github.com'){
   if(u.pathname.endsWith('/releases/latest'))return response({tag_name:'v0.13.1',draft:false,prerelease:false});
   if(failGitHub)throw Error('mock outage');
   if(u.pathname.endsWith('/installation'))return response({id:42});
   if(u.pathname.endsWith('/access_tokens')){assert.deepEqual(b.permissions,{issues:'write'});return response({token:'mock-app'});}
   if(u.pathname.endsWith('/issues')&&m==='GET'){const filter=u.searchParams.get('labels');return response(issues.filter(x=>!filter||x.labels.includes(filter)));}
   if(u.pathname.endsWith('/issues')&&m==='POST'){ghPosts++;const x={...b,number:100+ghPosts,updated_at:new Date().toISOString(),user:{login:'mock-app'}};issues.push(x);return response(x,201);}
   if(/\/issues\/\d+$/.test(u.pathname)){const i=issues.find(x=>x.number===Number(u.pathname.split('/').at(-1)));if(!i)return response({},404);if(m==='PATCH')Object.assign(i,b,{updated_at:new Date().toISOString()});return response(i);}
  }
  throw Error('Unexpected mock request '+url);
 };
 let n=0,id,token,cookie;
 const test=async(name,fn)=>{await fn();n++;console.log('PASS API',name);};
 const getpub=()=>request(pub,null,{method:'GET'});
 const adm=(body,opts={})=>request(admin,body,{...opts,headers:{cookie,...(opts.headers||{})}});
 await test('invalid method, malformed body, missing consent and private text rejected',async()=>{assert.equal((await request(submit,base,{method:'GET'})).statusCode,405);for(const [b,error] of [[{...base,rating:11},'rating'],[{...base,name:'hello@example.com'},'links'],[{...base,consent:false},'consent'],[{...base,version:''},'version'],[{...base,github:'bad/handle'},'fields']]){const r=await request(submit,b);assert.equal(r.statusCode,400);assert.equal(r.body.error,error);}assert.equal(mail.length,0);});
 await test('captcha failure is fail-closed',async()=>{assert.equal((await request(submit,{...base,turnstileToken:'invalid'})).body.error,'captcha');assert.equal(mail.length,0);});
 await test('submits opaque email token, retains private review, no public issue',async()=>{assert.equal((await request(submit,base)).statusCode,200);assert.equal(mail.length,1);token=mail[0].text.match(/#t=([\w-]+)/)[1];assert.equal(token.length,43);assert(!token.includes(base.name));assert.equal(ghPosts,0);assert.equal((await getpub()).body.reviews.length,0);});
 await test('preview does not confirm and tampering fails',async()=>{const r=await request(confirm,{token,only:'show'});assert.equal(r.body.rating,2);assert.equal(r.body.already,false);assert.equal((await request(confirm,{token:'x'+token.slice(1)})).statusCode,400);assert.equal((await getpub()).body.reviews.length,0);});
 await test('confirmation queues moderation; repeats do not email again or publish',async()=>{assert.equal((await request(confirm,{token})).body.already,false);assert.equal(mail.length,2);assert.equal((await request(confirm,{token})).body.already,true);assert.equal(mail.length,2);assert.equal(ghPosts,0);assert.equal((await getpub()).body.reviews.length,0);});
 await test('duplicate email protected without disclosing existing reviewer',async()=>{assert.deepEqual((await request(submit,base)).body,{ok:true});assert.equal(mail.length,2);});
 await test('admin unauthorized and wrong origin blocked',async()=>{assert.equal((await request(admin,null,{method:'GET'})).statusCode,401);assert.equal((await request(admin,{action:'login',email:A.ADMIN_EMAIL,password:'test-password'},{origin:'https://evil.invalid'})).statusCode,403);});
 await test('admin login requires exact confirmed identity; secure cookie',async()=>{const ok=adminUser;adminUser={...ok,id:'wrong-id'};assert.equal((await request(admin,{action:'login',email:A.ADMIN_EMAIL,password:'test-password'})).statusCode,401);adminUser=ok;const r=await request(admin,{action:'login',email:A.ADMIN_EMAIL,password:'test-password'});assert.equal(r.statusCode,200);const c=r.headers['Set-Cookie'];assert.match(c,/HttpOnly; Secure; SameSite=Strict/);cookie=c.split(';')[0];assert(!JSON.stringify(r.body).includes('mock-session-token'));});
 await test('admin list excludes secret identifiers',async()=>{const r=await adm(null,{method:'GET'});assert.equal(r.statusCode,200);id=r.body.reviews[0].id;assert(!JSON.stringify(r.body).includes('reviewer_key'));assert(!JSON.stringify(r.body).includes('token_hash'));});
 await test('approval publishes low rating even if GitHub is temporarily unavailable',async()=>{failGitHub=true;const r=await adm({action:'approve',id});assert.equal(r.statusCode,200);assert.equal(r.body.sync,'failed');const p=(await getpub()).body;assert.equal(p.reviews.length,1);assert.equal(p.reviews[0].rating,2);assert(!JSON.stringify(p).includes('sb_secret_mock'));assert(!JSON.stringify(p).includes(base.email));failGitHub=false;});
 await test('GitHub retry mirrors once, no email or keyed reviewer hash',async()=>{const r=await adm({action:'retry-sync',id});assert.equal(r.body.sync,'synced');assert.equal(ghPosts,1);assert(issues[0].labels.includes('published'));assert(!issues[0].body.includes(base.email));assert(issues[0].body.includes(GH.marker(id)));assert.equal((await adm({action:'retry-sync',id})).body.sync,'not-pending');assert.equal(ghPosts,1);});
 await test('public reply and withdrawal synchronize',async()=>{await adm({action:'reply',id,reply:'Thank you for the feedback.'});assert.equal((await getpub()).body.reviews[0].public_reply,'Thank you for the feedback.');assert(issues[0].body.includes('Thank you for the feedback.'));await adm({action:'reject',id,reason:'Test cleanup'});assert.equal((await getpub()).body.reviews.length,0);assert(!issues[0].labels.includes('published'));assert(!issues[0].body.includes(base.text));});
 await test('native GitHub review imported via signed webhook; unsigned and wrong repo denied',async()=>{const x={number:200,body:'### Your rating, 1 to 10\n\n8 / 10\n\n### What did you use it for, and how did it go?\n\nThis was a real mock test of the LogLens incident grouping system.\n\n### Who are you?\n\nGitHub tester',labels:['review','published'],user:{login:'github-user'},updated_at:'2026-12-28T09:00:00Z'};issues.push(x);
 const send=(repo,signed=true)=>{const raw=Buffer.from(JSON.stringify({action:'labeled',repository:{full_name:repo},issue:x}));const h='sha256='+crypto.createHmac('sha256',process.env.GH_WEBHOOK_SECRET).update(raw).digest('hex');return request(webhook,raw,{headers:{'x-hub-signature-256':signed?h:'invalid','x-github-event':'issues'}});};
 assert.equal((await send(GH.REPO,false)).statusCode,401);assert.equal((await send('other/repo')).statusCode,403);assert.equal((await send(GH.REPO)).statusCode,200);assert.equal((await getpub()).body.reviews[0].source,'github');});
 await test('repository import skips mirrored website issues; native removal reflected',async()=>{const x=issues.find(i=>i.number===200);x.labels=['review'];x.updated_at='2026-12-28T09:05:00Z';assert.equal((await adm({action:'import-github'})).statusCode,200);assert.equal((await getpub()).body.reviews.length,0);assert.equal(ghPosts,1);});
 await test('mark test never publishes',async()=>{const test={...base,email:'test@example.invalid'};await request(submit,test,{ip:'192.0.2.2'});const t=mail.at(-1).text.match(/#t=([\w-]+)/)[1];await request(confirm,{token:t},{ip:'192.0.2.2'});const r=await adm(null,{method:'GET'});const rec=r.body.reviews.find(x=>x.source==='website');assert.equal((await adm({action:'test',id:rec.id,reason:'QA only'})).statusCode,200);assert.equal((await adm({action:'approve',id:rec.id})).statusCode,409);assert.equal((await getpub()).body.reviews.length,0);});
 await test('config endpoint exposes only sitekey; release status does not claim unpublished 1.0',async()=>{const c=await request(config,null,{method:'GET'});assert.deepEqual(c.body,{turnstileSiteKey:'sitekey-mock'});const r=await request(release,null,{method:'GET'});assert.equal(r.body.verifiedTarget,false);assert.equal(r.body.pypi,'0.13.1');});
 await test('missing SMTP fails closed and no mail sent',async()=>{delete process.env.SMTP_PASS;const before=mail.length;assert.equal((await request(submit,{...base,email:'new@example.invalid'})).statusCode,503);assert.equal(mail.length,before);});
 await test('Brevo HTTPS works without SMTP credentials; verified review flow and notification',async()=>{
  const original=global.fetch, requests=[];process.env.BREVO_API_KEY='mock-brevo-api-key';
  process.env.MAIL_FROM='LogLens AI <verified@example.invalid>';process.env.MAIL_TO='admin@example.invalid';
  global.fetch=async(url,opts)=>{if(String(url)==='https://api.brevo.com/v3/smtp/email'){
   assert.equal(opts.method,'POST');assert.equal(opts.redirect,'error');assert.equal(opts.headers['api-key'],'mock-brevo-api-key');
   const payload=JSON.parse(opts.body);assert.deepEqual(payload.sender,{email:'verified@example.invalid',name:'LogLens AI'});
   assert.deepEqual(payload.replyTo,{email:'admin@example.invalid'});requests.push(payload);return response({messageId:'mock'},201);
  }return original(url,opts);};
  try{const result=await request(submit,{...base,email:'https-review@example.invalid'},{ip:'192.0.2.30'});assert.equal(result.statusCode,200);
   assert.equal(requests.length,1);assert.equal(requests[0].to[0].email,'https-review@example.invalid');assert(!JSON.stringify(requests[0]).includes(base.text));
   const t=requests[0].textContent.match(/#t=([\w-]+)/)[1];assert.equal((await request(confirm,{token:t},{ip:'192.0.2.30'})).statusCode,200);
   assert.equal(requests.length,2);assert.equal(requests[1].to[0].email,'admin@example.invalid');
  }finally{global.fetch=original;}
 });
 await test('Brevo rejected requests remain private and use safe diagnostics, no SMTP fallback',async()=>{
  const original=global.fetch, originalLog=console.error, logs=[];let calls=0;const before=mail.length;
  global.fetch=async(url,opts)=>{if(String(url)==='https://api.brevo.com/v3/smtp/email'){calls++;return response({message:'private recipient mock-brevo-api-key'},401);}return original(url,opts);};
  console.error=(...args)=>logs.push(args.join(' '));
  try{const r=await request(submit,{...base,email:'rejected-https@example.invalid'},{ip:'192.0.2.31'});assert.equal(r.statusCode,502);assert.deepEqual(r.body,{error:'service'});
   assert.equal(calls,1);assert.equal(mail.length,before);assert(logs.some(x=>x.includes('brevo-https')&&x.includes('BREVO_HTTP')&&x.includes('401')));
   assert(!logs.join(' ').includes('mock-brevo-api-key'));assert(!logs.join(' ').includes('rejected-https@example.invalid'));
   assert.deepEqual(require('../server/_mail').mailFailure({code:'SECRET',message:'private',responseCode:535}),{smtpStatus:535});
   assert.equal((await db.query("select count(*)::int as n from public.ll_review_public")).rows[0].n,0);
  }finally{global.fetch=original;console.error=originalLog;delete process.env.BREVO_API_KEY;}
 });
 await test('public listings paginate five approved rows; previous reviews retained and unapproved excluded',async()=>{
  const old={rating:8,parts:[1,2,3,4],text:'Local test only: existing imported reviewer feedback used to verify pagination.',name:'Pagination QA',role:'Engineer',company:'QA',version:'0.13.1',usage:'staging',github:'qa-user'};
  for(let i=1;i<=12;i++)await db.query('select public.ll_review_import($1,$2,$3,$4)',[1000+i,new Date(Date.UTC(2026,11,25,0,i)).toISOString(),JSON.stringify({...old,name:'QA '+i}),i===12?'pending':'approved']);
  const ids=[];for(const [page,size,hasMore] of [[0,5,true],[1,5,true],[2,1,false],[3,0,false]]){const r=await request(pub,null,{method:'GET',query:{page:String(page)}});assert.equal(r.statusCode,200);assert.equal(r.body.page,page);assert.equal(r.body.reviews.length,size);assert.equal(r.body.hasMore,hasMore);assert(!Object.hasOwn(r.body,'count'));ids.push(...r.body.reviews.map(x=>x.github_issue));}
  assert.equal(new Set(ids).size,11);assert(!ids.includes(1012));assert(ids.includes(1001));assert.equal((await request(pub,null,{method:'GET',query:{page:'-1'}})).statusCode,400);
 });
 await test('logout clears session cookie',async()=>{const r=await adm({action:'logout'});assert.match(r.headers['Set-Cookie'],/Max-Age=0/);});
 await db.close();console.log(n+' API checks passed with actual local SQL, mocked Supabase transport/Auth, SMTP, Turnstile and GitHub. No live requests.');
})().catch(e=>{console.error(e);process.exitCode=1;});
