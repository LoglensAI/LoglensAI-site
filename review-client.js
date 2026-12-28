/* Shared review UI utilities. Public keys only; private data is never loaded by this module. */
const requests={};
function script(src,key){
 if(requests[key])return requests[key];
 return requests[key]=new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.src=src;s.async=true;s.onload=resolve;s.onerror=()=>{delete requests[key];s.remove();reject(Error('Script unavailable'));};document.head.append(s);
 });
}
let config;
async function configGet(){
 if(!config)config=fetch('/api/review-config',{cache:'no-store',signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error('Review service unavailable');return r.json();}).catch(e=>{config=null;throw e;});
 return config;
}
const widgets=new WeakMap();
export function mountCaptcha(el,onToken,onError=()=>{}){
 if(!el)return ()=>{};
 if(widgets.has(el))return widgets.get(el).dispose;
 let id=null,dead=false;
 const dispose=()=>{dead=true;if(id!==null&&window.turnstile)window.turnstile.remove(id);widgets.delete(el);};
 widgets.set(el,{dispose,reset:()=>{onToken('');if(id!==null&&window.turnstile)window.turnstile.reset(id);}});
 Promise.all([configGet(),window.turnstile?Promise.resolve():script('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit','turnstile')]).then(([c])=>{
  if(dead||!el.isConnected)return;
  if(!window.turnstile||!c.turnstileSiteKey)throw Error('Verification unavailable');
  id=window.turnstile.render(el,{sitekey:c.turnstileSiteKey,action:'review',theme:'auto',callback:t=>onToken(t),'expired-callback':()=>onToken(''),'error-callback':()=>{onToken('');onError('Human verification could not load. Please retry.');},'timeout-callback':()=>onToken('')});
 }).catch(()=>{if(!dead)onError('Human verification could not load. Check your connection and reload.');});
 return dispose;
}
export function resetCaptcha(el){widgets.get(el)?.reset();}
export function watchReviews(onRows,onError=()=>{}){
 let stopped=false,inflight=false,queued=false,client=null,channel=null,displayed=0,wanted=0,hasMore=false,timer,subscription=false;
 const pull=async()=>{
  if(stopped||document.hidden)return;
  if(inflight){queued=true;return;}
  inflight=true;const page=wanted;
  try{
   const r=await fetch('/api/reviews-public?page='+page,{cache:'no-store',signal:AbortSignal.timeout(12000)});
   if(!r.ok)throw Error('Reviews temporarily unavailable');
   const d=await r.json();if(!Array.isArray(d.reviews)||d.reviews.length>5)throw Error('Invalid review list');
   if(stopped||wanted!==page)return;
   // If all reviews on a later page were withdrawn, return to the first page automatically.
   if(page>0&&!d.reviews.length){wanted=0;queued=true;return;}
   displayed=page;hasMore=d.hasMore===true&&page<1000;
   onRows([...new Map(d.reviews.map(r=>[r.id,r])).values()],hasMore,displayed);
   const conf=d.config;
   // Realtime is an optimization; bounded polling and focus refresh also cover reconnects/deletes.
   if(conf?.url&&conf?.key&&!subscription){
    subscription=true;
    script('/vendor/supabase.js','supabase').then(()=>{
      if(stopped)return;
      client=window.supabase.createClient(conf.url,conf.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
      channel=client.channel('loglens-approved-reviews').on('postgres_changes',{event:'*',schema:'public',table:'ll_review_public'},()=>pull()).subscribe();
    }).catch(()=>{subscription=false;});
   }
  }catch{if(!stopped&&wanted===page){wanted=displayed;onError('Reviews are temporarily unavailable. Please try again shortly.');}}finally{inflight=false;if(queued&&!stopped){queued=false;void pull();}}
 };
 const focus=()=>pull();
 const stop=()=>{stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',focus);if(client&&channel)client.removeChannel(channel);};
 const go=page=>{if(stopped||page<0||page>1000||page===wanted)return;wanted=page;void pull();};
 timer=setInterval(pull,20000);document.addEventListener('visibilitychange',focus);void pull();
 return {stop,next:()=>{if(hasMore)go(displayed+1);},previous:()=>go(displayed-1),refresh:pull};
}
const repo='https://github.com/LoglensAI/LogLens-AI/issues/';
export function viewReview(r){
 const who=[r.display_name,r.role,r.company].filter(Boolean).join(' · ');
 const check=r.source==='website'?(r.email_verified===true?'Email confirmed':r.email_verified===false?'Website submission · email not verified':'Website submission · email verification unknown'):r.github_handle?'GitHub account':'Imported repository review';
 const info=[r.product_version&&r.product_version!=='Not specified'?'Version '+r.product_version:'',r.usage!=='not-specified'?r.usage:''].filter(Boolean).join(' · ');
 return {id:r.id,rating:r.rating,text:r.review_text,who,check,date:String(r.published_at||'').slice(0,10),details:info,reply:r.public_reply||'',url:Number.isSafeInteger(Number(r.github_issue))&&Number(r.github_issue)>0?repo+Number(r.github_issue):'',link:'View on GitHub'};
}
