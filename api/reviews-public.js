'use strict';
const DB=require('../server/_review-db');
module.exports=async(req,res)=>{
 const out=(s,b)=>DB.response(res,s,b);if(req.method!=='GET')return out(405,{error:'method'});
 if(!DB.ready())return out(503,{error:'setup'});
 // The public key can only SELECT the approved projection. No count header or aggregate.
 try{
   const page=Number(req.query?.page||0);if(!Number.isInteger(page)||page<0||page>1000)return out(400,{error:'page'});
   const rows=await DB.select('ll_review_public',{select:DB.publicColumns,order:'published_at.desc,id.desc',limit:'6',offset:String(page*5)},process.env.SUPABASE_PUBLISHABLE_KEY);
   return out(200,{reviews:rows.slice(0,5),hasMore:rows.length>5,page,config:{url:process.env.SUPABASE_URL,key:process.env.SUPABASE_PUBLISHABLE_KEY,turnstileSiteKey:process.env.TURNSTILE_SITE_KEY||''}});
 }catch{return out(502,{error:'service'});}
};
