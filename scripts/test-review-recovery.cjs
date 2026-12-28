'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {PGlite}=require('@electric-sql/pglite');
const DB=require('../server/_review-db'),publicList=require('../api/reviews-public');
(async()=>{
 const db=new PGlite();let checks=0;
 const test=async(name,fn)=>{await fn();checks++;console.log('PASS recovery:',name);};
 const sql=(file)=>fs.readFileSync(file,'utf8');
 await db.exec('create role anon; create role authenticated; create role service_role bypassrls; create publication supabase_realtime;');
 await db.exec(sql('supabase/001_reviews.sql'));
 const base={rating:2,parts:[0,0,0,0],text:'A synthetic integration test review about a staging service. Not a real public user.',name:'QA fixture',role:'Engineer',company:'',version:'1.0.0',usage:'staging',github:''};
 const rpc=async(name,args)=>(await db.query('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') as v',args)).rows[0].v;
 const legacy=await rpc('ll_review_reserve',['a'.repeat(64),'b'.repeat(64),'legacy',base]);
 for(let i=1;i<=11;i++)await rpc('ll_review_import',[i,'2026-12-01T00:00:00Z',base,'approved']);
 const hidden=await rpc('ll_review_import',[12,'2026-12-01T00:00:00Z',base,'pending']);assert(hidden);
 Object.assign(process.env,{SUPABASE_URL:'https://mock.supabase.invalid/',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'});
 delete process.env.SUPABASE_SECRET_KEY;
 let calls=[],forceError=null,injectPrivate=false;const realFetch=global.fetch;
 const response=(status,body)=>({ok:status>=200&&status<300,status,json:async()=>body});
 global.fetch=async(url,options)=>{
   const u=new URL(url);calls.push({path:u.pathname,params:u.searchParams,headers:options.headers});
   assert.equal(u.pathname,'/rest/v1/ll_review_public');assert.equal(options.headers.apikey,process.env.SUPABASE_PUBLISHABLE_KEY.trim());
   if(forceError)return response(forceError.status,forceError.body);
   const cols=u.searchParams.get('select');assert(/^[a-z_,]+$/.test(cols));assert.equal(u.searchParams.get('order'),'published_at.desc,id.desc');assert.equal(u.searchParams.get('limit'),'6');
   await db.exec('set role anon');
   try{
    const rows=(await db.query('select '+cols+' from public.ll_review_public order by published_at desc,id desc limit 6 offset $1',[Number(u.searchParams.get('offset'))])).rows;
    if(injectPrivate)for(const row of rows)row.reviewer_key='must-never-leave';
    return response(200,rows);
   }catch(e){return response(400,{code:e.code,message:e.message,details:'must-not-log'});}
   finally{await db.exec('reset role');}
 };
 const request=async(page='0',method='GET')=>{const res={statusCode:0,body:null,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;}};await publicList({method,query:{page}},res);return res;};
 try{
  await test('old database without email_verified still displays real approved projection; no server key needed',async()=>{
   const r=await request();assert.equal(r.statusCode,200);assert.equal(r.body.reviews.length,5);assert.equal(r.body.hasMore,true);
   assert.equal(calls.length,2);assert(calls[0].params.get('select').includes('email_verified'));assert(!calls[1].params.get('select').includes('email_verified'));
   assert(r.body.reviews.every(row=>row.email_verified===null));assert(!JSON.stringify(r.body).includes('sb_secret_'));
  });
  await test('old-schema pagination 5/5/1 and pending review stays private',async()=>{
   const ids=[];for(const [page,len,more] of [['0',5,true],['1',5,true],['2',1,false]]){const r=await request(page);assert.equal(r.statusCode,200);assert.equal(r.body.reviews.length,len);assert.equal(r.body.hasMore,more);assert(!Object.hasOwn(r.body,'count'));ids.push(...r.body.reviews.map(x=>x.github_issue));}assert.equal(new Set(ids).size,11);assert(!ids.includes(12));
  });
  await test('bad page or HTTP method makes no DB request',async()=>{const n=calls.length;for(const x of ['-1','1e2','1001',['1'],{}])assert.equal((await request(x)).statusCode,400);assert.equal((await request('0','POST')).statusCode,405);assert.equal(calls.length,n);});
  await test('restore missing projection rows, RLS/grants/trigger; existing private rows survive; migration reruns',async()=>{
   await db.exec('delete from public.ll_review_public where github_issue=1; revoke select on public.ll_review_public from anon; drop trigger ll_review_projection on public.ll_review_records;');
   assert.equal((await request()).statusCode,502);
   await db.exec(sql('supabase/003_reviews_repair.sql'));await db.exec(sql('supabase/003_reviews_repair.sql'));
   const original=(await db.query('select status,verified_at from public.ll_review_records where id=$1',[legacy.id])).rows[0];
   assert.deepEqual(original,{status:'pending',verified_at:null});assert.equal((await db.query('select count(*)::int n from public.ll_review_records')).rows[0].n,13);
   assert.equal((await db.query('select count(*)::int n from public.ll_review_public')).rows[0].n,11);
   const n=calls.length;const r=await request();assert.equal(r.statusCode,200);assert.equal(calls.length,n+1);
   assert(r.body.reviews.every(x=>x.email_verified===false));
  });
  await test('new direct submission publishes without confirmation, legacy consent remains pending, private tables remain inaccessible',async()=>{
   const result=await rpc('ll_review_submit',['c'.repeat(64),'d'.repeat(64),base]);assert.equal(result.result,'published');
   const r=await request();assert(r.body.reviews.some(x=>x.id===result.id&&x.email_verified===false));assert(!r.body.reviews.some(x=>x.id===legacy.id));
   await db.exec('set role anon');try{await assert.rejects(db.query('select * from public.ll_review_records'),/permission denied/);await assert.rejects(db.query("update public.ll_review_public set rating=10"),/permission denied/);}finally{await db.exec('reset role');}
  });
  await test('repair also works after 002; reruns preserve approval and actual verification',async()=>{
   await db.exec(sql('supabase/002_reviews_direct_publish.sql'));await db.exec(sql('supabase/003_reviews_repair.sql'));
   assert.equal((await db.query('select count(*)::int n from public.ll_review_public')).rows[0].n,12);
   const formerlyVerified=await rpc('ll_review_reserve',['e'.repeat(64),'f'.repeat(64),'v',base]);await rpc('ll_review_confirm',['f'.repeat(64),false]);await rpc('ll_review_moderate',[formerlyVerified.id,'c6712a6d-eb46-4edc-9332-4ee16e3ff472','approve','','']);
   await db.exec(sql('supabase/003_reviews_repair.sql'));assert.equal((await db.query('select email_verified from public.ll_review_public where id=$1',[formerlyVerified.id])).rows[0].email_verified,true);
  });
  await test('public API does not leak a private field even from an unexpected upstream response',async()=>{injectPrivate=true;const r=await request();assert.equal(r.statusCode,200);assert(!JSON.stringify(r.body).includes('must-never-leave'));injectPrivate=false;});
  await test('upstream auth/network/schema failure fails closed; only missing email field triggers fallback',async()=>{
   for(const error of [{status:401,body:{code:'PGRST301',message:'invalid key'}},{status:400,body:{code:'42703',message:'different_missing_column does not exist'}},{status:503,body:{message:'error'}}]){forceError=error;const n=calls.length;assert.equal((await request()).statusCode,502);assert.equal(calls.length,n+1);}forceError=null;
  });
  await test('accidentally swapped secret key and dashboard URL blocked before fetching or publishing config',async()=>{
   const n=calls.length;process.env.SUPABASE_PUBLISHABLE_KEY='sb_secret_not_public';assert.equal((await request()).statusCode,503);assert.equal(calls.length,n);
   process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';process.env.SUPABASE_URL='https://supabase.com/dashboard/project/x';
   assert.equal((await request()).statusCode,503);assert.equal(calls.length,n);process.env.SUPABASE_URL='https://mock.supabase.invalid';
  });
  await test('legacy anon JWT includes bearer header; service-role JWT not exposed',async()=>{
   const jwt=role=>'e30.'+Buffer.from(JSON.stringify({role})).toString('base64url')+'.fake';
   process.env.SUPABASE_PUBLISHABLE_KEY=jwt('anon');assert.equal((await request()).statusCode,200);assert.equal(calls.at(-1).headers.Authorization,'Bearer '+jwt('anon'));process.env.SUPABASE_PUBLISHABLE_KEY=jwt('service_role');assert.equal((await request()).statusCode,503);
  });
 }finally{global.fetch=realFetch;await db.close();}
 console.log(checks+' SQL + API recovery scenarios passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
