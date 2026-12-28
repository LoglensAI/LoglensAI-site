'use strict';
const crypto=require('node:crypto');
const DB=require('../server/_review-db'),GH=require('../server/_review-github');
const MAX=256*1024;
async function raw(req){let size=0;const chunks=[];if(typeof req[Symbol.asyncIterator]==='function'){for await(const c of req){const b=Buffer.isBuffer(c)?c:Buffer.from(c);size+=b.length;if(size>MAX)throw new Error('too large');chunks.push(b);}if(size)return Buffer.concat(chunks);}if(Buffer.isBuffer(req.body))return req.body;if(typeof req.body==='string')return Buffer.from(req.body);throw new Error('raw body required');}
module.exports=async(req,res)=>{
 const out=(s,b)=>DB.response(res,s,b);if(req.method!=='POST')return out(405,{error:'method'});
 if(!DB.setup()||!process.env.GH_WEBHOOK_SECRET)return out(503,{error:'setup'});
 try{
  const bytes=await raw(req);if(bytes.length>MAX)return out(413,{error:'size'});
  const sig=String(req.headers['x-hub-signature-256']||''),expected='sha256='+crypto.createHmac('sha256',process.env.GH_WEBHOOK_SECRET).update(bytes).digest('hex');
  if(!/^sha256=[a-f0-9]{64}$/.test(sig)||sig.length!==expected.length||!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(expected)))return out(401,{error:'signature'});
  if(req.headers['x-github-event']==='ping')return out(200,{ok:true});
  if(req.headers['x-github-event']!=='issues')return out(200,{ok:true});
  const d=JSON.parse(bytes.toString('utf8'));if(d.repository?.full_name?.toLowerCase()!==GH.REPO.toLowerCase()||!d.issue)return out(403,{error:'repository'});
  if(!['opened','edited','labeled','unlabeled','closed','reopened','deleted'].includes(d.action))return out(200,{ok:true});
  if(d.action==='deleted')await GH.importIssue({...d.issue,updated_at:new Date().toISOString()},{deleted:true});
  else{
   // Fetch current authoritative issue state, rather than blindly applying stale delivery bodies.
   const token=await GH.appToken(),i=await GH.gh('/repos/'+GH.REPO+'/issues/'+d.issue.number,token);
   const edited=d.action==='edited'&&d.sender?.login===d.issue.user?.login&&i.updated_at===d.issue.updated_at;
   await GH.importIssue(i,{edited});
  }
  return out(200,{ok:true});
 }catch{console.error('review webhook failed');return out(502,{error:'service'});}
};
module.exports.config={api:{bodyParser:false}};
