(()=>{
const root=document.getElementById('app'),svg=d=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="${d}"/></svg>`;
const sun='M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',moon='M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z',exit='M9 21H4V3h5M16 17l5-5-5-5M21 12H9';
let mode='light';try{mode=localStorage.theme||'light'}catch{}
const set=m=>{mode=m;document.documentElement.dataset.theme=m;try{localStorage.theme=m}catch{}document.querySelectorAll('.mode').forEach(b=>b.innerHTML=svg(m==='dark'?sun:moon))};
function run(){
 const bar=root.querySelector('.top')||root.querySelector('nav')||(root.matches('.auth')?document.body:null);
 if(bar&&!bar.querySelector('.mode')){const b=document.createElement('button');b.type='button';b.className='mode';b.title='Change theme';b.setAttribute('aria-label','Change theme');b.onclick=()=>set(mode==='dark'?'light':'dark');const a=bar.querySelector('.av');a?a.before(b):bar.append(b);set(mode)}
 root.querySelectorAll('#out:not([data-ic])').forEach(o=>{o.dataset.ic=1;o.insertAdjacentHTML('afterbegin',svg(exit)+' ')});
}
new MutationObserver(run).observe(root,{childList:true,subtree:true});set(mode);run();
})();
