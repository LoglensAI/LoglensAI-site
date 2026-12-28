'use strict';
const crypto=require('node:crypto');
const DB=require('./_review-db'),R=require('./_review');
const REPO=process.env.GH_REPO||'LoglensAI/LogLens-AI';
const hidden=new Set(['spam','off-topic','private-data','insult','duplicate','invalid']);
const ready=()=>Boolean(process.env.GH_APP_ID&&process.env.GH_APP_KEY);
function jwt(){
 const now=Math.floor(Date.now()/1000),enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
 const head=enc({alg:'RS256',typ:'JWT'})+'.'+enc({iat:now-60,exp:now+540,iss:String(process.env.GH_APP_ID)});
 return head+'.'+crypto.sign('RSA-SHA256',Buffer.from(head),process.env.GH_APP_KEY.replace(/\\n/g,'\n')).toString('base64url');
}
async function gh(path,token,method='GET',body){
 const r=await fetch('https://api.github.com'+path,{method,headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'LogLens Reviews',Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Object.assign(new Error('GitHub request failed'),{status:r.status});
 return r.status===204?null:r.json();
}
async function appToken(){
 const j=jwt(),inst=await gh('/repos/'+REPO+'/installation',j);
 return (await gh('/app/installations/'+inst.id+'/access_tokens',j,'POST',{repositories:[REPO.split('/')[1]],permissions:{issues:'write'}})).token;
}
const labels=i=>(i.labels||[]).map(l=>typeof l==='string'?l:l.name).filter(Boolean);
const marker=id=>'<!-- loglens-review:'+id+' -->';
const plain=s=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/([@#])/g,'$1\u200b').replace(/[\\`*_\[\]~]/g,'\\$&');
function issue(r){
 const who=[r.display_name,r.role,r.company].filter(Boolean).join(', ');
 const body=['### Your rating, 1 to 10',r.rating+' / 10','### What did you use it for, and how did it go?',plain(r.review_text),'### Who are you?',plain(who),'### Product version',plain(r.product_version),'### Usage',plain(r.usage),...(r.github_handle?['### GitHub profile (self-reported)',plain(r.github_handle)]:[]),...(r.parts.some(Boolean)?['### The parts, out of 5',R.PARTS.map(([,l],i)=>r.parts[i]?l+': '+r.parts[i]:'').filter(Boolean).join('\n')]:[]),...(r.public_reply?['### LogLens response',plain(r.public_reply)]:[]),'### How it came here',(r.verified_at?'Email address confirmed on loglensai.com. Email confirmation is not proof of product usage.':'Submitted on loglensai.com without email verification. Reviewer identity and product use are self-reported.'),marker(r.id)].join('\n\n');
 return {title:'Review: '+r.rating+' / 10',body,labels:['review','from-website','published']};
}
async function list(token,filter='review'){
 const all=[];
 for(let page=1;page<=20;page++){
   const a=await gh('/repos/'+REPO+'/issues?state=all&labels='+encodeURIComponent(filter)+'&per_page=100&page='+page,token);
   if(!Array.isArray(a))throw new Error('invalid list');
   all.push(...a.filter(i=>!i.pull_request));if(a.length<100)return all;
 }
 throw new Error('pagination limit reached');
}
async function sync(id){
 let row;let number=null;
 try{
   if(!ready())throw new Error('not configured');
   row=await DB.rpc('ll_review_claim',{p_id:id});if(!row)return {result:'not-pending'};
   number=row.github_issue;
   const token=await appToken();
   if(row.source==='website'){
     if(!number){
       const matches=(await list(token,'review')).filter(i=>String(i.body||'').includes(marker(row.id)));
       if(matches.length>1)throw new Error('duplicate mirror requires manual cleanup');
       number=matches[0]?.number||null;
     }
     if(row.status==='approved'){
       const payload=issue(row);
       const result=number?await gh('/repos/'+REPO+'/issues/'+number,token,'PATCH',payload):await gh('/repos/'+REPO+'/issues',token,'POST',payload);
       number=result.number;
     }else if(number){
       // Withdraw from the official list and replace the visible body. GitHub revision histories/copies may retain old text.
       await gh('/repos/'+REPO+'/issues/'+number,token,'PATCH',{title:'Review withdrawn',body:'This review is no longer listed. '+marker(row.id),labels:['review','from-website','invalid'],state:'closed'});
     }
   }else if(number){
     const i=await gh('/repos/'+REPO+'/issues/'+number,token);
     const keep=labels(i).filter(l=>l!=='published'&&!hidden.has(l));
     if(row.status==='approved')keep.push('published');else keep.push('invalid');
     await gh('/repos/'+REPO+'/issues/'+number,token,'PATCH',{labels:[...new Set(keep)]});
   }
   await DB.rpc('ll_review_finish',{p_id:id,p_claim:row.sync_claim,p_success:true,p_issue:number});
   return {result:'synced'};
 }catch{
   if(row)try{await DB.rpc('ll_review_finish',{p_id:id,p_claim:row.sync_claim,p_success:false,p_issue:number});}catch{}
   console.error('GitHub review sync failed');return {result:'failed'};
 }
}
const section=(body,name)=>{const s=('\n'+String(body||'').replace(/\r/g,'')).split(/\n### /).find(x=>x.startsWith(name));return s?s.slice(s.indexOf('\n')).trim().replace(/^_No response_$/,''):'';};
function parseNative(i){
 const l=labels(i),n=section(i.body,'Your rating').match(/^\s*(10|[1-9])(?:\s*\/\s*10)?\s*$/);
 const text=R.MANY(section(i.body,'What did you use it for'),1500),name=R.ONE(section(i.body,'Who are you')||i.user?.login,200);
 const github=!l.includes('from-website')&&R.handle(i.user?.login||'')?i.user.login:'';const version=R.ONE(section(i.body,'Product version'),64)||'Not specified';
 if(!n||text.length<40||!name||[text,name,version].some(R.privateText))return null;
 return {rating:Number(n[1]),parts:[0,0,0,0],text,name,role:'',company:'',version,usage:'not-specified',github};
}
async function importIssue(i,{deleted=false,edited=false}={}){
 if(!Number.isSafeInteger(i.number)||i.number<=0||i.pull_request)return false;
 const l=labels(i);if(/<!-- loglens-review:/.test(i.body||''))return false;
 const candidate=!deleted&&String(i.state||'').toLowerCase()!=='closed'&&l.includes('review')?parseNative(i):null;
 let status=!candidate||l.some(x=>hidden.has(x))?'rejected':l.includes('published')&&!edited?'approved':'pending';
 return DB.rpc('ll_review_import',{p_issue:i.number,p_updated:i.updated_at||new Date().toISOString(),p_review:candidate,p_status:status});
}
async function reconcile(){
 const token=await appToken(),all=await list(token);
 for(const i of all)await importIssue(i);
 // Recheck imported issues that have lost the review label or been deleted. A complete list is required before removal.
 const nums=new Set(all.map(i=>i.number));
 const existing=await DB.select('ll_review_records',{select:'github_issue',source:'eq.github',limit:'2000'});
 for(const row of existing)if(row.github_issue&&!nums.has(row.github_issue)){
   try{await importIssue(await gh('/repos/'+REPO+'/issues/'+row.github_issue,token));}
   catch(e){if(e.status===404)await importIssue({number:row.github_issue,labels:[],updated_at:new Date().toISOString()},{deleted:true});else throw e;}
 }
 return true;
}
module.exports={ready,appToken,gh,list,issue,sync,reconcile,importIssue,parseNative,marker,REPO};
