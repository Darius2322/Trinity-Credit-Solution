(()=>{
const root=document.getElementById('app'),el=(t,p={})=>Object.assign(document.createElement(t),p);
const svg=(d,s=18)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8"><path d="${d}"/></svg>`;
const admin=typeof views!=='undefined',follow=typeof dial==='function',bar=document.getElementById('bar');
let sub={Payments:'Received',SMS:'Reminders'},restoring=0,timer;
if(admin){
 const ksh=n=>'Ksh '+Number(n).toLocaleString(),tabs=(v,list)=>`<div class="seg tabs2">${list.map(t=>`<button type="button" data-sub="${t}" class="${sub[v]===t?'on':''}">${t}</button>`).join('')}</div>`;
 const wire=(box,v)=>box.querySelectorAll('[data-sub]').forEach(b=>b.onclick=()=>{sub[v]=b.dataset.sub;render()});
 const tpl=()=>{try{return localStorage.sms||''}catch{return''}}, def='Dear {name}, this is a reminder from Trinity Credit Solutions about your loan. Pay via M-Pesa Till 719108. Thank you.';
 views.Payments=async box=>{const s=sub.Payments;let h='';
  if(s==='M-Pesa')h='<p class="empty">Automatic M-Pesa payments are not connected yet. Until then, record each payment under Loans.</p>';
  else{const r=must(await db.from('transactions').select('amount,external_ref,created_at,loans(reference,customers(full_name))').eq('kind','repayment').order('created_at',{ascending:false}).limit(500)).data;
   if(s==='Received')h=table(['Date','Customer','Loan','Amount','Reference'],r.map(t=>`<tr><td>${new Date(t.created_at).toLocaleDateString('en-GB')}</td><td>${esc(t.loans?.customers?.full_name)}</td><td>${esc(t.loans?.reference)}</td><td>${ksh(-t.amount)}</td><td>${esc(t.external_ref)}</td></tr>`));
   else{const by={};r.forEach(t=>{const d=new Date(t.created_at).toLocaleDateString('en-GB');by[d]=(by[d]||0)-Number(t.amount)});h=table(['Day','Total'],Object.entries(by).map(([d,a])=>`<tr><td>${d}</td><td>${ksh(a)}</td></tr>`))}}
  box.innerHTML=tabs('Payments',['Received','Daily totals','M-Pesa'])+h;wire(box,'Payments')};
 views.SMS=async box=>{const s=sub.SMS;let h='';
  if(s==='Message')h=`<div class="panel"><p class="mut">{name} is replaced with the customer's name.</p><textarea id="tpl" rows="4" maxlength="300">${esc(tpl()||def)}</textarea><button type="button" class="p" id="keep">Save message</button></div>`;
  else if(s==='Automatic')h='<p class="empty">Automatic SMS is not connected yet. It needs an SMS provider account.</p>';
  else{const end=new Date(new Date().setHours(48,0,0,0)).toISOString(),r=must(await db.from('follow_ups').select('due_at,reason,customers(full_name,phone)').eq('status','pending').lt('due_at',end).order('due_at').limit(200)).data;
   h=r.map(f=>`<article class="app-card item"><div><b>${esc(f.customers?.full_name)}</b><br><small>${new Date(f.due_at).toLocaleDateString('en-GB')} · ${esc(f.reason)}</small></div><a class="mini" href="sms:${esc(f.customers?.phone)}?body=${encodeURIComponent((tpl()||def).replace('{name}',f.customers?.full_name||''))}">Send SMS</a></article>`).join('')||'<p>No reminders due.</p>'}
  box.innerHTML=tabs('SMS',['Reminders','Message','Automatic'])+h;wire(box,'SMS');const k=box.querySelector('#keep');if(k)k.onclick=()=>{try{localStorage.sms=box.querySelector('#tpl').value}catch{}k.textContent='Saved'}};
}
const ICON={Payments:'M3 6h18v12H3zM3 10h18M7 15h4',SMS:'M4 5h16v11H9l-5 4z'};
function run(){
 const menu=root.querySelector(':scope>header')||root.querySelector('.menu');
 if(admin){const th=root.querySelector('header #th');if(th&&['admin','manager'].includes(me?.role))for(const n of Object.keys(ICON))if(!root.querySelector(`header [data-n=${n}]`)){const b=el('button',{type:'button'});b.dataset.n=n;b.innerHTML=svg(ICON[n])+n;if(view===n)b.setAttribute('aria-current','page');b.onclick=()=>{view=n;term='';render()};th.before(b)}}
 if(menu){menu.querySelectorAll('.extra').forEach(x=>{if(x.textContent.startsWith('Light'))x.remove()});
  if(!menu.querySelector('.ux'))for(const[t,a,d]of[['Notifications','bell','M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4'],['My profile','me','M16 20v-2a4 4 0 0 0-8 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8']]){const b=el('button',{type:'button',className:'extra ux',onclick:()=>bar?.querySelector(`[data-a=${a}]`).click()});b.innerHTML=svg(d)+t;menu.append(b)}}
 const th=bar?.querySelector('[aria-label="Change theme"]');if(th&&!th.dataset.i){th.dataset.i=1;const draw=()=>th.innerHTML=svg(document.documentElement.dataset.theme==='dark'?'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2':'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z',24);draw();th.addEventListener('click',()=>setTimeout(draw,30))}
}
const key=()=>{if(admin)return JSON.stringify([view,term,sub[view]||'']);if(follow){const m=root.querySelector('.pager b')?.textContent.match(/^(\d+)/);return JSON.stringify([page,sub0(),m?+m[1]-1:-1])}return JSON.stringify([typeof tab==='string'?tab:''])};
const sub0=()=>root.querySelector('[data-l].on')?.textContent||'';
const open=()=>!!document.querySelector('.drawer')||document.body.classList.contains('open');
function sync(){
 if(restoring||!root.querySelector(':scope>header,.menu'))return;const k=key(),o=open(),s=history.state;
 if(!s||s.k===undefined)return history.replaceState({k,o:false},'');
 if(o){if(!s.o)history.pushState({k,o:true},'')}else if(s.o){s.k===k?history.back():history.replaceState({k,o:false},'')}else if(s.k!==k)history.pushState({k,o:false},'');
}
const later=()=>{clearTimeout(timer);timer=setTimeout(sync,120)};
addEventListener('popstate',async e=>{
 if(open()){document.querySelector('.drawer')?.remove();document.body.classList.remove('open');return}
 const k=e.state?.k;if(k===undefined||k===key())return;const a=JSON.parse(k);restoring=1;
 try{if(admin){[view,term]=a;if(a[2])sub[view]=a[2];await render()}
  else if(follow){page=a[0];const l=a[1];if(l&&LISTS.includes(l))window.__l=l;if(a[2]>=0&&queue.length)await dial(a[2]);else{if(l)root.querySelector(`[data-l="${l}"]`)?.click();await home()}}
  else root.querySelector(`[data-t="${a[0]}"]`)?.click()}
 finally{setTimeout(()=>{restoring=0},300)}
});
new MutationObserver(()=>{run();later()}).observe(root,{childList:true,subtree:true});
new MutationObserver(later).observe(document.body,{childList:true,attributes:true,attributeFilter:['class']});
document.addEventListener('click',later);run();
})();
