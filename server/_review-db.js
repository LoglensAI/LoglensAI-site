'use strict';
const crypto=require('node:crypto');
const ready=()=>Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_PUBLISHABLE_KEY&&process.env.SUPABASE_SECRET_KEY);
const origin=()=>process.env.SUPABASE_URL.replace(/\/$/,'');
async function call(path,{method='GET',body,key=process.env.SUPABASE_SECRET_KEY,bearer,headers={}}={}){
 const r=await fetch(origin()+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(bearer?{Authorization:'Bearer '+bearer}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Object.assign(new Error('Supabase request failed'),{status:r.status});
 if(r.status===204)return null;
 return r.json();
}
const rpc=(name,args)=>call('/rest/v1/rpc/'+name,{method:'POST',body:args});
const select=(name,query,key)=>call('/rest/v1/'+name+'?'+new URLSearchParams(query),{key});
const authUser=token=>call('/auth/v1/user',{key:process.env.SUPABASE_PUBLISHABLE_KEY,bearer:token});
const login=(email,password)=>call('/auth/v1/token?grant_type=password',{method:'POST',key:process.env.SUPABASE_PUBLISHABLE_KEY,body:{email,password}});
const logout=token=>call('/auth/v1/logout?scope=local',{method:'POST',key:process.env.SUPABASE_PUBLISHABLE_KEY,bearer:token});
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const hmac=(s)=>crypto.createHmac('sha256',process.env.REVIEW_SECRET).update(s).digest('hex');
function privacyKey(s){return hmac(String(s));}
const reviewColumns='id,source,rating,parts,review_text,display_name,role,company,product_version,usage,github_handle,github_issue,published_at,public_reply';
const publicColumns=reviewColumns+',email_verified';
const adminColumns=reviewColumns+',status,created_at,verified_at,updated_at,moderation_reason,sync_state,sync_until';
function setup(){return ready()&&process.env.REVIEW_SECRET?.length>=32;}
function response(res,status,body){res.setHeader?.('Cache-Control','no-store');res.setHeader?.('X-Content-Type-Options','nosniff');return res.status(status).json(body);}
function sameOrigin(req){const o=req.headers?.origin; if(!o)return false; const canonical=new URL(process.env.SITE_URL||'https://loglensai.com').origin;const allowed=new Set([canonical]);if(canonical==='https://loglensai.com')allowed.add('https://www.loglensai.com');if(process.env.VERCEL_URL)allowed.add('https://'+process.env.VERCEL_URL);if(process.env.VERCEL_ENV==='development'){allowed.add('http://localhost:3000');allowed.add('http://127.0.0.1:3000');}return allowed.has(o);}
module.exports={ready,setup,call,rpc,select,authUser,login,logout,hash,privacyKey,publicColumns,adminColumns,response,sameOrigin};
