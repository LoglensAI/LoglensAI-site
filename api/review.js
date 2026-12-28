'use strict';
const {sendTo,readJson,clientIp,esc,reviewMailReady,mailFailure}=require('../server/_mail');
const R=require('../server/_review'),DB=require('../server/_review-db');
module.exports=async(req,res)=>{
 const out=(s,b)=>DB.response(res,s,b);
 if(req.method!=='POST')return out(405,{error:'method'});
 let b;try{b=await readJson(req);}catch{return out(400,{error:'json'});}
 if(b.website)return out(200,{ok:true});
 if(!DB.setup()||!reviewMailReady()||!process.env.TURNSTILE_SECRET_KEY)return out(503,{error:'setup'});
 const email=R.email(b);if(!email)return out(400,{error:'email'});
 const {review,error}=R.read(b);if(error)return out(400,{error});
 let reserved,stage='captcha';
 try{
   if(!await R.captcha(b.turnstileToken))return out(400,{error:'captcha'});
   stage='database';
   const secret=R.token(), hash=R.tokenHash(secret);
   reserved=await DB.rpc('ll_review_reserve',{p_key:DB.privacyKey('email:'+email),p_token:hash,p_ip:DB.privacyKey('ip:'+clientIp(req)),p_review:review});
   if(reserved.result==='rate')return out(429,{error:'rate'});
   // Do not disclose whether the email already has a verified review.
   if(reserved.result!=='send')return out(200,{ok:true});
   stage=process.env.BREVO_API_KEY?'brevo-https':'smtp';
   const link=R.site()+'/reviews/confirm#t='+secret;
   await sendTo({to:email,subject:'Confirm your LogLens AI review',text:'Open this link within seven days and explicitly confirm your review for moderation. Nothing is public before approval.\n\n'+link+'\n\nIf this was not you, ignore this email.',html:'<p>Confirm your LogLens AI review for moderation. Nothing is public before approval.</p><p><a href="'+esc(link)+'">Review and confirm</a></p><p>This link expires in seven days. If this was not you, ignore this email.</p>'});
   return out(200,{ok:true});
 }catch(error){
   // Keep the public response generic and log only allowlisted metadata.
   console.error('review submission failed',JSON.stringify({stage,...mailFailure(error)}));return out(502,{error:'service'});
 }
};
