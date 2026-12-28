/* Progressive enhancement: keep the server-delivered page until the original interactive page has rendered. */
(() => {
  const fallback = document.getElementById('ll-static');
  if (!fallback) return;
  let routeMeta;
  let lastPath=location.pathname.replace(/\/$/,'')||'/';
  const meta=(attr,name,value)=>{const node=document.head.querySelector('meta['+attr+'="'+name+'"]');if(node)node.content=value;};
  const refresh=async()=>{
    const path=location.pathname.replace(/\/$/,'')||'/';
    if(path===lastPath)return;
    lastPath=path;
    try{
      routeMeta ||= await fetch('/route-metadata.json').then(r=>{if(!r.ok)throw Error('metadata');return r.json();});
      if((location.pathname.replace(/\/$/,'')||'/')!==path)return;
      const d=routeMeta[path]; if(!d)return;
      const canon=document.head.querySelector('link[rel=canonical]');
      if(canon)canon.href=d.canonical;
      document.title=d.title;
      meta('name','description',d.desc);meta('name','robots',d.noindex?'noindex, nofollow':'index, follow, max-image-preview:large');
      for(const [k,v] of Object.entries({title:d.title,description:d.desc,url:d.canonical,image:d.og}))meta('property','og:'+k,v);
      for(const [k,v] of Object.entries({title:d.title,description:d.desc,image:d.og}))meta('name','twitter:'+k,v);
      const ld=document.getElementById('ll-route-jsonld');
      if(ld)ld.textContent=JSON.stringify(d.ld);
    }catch(_){}
  };
  const origPush=history.pushState,origReplace=history.replaceState;
  history.pushState=function(...args){const ret=origPush.apply(this,args);void refresh();return ret;};
  history.replaceState=function(...args){const ret=origReplace.apply(this,args);void refresh();return ret;};
  window.addEventListener('popstate',refresh);
  const ready=()=>{
    const root=document.getElementById('dc-root');if(!root)return;
    if(root.querySelector('.sc-logic-error,.sc-placeholder-error'))return;
    const heading=root.querySelector('main h1, main h2');
    if(!heading||!heading.textContent.trim()||heading.closest('[aria-hidden=true]'))return;
    // Wait for actual route content, never replace fallback with shell/skeleton only.
    if(root.querySelector('main').textContent.trim().length<70)return;
    if(fallback.contains(document.activeElement) && document.activeElement.closest('form, #ll-fallback-confirm')) { observer.disconnect(); return; }
    fallback.remove();observer.disconnect();
  };
  const observer=new MutationObserver(ready);
  observer.observe(document.body,{childList:true,subtree:true,characterData:true});
  ready();
})();
