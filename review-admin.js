/* Admin-only UI; authorization lives in /api/review-admin, never in the client. */
(()=>{
 const $=id=>document.getElementById(id),login=$('rv-admin-login'),panel=$('rv-admin-panel'),status=$('rv-admin-status'),list=$('rv-admin-list'),next=$('rv-admin-next');
 if(!login||!panel)return;
 let page=0,filter='pending',busy=false;
 const say=t=>status.textContent=t;
 const make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
 const request=async(body,query='')=>{const r=await fetch('/api/review-admin'+query,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000)});let d;try{d=await r.json();}catch{d={error:'service'};}return {status:r.status,data:d};};
 function loggedOut(){login.hidden=false;panel.hidden=true;list.replaceChildren();}
 const btn=(label,fn,secondary=false)=>{const b=make('button',label,secondary?'rv-btn secondary':'rv-btn');b.type='button';b.addEventListener('click',fn);return b;};
 function render(row){
  const card=make('article',undefined,'rv-card');
  card.append(make('h2',row.display_name+' · '+row.rating+'/10'),make('p',[row.role,row.company,row.product_version,row.usage==='not-specified'?'':row.usage].filter(Boolean).join(' · '),'rv-muted'),make('p',row.source==='website'?(row.verified_at?'Email confirmed':'Email not verified (not required)'):'GitHub account: '+row.github_handle,'rv-muted'),make('p',row.review_text,'rv-text'),make('p','Status: '+row.status+' · GitHub sync: '+row.sync_state,'rv-muted'));
  if(row.github_issue){const a=make('a','Open GitHub issue');a.href='https://github.com/LoglensAI/LogLens-AI/issues/'+Number(row.github_issue);a.target='_blank';a.rel='noopener';card.append(a);}
  if(row.moderation_reason)card.append(make('p','Moderation note: '+row.moderation_reason,'rv-muted'));
  if(row.public_reply)card.append(make('p','Public response: '+row.public_reply,'rv-text'));
  const reason=make('textarea');reason.placeholder='Moderation reason (required to reject or mark test)';reason.maxLength=500;reason.rows=2;reason.setAttribute('aria-label','Moderation reason');
  const actions=make('div',undefined,'rv-actions');
  if(row.status!=='test'){
   if(row.status!=='approved')actions.append(btn('Approve',()=>act({action:'approve',id:row.id},'Approval publishes this review and mirrors it to GitHub. Continue?')));
   if(row.status!=='rejected')actions.append(btn('Reject / remove',()=>{if(reason.value.trim().length<3){say('Enter a moderation reason first.');reason.focus();return;}act({action:'reject',id:row.id,reason:reason.value},'Remove this review from public listings?');},true));
   if(row.source==='website'&&!row.github_issue&&row.status!=='approved')actions.append(btn('Mark as test',()=>{if(reason.value.trim().length<3){say('Enter a test reason first.');return;}act({action:'test',id:row.id,reason:reason.value},'Mark as private test? It can never be published.');},true));
   if(row.sync_state==='failed'||row.sync_state==='pending'||row.sync_state==='busy')actions.append(btn('Retry GitHub sync',()=>act({action:'retry-sync',id:row.id}),true));
   if(row.status==='approved'){const reply=make('textarea');reply.placeholder='Public response';reply.maxLength=1000;reply.value=row.public_reply||'';reply.setAttribute('aria-label','Public response');card.append(reply,btn('Save response',()=>act({action:'reply',id:row.id,reply:reply.value}),true));}
   card.append(reason,actions);
  }
  return card;
 }
 async function load(){try{const r=await request(null,'?status='+encodeURIComponent(filter)+'&page='+page);if(r.status===401){loggedOut();return;}if(r.status!==200){say('Review management is unavailable. Check deployment configuration.');return;}
  login.hidden=true;panel.hidden=false;list.replaceChildren(...r.data.reviews.map(render));if(!r.data.reviews.length)list.append(make('p','No reviews in this view.'));next.hidden=!r.data.hasMore;$('rv-admin-prev').hidden=page===0;
 }catch{say('Connection failed. Please retry.');}}
 async function act(body,confirmText){if(busy)return;if(confirmText&&!window.confirm(confirmText))return;busy=true;say('Working…');try{const r=await request(body);if(r.status===401){loggedOut();say('Session expired. Sign in again.');return;}if(r.status!==200){say('Action could not complete: '+(r.data.error||'service error'));return;}say(r.data.sync==='failed'?'Saved in Supabase. GitHub sync failed; retry from this dashboard.':r.data.sync==='not-pending'?'No synchronization is pending.':'Saved.');await load();}catch{say('Request interrupted. Refresh to check the saved state before retrying.');}finally{busy=false;}}
 login.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;say('Signing in…');const password=$('rv-admin-password');try{const r=await request({action:'login',email:$('rv-admin-email').value,password:password.value});password.value='';if(r.status!==200){say(r.status===429?'Too many attempts. Try later.':'Sign-in failed. Check your admin credentials and email confirmation.');return;}say('Signed in.');await load();}catch{say('Unable to sign in.');}finally{password.value='';busy=false;}});
 $('rv-admin-filter').addEventListener('change',e=>{filter=e.target.value;page=0;void load();});
 $('rv-admin-refresh').addEventListener('click',()=>load());
 $('rv-admin-import').addEventListener('click',()=>act({action:'import-github'}));
 $('rv-admin-logout').addEventListener('click',async()=>{try{await request({action:'logout'});loggedOut();say('Signed out.');}catch{say('Unable to sign out; close this browser or retry.');}});
 next.addEventListener('click',()=>{page++;void load();});$('rv-admin-prev').addEventListener('click',()=>{page=Math.max(0,page-1);void load();});
 void load();
})();
