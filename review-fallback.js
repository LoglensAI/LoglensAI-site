/* Accessible fallback when the interactive 3D runtime is not ready. */
(()=>{
 const form=document.getElementById('ll-fallback-review'),start=Date.now();
 const post=async(url,body)=>{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return {status:r.status,data:await r.json()};};
 const say=(el,t)=>{if(el)el.textContent=t;};
 const errs={setup:'Review service is not configured yet.',rate:'Too many attempts. Please try again later.',expired:'This link expired. Please write another review.',link:'Invalid confirmation link.',short:'Please write at least 40 characters.',links:'Please remove links and email addresses from the review.',captcha:'Complete human verification and try again.',version:'Enter the LogLens version you used.'};
 let captcha='',C,dispose,live;
 if(form){
  const widget=document.getElementById('ll-fallback-captcha'),status=document.getElementById('ll-review-status');
  import('/review-client.js').then(m=>{C=m;if(!form.isConnected)return;dispose=C.mountCaptcha(widget,t=>captcha=t,msg=>say(status,msg));const wall=document.getElementById('ll-fallback-wall');const prev=document.getElementById('ll-fallback-prev'),next=document.getElementById('ll-fallback-next'),pagination=document.getElementById('ll-fallback-pagination'),pageLabel=document.getElementById('ll-fallback-page'),wallStatus=document.getElementById('ll-fallback-wall-status'),retry=document.getElementById('ll-fallback-retry');if(wall){live=C.watchReviews((rows,hasMore,page)=>{if(!wall.isConnected){live.stop();return;}wall.replaceChildren();for(const raw of rows){const r=C.viewReview(raw),a=document.createElement('article');a.className='rv-card';for(const [tag,value] of [['h3',r.rating+'/10 · '+r.who],['p',r.text],['p',r.check+' · '+r.date],['p',r.details],['p',r.reply?'LogLens response: '+r.reply:'']]){if(!value)continue;const n=document.createElement(tag);n.textContent=value;a.append(n);}if(r.url){const link=document.createElement('a');link.href=r.url;link.textContent='View on GitHub';a.append(link);}wall.append(a);}say(wallStatus,rows.length?'':'No published reviews yet.');retry.hidden=true;prev.disabled=page===0;next.disabled=!hasMore;pagination.hidden=page===0&&!hasMore;say(pageLabel,'Page '+(page+1));},msg=>{say(wallStatus,msg);retry.hidden=false;});prev.addEventListener('click',()=>live.previous());next.addEventListener('click',()=>live.next());retry.addEventListener('click',()=>live.refresh());}
   const obs=new MutationObserver(()=>{if(!form.isConnected){dispose?.();live?.stop();obs.disconnect();}});obs.observe(document.body,{childList:true,subtree:true});
  }).catch(()=>say(status,'Review module could not load.'));
  form.addEventListener('submit',async ev=>{
   ev.preventDefault();const b=Object.fromEntries(new FormData(form));b.consent=b.consent==='on';b.publishImmediately=true;b.rating=Number(b.rating);b.elapsedMs=Date.now()-start;b.turnstileToken=captcha;
   if(!captcha){say(status,'Complete human verification first.');return;}
   const btn=form.querySelector('button[type=submit]');btn.disabled=true;say(status,'Submitting review…');
   try{const r=await post('/api/review',b);say(status,r.status===200?'If this was a new submission, your review is now public. No email confirmation needed.':(errs[r.data.error]||'Unable to submit the review. Try again.'));if(r.status===200)live?.refresh();}
   catch{say(status,'Network error. Please try again.');}finally{C?.resetCaptcha(widget);btn.disabled=false;}
  });
 }
 const btn=document.getElementById('ll-confirm-publish');if(!btn)return;
 const status=document.getElementById('ll-confirm-status'),preview=document.getElementById('ll-confirm-preview'),token=new URLSearchParams(location.hash.slice(1)).get('t');
 if(!token){say(status,'Open the link from your verification email.');return;}
 post('/api/review-confirm',{token,only:'show'}).then(r=>{
  if(r.status!==200){say(status,errs[r.data.error]||'Unable to preview the review.');return;}
  if(r.data.already){say(status,'Your review has already been submitted.');return;}
  say(status,'Read your review and confirm to submit it for moderation.');preview.hidden=false;preview.textContent=r.data.rating+'/10 · '+r.data.who+'\n\n'+r.data.text;btn.hidden=false;
 }).catch(()=>say(status,'Unable to preview the review. Please reload.'));
 btn.addEventListener('click',async()=>{btn.disabled=true;say(status,'Confirming…');try{const r=await post('/api/review-confirm',{token});if(r.status!==200){say(status,errs[r.data.error]||'Confirmation failed. Try again.');btn.disabled=false;return;}btn.hidden=true;history.replaceState(null,'',location.pathname);say(status,r.data.already?'Your review is already submitted.':'Review submitted for moderation. Nothing is public until approved.');}catch{say(status,'Network error. Try again.');btn.disabled=false;}});
})();
