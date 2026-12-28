'use strict';
const crypto=require('node:crypto');
const DB=require('./_review-db');
const {validEmail}=require('./_mail');
const PARTS=[['setup','Ease of setup'],['detection','Detection quality'],['docs','Documentation'],['value','Value']];
const ONE=(s,n)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
const MANY=(s,n)=>typeof s==='string'?s.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,n):'';
const privateText=s=>/https?:|www\.|\/\/|\]\(|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(s);
const handle=s=>/^([a-z\d]|[a-z\d](?:[a-z\d-]{0,37}[a-z\d]))$/i.test(s)&&!s.includes('--');
const usageSet=new Set(['not-specified','evaluation','development','staging','production']);
function read(b){
 if(!b||typeof b!=='object'||Array.isArray(b))return {error:'json'};
 if(['name','role','company','text','version','github','email','usage'].some(k=>b[k]!==undefined&&typeof b[k]!=='string'))return {error:'fields'};
 const c=b.categories||{};
 if(typeof c!=='object'||Array.isArray(c))return {error:'rating'};
 const rating=Number(b.rating),parts=PARTS.map(([k])=>c[k]===undefined?0:Number(c[k]));
 const r={rating,parts,text:MANY(b.text,1500),name:ONE(b.name,80),role:ONE(b.role,80),company:ONE(b.company,80),version:ONE(b.version,64),usage:ONE(b.usage,32)||'not-specified',github:ONE(b.github,39)};
 if(!Number.isInteger(rating)||rating<1||rating>10||parts.some(n=>!Number.isInteger(n)||n<0||n>5))return {error:'rating'};
 if(r.text.length<40)return {error:'short'};
 if(!r.name)return {error:'name'};
 if(!r.version)return {error:'version'};
 if(!usageSet.has(r.usage)||r.github&&!handle(r.github))return {error:'fields'};
 if(b.consent!==true)return {error:'consent'};
 if([r.text,r.name,r.role,r.company,r.version].some(privateText))return {error:'links'};
 return {review:r};
}
function email(b){const v=typeof b?.email==='string'?b.email.trim().toLowerCase():'';return validEmail(v)?v:null;}
function token(){return crypto.randomBytes(32).toString('base64url');}
function tokenHash(t){return typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t)?DB.hash(t):null;}
function site(){return (process.env.SITE_URL||'https://loglensai.com').replace(/\/$/,'');}
async function captcha(value){
 if(typeof value!=='string'||!value||value.length>2048||!process.env.TURNSTILE_SECRET_KEY)return false;
 const r=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:process.env.TURNSTILE_SECRET_KEY,response:value}),signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw new Error('Turnstile unavailable');
 const d=await r.json();
 const hosts=new Set(['loglensai.com','www.loglensai.com',new URL(site()).hostname]);
 if(process.env.VERCEL_URL)hosts.add(process.env.VERCEL_URL);
 return d.success===true&&d.action==='review'&&hosts.has(d.hostname);
}
module.exports={read,email,token,tokenHash,site,captcha,PARTS,ONE,MANY,privateText,handle};
