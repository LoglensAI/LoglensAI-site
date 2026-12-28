'use strict';
const {readJson,clientIp}=require('../server/_mail');
const R=require('../server/_review'),DB=require('../server/_review-db'),GH=require('../server/_review-github');
module.exports=async(req,res)=>{
 const out=(s,b)=>DB.response(res,s,b);
 if(req.method!=='POST')return out(405,{error:'method'});
 let b;try{b=await readJson(req);}catch{return out(400,{error:'json'});}
 if(!b||typeof b!=='object'||Array.isArray(b))return out(400,{error:'json'});
 if(b.website)return out(200,{ok:true});
 if(!DB.setup()||!process.env.TURNSTILE_SECRET_KEY)return out(503,{error:'setup'});
 const email=R.email(b);if(!email)return out(400,{error:'email'});
 const {review,error}=R.read(b);if(error)return out(400,{error});
 // Older cached forms promised private moderation. Require the new explicit consent.
 if(b.publishImmediately!==true)return out(400,{error:'consent'});
 let stage='captcha',submitted;
 try{
   if(!await R.captcha(b.turnstileToken))return out(400,{error:'captcha'});
   stage='database';
   submitted=await DB.rpc('ll_review_submit',{p_key:DB.privacyKey('email:'+email),p_ip:DB.privacyKey('ip:'+clientIp(req)),p_review:review});
   if(submitted.result==='rate')return out(429,{error:'rate'});
   if(!['published','unchanged'].includes(submitted.result))throw Error('Unexpected review result');
 }catch(error){
   console.error('review submission failed',JSON.stringify({stage,status:Number.isInteger(error?.status)?error.status:undefined,code:typeof error?.code==='string'&&/^[A-Z0-9_]{1,20}$/.test(error.code)?error.code:undefined}));return out(502,{error:'service'});
 }
 // The public projection is already committed. GitHub delivery is retryable and must not undo publication.
 if(submitted.result==='published')try{await GH.sync(submitted.id);}catch{console.error('GitHub review sync failed');}
 // Identical response for duplicates to avoid leaking review/email existence.
 return out(200,{ok:true});
};
