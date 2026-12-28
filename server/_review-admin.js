'use strict';
const DB=require('./_review-db');
const ADMIN_EMAIL=(process.env.REVIEW_ADMIN_EMAIL||'paras@loglensai.com').toLowerCase();
const ADMIN_ID=process.env.REVIEW_ADMIN_UID||'c6712a6d-eb46-4edc-9332-4ee16e3ff472';
const COOKIE='__Host-ll_review_admin';
const cookieToken=req=>String(req.headers?.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
const isAdmin=u=>Boolean(u&&u.id===ADMIN_ID&&u.email?.toLowerCase()===ADMIN_EMAIL&&u.email_confirmed_at);
async function authenticate(req){const token=cookieToken(req);if(!token||token.length>6000)return null;try{const u=await DB.authUser(token);return isAdmin(u)?u:null;}catch{return null;}}
function setCookie(res,token,seconds){res.setHeader('Set-Cookie',COOKIE+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+Math.max(0,Math.min(1800,Number(seconds)||0)));}
module.exports={ADMIN_EMAIL,ADMIN_ID,COOKIE,cookieToken,isAdmin,authenticate,setCookie};
