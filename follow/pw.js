(()=>{
const css=document.createElement('link');css.rel='stylesheet';css.href='brand.css';document.head.append(css);
const logo='<svg class="logo" viewBox="0 0 100 100" fill="none" stroke="#ffc400" stroke-width="6" stroke-linejoin="round" aria-hidden="true"><path id="p" d="M50 6C28 24 28 52 50 68C72 52 72 24 50 6Z"/><path d="M50 6C28 24 28 52 50 68C72 52 72 24 50 6Z" transform="rotate(120 50 55)"/><path d="M50 6C28 24 28 52 50 68C72 52 72 24 50 6Z" transform="rotate(240 50 55)"/></svg>';
const eye=off=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>${off?'<path d="M3 3l18 18"/>':''}</svg>`;
function run(){
 document.querySelectorAll('input[type=password]:not([data-eye])').forEach(i=>{i.dataset.eye=1;const w=document.createElement('span'),b=document.createElement('button');w.className='eye';b.type='button';b.innerHTML=eye();b.setAttribute('aria-label','Show password');
  b.onclick=()=>{const s=i.type==='password';i.type=s?'text':'password';b.innerHTML=eye(s);b.setAttribute('aria-label',s?'Hide password':'Show password')};i.before(w);w.append(i,b);
  if(!location.pathname.includes('reset')&&!i.closest('.newstaff')){const a=document.createElement('a');a.href='reset.html';a.textContent='Forgot password?';(w.closest('label')||w).after(a)}});
 document.querySelectorAll('header b,nav b,.auth>h2,main[id]>h1').forEach(h=>{if(!h.querySelector('.logo')){h.insertAdjacentHTML('afterbegin',logo);h.classList.add('brand')}});
}
new MutationObserver(run).observe(document.getElementById('app'),{childList:true,subtree:true});run();
})();
