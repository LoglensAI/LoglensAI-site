'use strict';
const {readJson,clientIp,sendTo,mailFailure}=require('../server/_mail');
const R=require('../server/_review'),DB=require('../server/_review-db');
module.exports=async(req,res)=>{
 const out=(s,b)=>DB.response(res,s,b);
 if(req.method!=='POST')return out(405,{error:'method'});
 let b;try{b=await readJson(req);}catch{return out(400,{error:'json'});}
 if(!DB.setup())return out(503,{error:'setup'});
 const hash=R.tokenHash(b.token);if(!hash)return out(400,{error:'link'});
 try{
   if(!await DB.rpc('ll_review_throttle',{p_bucket:'confirm:'+DB.privacyKey(clientIp(req)),p_limit:30,p_seconds:3600}))return out(429,{error:'rate'});
   const r=await DB.rpc('ll_review_confirm',{p_token:hash,p_preview:b.only==='show'});
   if(r.result==='link'||r.result==='expired')return out(r.result==='expired'?410:400,{error:r.result});
   if(r.result==='show')return out(200,{rating:r.rating,text:r.text,who:r.who,already:r.already});
   if(r.result==='pending'){
     try{await sendTo({to:process.env.MAIL_TO||'paras@loglensai.com',subject:'LogLens AI review awaiting moderation',text:'A verified review is awaiting moderation. Sign in to '+R.site()+'/reviews/admin'});}catch(error){console.error('review notification failed',JSON.stringify({stage:process.env.BREVO_API_KEY?'brevo-https':'smtp',...mailFailure(error)}));}
   }
   return out(200,{ok:true,already:r.result==='already'});
 }catch{console.error('review confirmation failed');return out(502,{error:'service'});}
};
