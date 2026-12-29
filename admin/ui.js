(()=>{
const P={Overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',Customers:'M16 20v-2a4 4 0 0 0-8 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',Applications:'M6 2h9l5 5v15H6zM14 2v6h6M9 13h7M9 17h7',Loans:'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',Staff:'M12 2l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6z'};
try{if(!localStorage.ui2){theme('light');localStorage.ui2=1}}catch{}
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
function drawer(number){
 db.from('customers').select('*').eq('customer_no',number).single().then(async({data:c})=>{
  if(!c)return;
  const{data:calls}=await db.from('calls').select('*').eq('customer_id',c.id).order('called_at',{ascending:false}).limit(30);
  document.querySelector('.drawer')?.remove();
  const d=el('aside','drawer'),x=el('button','x','Close'),tabs=el('div','tabs'),body=el('div');
  const line=(k,v)=>{const p=el('p');p.append(el('small','',k),el('span','',v||'Not recorded'));return p};
  const show={Details:()=>[line('Phone',c.phone),line('Alternative phone',c.alt_phone),line('National ID',c.national_id),line('Email',c.email),line('Address',c.address),line('Status',c.status)],Notes:()=>calls?.length?calls.map(k=>line(k.outcome+' · '+new Date(k.called_at).toLocaleString(),k.notes)):[el('p','','No call notes yet.')]};
  Object.keys(show).forEach((n,i)=>{const b=el('button',i?'':'on',n);b.onclick=()=>{tabs.querySelectorAll('button').forEach(o=>o.className=o===b?'on':'');body.replaceChildren(...show[n]())};tabs.append(b)});
  body.append(...show.Details());x.onclick=()=>d.remove();d.append(x,el('h2','',c.full_name),el('small','',c.customer_no),tabs,body);document.body.append(d);
 });
}
function enhance(){
 document.querySelectorAll('header [data-v]:not(.i)').forEach(b=>{b.classList.add('i');b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${P[b.dataset.v]}"/></svg>`)});
 const h=document.querySelector('header');
 if(h&&!h.querySelector('.who')&&typeof me!=='undefined'&&me){const w=el('div','who',me.full_name||me.role.replace(/_/g,' '));h.querySelector('#out').before(w)}
 document.querySelectorAll('table:not(.x)').forEach(t=>{
  t.classList.add('x');const rows=[...t.rows].slice(1);
  [...t.rows].forEach((r,i)=>{const c=el(i?'td':'th'),k=el('input');k.type='checkbox';k.onclick=e=>e.stopPropagation();k.onchange=()=>i?r.classList.toggle('sel',k.checked):rows.forEach(o=>{o.cells[0].firstChild.checked=k.checked;o.classList.toggle('sel',k.checked)});c.append(k);r.prepend(c)});
  rows.forEach(r=>{[...r.cells].forEach(c=>{if(['active','suspended'].includes(c.textContent))c.replaceChildren(el('span','pill '+c.textContent,c.textContent))});const n=r.cells[1].textContent;if(n.startsWith('CUS-')){r.classList.add('link');r.onclick=e=>{if(!e.target.closest('a'))drawer(n)}}});
  const bar=el('div','bar'),q=el('input'),foot=el('div','foot');q.placeholder='Filter this page';
  const apply=()=>{let n=0;rows.forEach(r=>{const text=[...r.cells].map(c=>c.querySelector('select')?.value||c.textContent).join(' ').toLowerCase();r.hidden=!text.includes(q.value.toLowerCase());if(!r.hidden)n++});foot.textContent=`Showing ${n} of ${rows.length} records`};
  q.oninput=apply;bar.append(q);t.parentElement.before(bar);t.parentElement.after(foot);apply();
 });
}
new MutationObserver(enhance).observe(document.getElementById('app'),{childList:true,subtree:true});
})();
