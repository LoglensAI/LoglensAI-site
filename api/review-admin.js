'use strict';
const {readJson,clientIp}=require('../server/_mail');
const DB=require('../server/_review-db'),A=require('../server/_review-admin'),GH=require('../server/_review-github'),R=require('../server/_review');
const validId=s=>typeof s==='string'&&/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(s);
module.exports=async(req,res)=>{
 const out=(s,b)=>DB.response(res,s,b);if(!DB.setup())return out(503,{error:'setup'});
 if(!['GET','POST'].includes(req.method))return out(405,{error:'method'});
 let b={};if(req.method==='POST'){if(!DB.sameOrigin(req))return out(403,{error:'origin'});try{b=await readJson(req);}catch{return out(400,{error:'json'});}}
 try{
  if(b.action==='login'){
   const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';const password=b.password;
   if(!await DB.rpc('ll_review_throttle',{p_bucket:'admin:'+DB.privacyKey(clientIp(req)),p_limit:10,p_seconds:3600}))return out(429,{error:'rate'});
   if(email!==A.ADMIN_EMAIL||typeof password!=='string'||password.length<1||password.length>256)return out(401,{error:'credentials'});
   try{const auth=await DB.login(email,password);if(!A.isAdmin(auth.user)||!auth.access_token)return out(401,{error:'credentials'});A.setCookie(res,auth.access_token,auth.expires_in);return out(200,{ok:true});}catch{return out(401,{error:'credentials'});}
  }
  if(b.action==='logout'){try{const token=A.cookieToken(req);if(token)await DB.logout(token);}catch{}A.setCookie(res,'',0);return out(200,{ok:true});}
  const user=await A.authenticate(req);if(!user)return out(401,{error:'auth'});
  if(req.method==='GET'){
   const status=String(req.query?.status||'pending'),page=Number(req.query?.page||0);
   if(!['pending','approved','rejected','test'].includes(status)||!Number.isInteger(page)||page<0||page>1000)return out(400,{error:'fields'});
   const rows=await DB.select('ll_review_records',{select:DB.adminColumns,status:'eq.'+status,order:'created_at.desc,id.desc',limit:'51',offset:String(page*50)});
   return out(200,{reviews:rows.slice(0,50),hasMore:rows.length>50,email:user.email});
  }
  if(b.action==='import-github'){await GH.reconcile();return out(200,{ok:true});}
  if(!validId(b.id))return out(400,{error:'id'});
  if(b.action==='retry-sync'){const r=await GH.sync(b.id);return out(200,{ok:r.result==='synced',sync:r.result});}
  if(!['approve','reject','test','reply'].includes(b.action))return out(400,{error:'action'});
  const reason=R.MANY(b.reason,500),reply=R.MANY(b.reply,1000);
  if(R.privateText(reply))return out(400,{error:'reply'});
  const decision=await DB.rpc('ll_review_moderate',{p_id:b.id,p_actor:user.id,p_action:b.action,p_reason:reason,p_reply:reply});
  if(decision.result!=='ok')return out(409,{error:decision.result});
  const sync=b.action==='test'?{result:'none'}:await GH.sync(b.id);
  return out(200,{ok:true,sync:sync.result});
 }catch{console.error('review admin operation failed');return out(502,{error:'service'});}
};
