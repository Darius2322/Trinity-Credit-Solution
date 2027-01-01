(()=>{
const root=document.getElementById('app');
views.Access=async box=>{
 const rows=must(await db.from('permissions').select('*').order('role').order('feature')).data;
 box.innerHTML='<p class="mut">Choose what each role can see. This is enforced by the database. Administrators always see everything.</p>'+table(['Role','Can see','Allowed'],rows.map(p=>`<tr><td>${esc(p.role.replace(/_/g,' '))}</td><td>${esc(p.feature.replace(/_/g,' '))}</td><td><input type="checkbox" class="perm" data-r="${p.role}" data-f="${p.feature}" ${p.allowed?'checked':''}></td></tr>`));
 box.querySelectorAll('.perm').forEach(c=>c.onchange=async()=>{const{data,error}=await db.from('permissions').update({allowed:c.checked}).eq('role',c.dataset.r).eq('feature',c.dataset.f).select();if(error||!data.length){c.checked=!c.checked;document.getElementById('msg').textContent=error?error.message:'Not permitted.'}});
};
new MutationObserver(()=>{const h=root.querySelector('header');if(!h||h.querySelector('[data-n=Access]')||me?.role!=='admin')return;
 const b=document.createElement('button');b.dataset.n='Access';b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 11h12v10H6zM9 11V7a3 3 0 0 1 6 0v4"/></svg>Access';if(view==='Access')b.setAttribute('aria-current','page');b.onclick=()=>{view='Access';render()};h.querySelector('#th').before(b)}).observe(root,{childList:true,subtree:true});
})();
