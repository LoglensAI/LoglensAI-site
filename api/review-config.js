'use strict';
const DB=require('../server/_review-db');
module.exports=(req,res)=>{
 if(req.method!=='GET')return DB.response(res,405,{error:'method'});
 if(!process.env.TURNSTILE_SITE_KEY)return DB.response(res,503,{error:'setup'});
 return DB.response(res,200,{turnstileSiteKey:process.env.TURNSTILE_SITE_KEY});
};
