'use strict';
const crypto=require('node:crypto');
// Never expose a server key through public configuration, even if the env vars are swapped.
const jwtRole=key=>{try{if(typeof key!=='string'||! /^[\w-]+\.[\w-]+\.[\w-]+$/.test(key))return '';return JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString('utf8')).role||'';}catch{return '';}};
const publicKey=()=>{const k=process.env.SUPABASE_PUBLISHABLE_KEY?.trim();return k&&(k.startsWith('sb_publishable_')||jwtRole(k)==='anon')?k:null;};
const serverKey=()=>{const k=process.env.SUPABASE_SECRET_KEY?.trim();return k&&(k.startsWith('sb_secret_')||jwtRole(k)==='service_role')?k:null;};
const origin=()=>{try{const u=new URL(process.env.SUPABASE_URL?.trim());return u.protocol==='https:'&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash?u.origin:null;}catch{return null;}};
const publicReady=()=>Boolean(origin()&&publicKey());
const ready=()=>publicReady()&&Boolean(serverKey());
async function call(path,{method='GET',body,key=serverKey(),bearer,headers={}}={}){
 if(!origin()||!key)throw Object.assign(new Error('Supabase configuration invalid'),{status:503,code:'CONFIG'});
 // Legacy JWT keys require a bearer header; new sb_* keys are gateway API keys, not bearer tokens.
 const auth=bearer||(jwtRole(key)?key:null);
 const r=await fetch(origin()+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 if(!r.ok){
  let payload;try{payload=await r.json();}catch{}
  const code=typeof payload?.code==='string'&&/^[A-Z0-9_]{1,20}$/.test(payload.code)?payload.code:undefined;
  // Retain just the known schema mismatch flag; do not retain/log DB messages or request data.
  const missingEmail=['42703','PGRST204'].includes(code)&&typeof payload?.message==='string'&&/\bemail_verified\b/.test(payload.message);
  throw Object.assign(new Error('Supabase request failed'),{status:r.status,code,missingEmail});
 }
 if(r.status===204)return null;
 return r.json();
}
const rpc=(name,args)=>call('/rest/v1/rpc/'+name,{method:'POST',body:args});
const select=(name,query,key)=>call('/rest/v1/'+name+'?'+new URLSearchParams(query),{key});
const authUser=token=>call('/auth/v1/user',{key:publicKey(),bearer:token});
const login=(email,password)=>call('/auth/v1/token?grant_type=password',{method:'POST',key:publicKey(),body:{email,password}});
const logout=token=>call('/auth/v1/logout?scope=local',{method:'POST',key:publicKey(),bearer:token});
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const hmac=(s)=>crypto.createHmac('sha256',process.env.REVIEW_SECRET).update(s).digest('hex');
function privacyKey(s){return hmac(String(s));}
const reviewColumns='id,source,rating,parts,review_text,display_name,role,company,product_version,usage,github_handle,github_issue,published_at,public_reply';
const publicColumns=reviewColumns+',email_verified';
const adminColumns=reviewColumns+',status,created_at,verified_at,updated_at,moderation_reason,sync_state,sync_until';
function setup(){return ready()&&process.env.REVIEW_SECRET?.length>=32;}
function response(res,status,body){res.setHeader?.('Cache-Control','no-store');res.setHeader?.('X-Content-Type-Options','nosniff');return res.status(status).json(body);}
function sameOrigin(req){const o=req.headers?.origin; if(!o)return false; const canonical=new URL(process.env.SITE_URL||'https://loglensai.com').origin;const allowed=new Set([canonical]);if(canonical==='https://loglensai.com')allowed.add('https://www.loglensai.com');if(process.env.VERCEL_URL)allowed.add('https://'+process.env.VERCEL_URL);if(process.env.VERCEL_ENV==='development'){allowed.add('http://localhost:3000');allowed.add('http://127.0.0.1:3000');}return allowed.has(o);}
module.exports={ready,publicReady,publicKey,origin,setup,call,rpc,select,authUser,login,logout,hash,privacyKey,publicColumns,legacyPublicColumns:reviewColumns,adminColumns,response,sameOrigin};
