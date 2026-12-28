'use strict';
const DB=require('../server/_review-db');

function diag(stage,error){
 // Only bounded, non-sensitive diagnostic fields reach Vercel logs.
 console.error('review listing failed',JSON.stringify({stage,status:Number.isInteger(error?.status)?error.status:undefined,code:typeof error?.code==='string'&&/^[A-Z0-9_]{1,20}$/.test(error.code)?error.code:undefined,timeout:error?.name==='TimeoutError'||error?.name==='AbortError'||undefined}));
}
module.exports=async(req,res)=>{
 const out=(s,b)=>DB.response(res,s,b);
 if(req.method!=='GET')return out(405,{error:'method'});
 const raw=req.query?.page??'0';
 if(typeof raw!=='string'&&typeof raw!=='number'||!/^\d{1,4}$/.test(String(raw)))return out(400,{error:'page'});
 const page=Number(raw);if(page>1000)return out(400,{error:'page'});
 // Public SELECT is independent of SMTP, Turnstile and the server secret.
 if(!DB.publicReady()){diag('configuration',{code:'CONFIG'});return out(503,{error:'setup'});}
 const key=DB.publicKey();
 const query={order:'published_at.desc,id.desc',limit:'6',offset:String(page*5)};
 let rows;
 try{
   try{
     rows=await DB.select('ll_review_public',{...query,select:DB.publicColumns},key);
   }catch(error){
     // Deployment and schema upgrades can occur in either order. The old
     // projection is still safe to read, but it has no verification flag.
     if(!error.missingEmail)throw error;
     diag('legacy-projection',error);
     rows=await DB.select('ll_review_public',{...query,select:DB.legacyPublicColumns},key);
     if(Array.isArray(rows))rows=rows.map(r=>({...r,email_verified:null}));
   }
   if(!Array.isArray(rows)||rows.length>6||rows.some(r=>!r||typeof r.id!=='string'))throw Object.assign(Error('Invalid public projection'),{code:'INVALID_RESPONSE'});
   // Only allow explicitly public fields across the API boundary.
   const fields=DB.publicColumns.split(',');
   const reviews=rows.slice(0,5).map(r=>Object.fromEntries(fields.filter(k=>Object.hasOwn(r,k)).map(k=>[k,r[k]])));
   return out(200,{reviews,hasMore:rows.length>5,page,config:{url:DB.origin(),key}});
 }catch(error){diag('public-select',error);return out(502,{error:'service'});}
};
