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
const C=['#c97b12','#e8b25c','#8a5a14','#9ca3af','#d1d5db','#16a34a','#dc2626'];
async function charts(box){
 const[a,l,b]=await Promise.all([db.from('applications').select('status').limit(1000),db.from('loans').select('id,reference').limit(6),db.from('loan_balances').select('*').limit(1000)]);
 const g=el('div','grid'),p=el('div','panel'),q=el('div','panel'),n={};(a.data||[]).forEach(x=>n[x.status]=(n[x.status]||0)+1);
 const total=(a.data||[]).length;p.append(el('h3','','Applications by status'));
 if(total){const d=el('div','donut');let at=0;d.style.background='conic-gradient('+Object.values(n).map((v,i)=>`${C[i%7]} ${at}% ${at+=v*100/total}%`).join()+')';d.append(el('span','',total));p.append(d);
  Object.entries(n).forEach(([k,v],i)=>{const r=el('div','key'),s=el('span','',k.replace(/_/g,' ')),m=el('i');m.style.background=C[i%7];s.prepend(m);r.append(s,el('b','',v));p.append(r)})}else p.append(el('p','mut','No applications yet.'));
 q.append(el('h3','','Repayment progress'));
 (l.data||[]).forEach(x=>{const y=(b.data||[]).find(z=>z.loan_id===x.id);if(!y)return;const done=Number(y.repaid),all=done+Number(y.balance),pc=all?Math.round(done*100/all):0,t=el('div','track'),f=el('b');f.style.width=pc+'%';t.append(f);q.append(el('div','',x.reference+' · '+pc+'%'),t)});
 if(!l.data?.length)q.append(el('p','mut','No loans yet.'));
 g.append(p,q);if(box.isConnected)box.after(g);
}
function csv(t,rows){
 const cell=c=>{let v=(c.querySelector('select')?.value||c.textContent).trim();if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 const text=[t.rows[0],...rows.filter(r=>!r.hidden)].map(r=>[...r.cells].slice(1).map(cell).join()).join('\n');
 const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download=view.toLowerCase()+'.csv';a.click();URL.revokeObjectURL(a.href);
}
function chrome(){
 const m=document.querySelector('header+main');
 if(m&&!m.querySelector('.top')&&typeof me!=='undefined'&&me){const top=el('div','top'),q=el('input');q.placeholder='Search customers';q.onkeydown=e=>{if(e.key==='Enter'&&q.value.trim()){view='Customers';term=q.value.trim();page=0;render()}};top.append(el('small','','Home › '+view),q,el('div','av',(me.full_name||me.role).slice(0,2).toUpperCase()));m.prepend(top)}
 const st=document.querySelector('.stats');
 if(st&&!st.dataset.done){st.dataset.done=1;[...st.children].forEach((c,i)=>c.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${Object.values(P)[i%5]}"/></svg>`));charts(st)}
 document.querySelectorAll('td select').forEach(s=>s.className=s.value);
}
function enhance(){
 chrome();
 document.querySelectorAll('header [data-v]:not(.i)').forEach(b=>{b.classList.add('i');b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${P[b.dataset.v]}"/></svg>`)});
 const h=document.querySelector('header');
 if(h&&!h.querySelector('.who')&&typeof me!=='undefined'&&me){const w=el('div','who',me.full_name||me.role.replace(/_/g,' '));h.querySelector('#out').before(w)}
 document.querySelectorAll('table:not(.x)').forEach(t=>{
  t.classList.add('x');const rows=[...t.rows].slice(1);
  [...t.rows].forEach((r,i)=>{const c=el(i?'td':'th'),k=el('input');k.type='checkbox';k.onclick=e=>e.stopPropagation();k.onchange=()=>i?r.classList.toggle('sel',k.checked):rows.forEach(o=>{o.cells[0].firstChild.checked=k.checked;o.classList.toggle('sel',k.checked)});c.append(k);r.prepend(c)});
  rows.forEach(r=>{[...r.cells].forEach(c=>{if(['active','suspended','completed','written_off'].includes(c.textContent))c.replaceChildren(el('span','pill '+c.textContent,c.textContent))});const n=r.cells[1].textContent;if(n.startsWith('CUS-')){r.classList.add('link');r.onclick=e=>{if(!e.target.closest('a'))drawer(n)}}});
  const bar=el('div','bar'),q=el('input'),foot=el('div','foot');q.placeholder='Filter this page';
  const apply=()=>{let n=0;rows.forEach(r=>{const text=[...r.cells].map(c=>c.querySelector('select')?.value||c.textContent).join(' ').toLowerCase();r.hidden=!text.includes(q.value.toLowerCase());if(!r.hidden)n++});foot.textContent=`Showing ${n} of ${rows.length} records`};
  q.oninput=apply;bar.append(q);
  const found=[...new Set(rows.flatMap(r=>[...r.cells].map(c=>c.querySelector('select:not([disabled])')?.value||c.querySelector('.pill')?.textContent).filter(Boolean)))];
  if(found.length){const f=el('select');['All statuses',...found].forEach((v,i)=>{const o=el('option','',v);o.value=i?v:'';f.append(o)});f.onchange=()=>{q.value=f.value;apply()};bar.append(f)}
  const ex=el('button','','Export CSV');ex.onclick=()=>csv(t,rows);bar.append(ex);t.parentElement.before(bar);t.parentElement.after(foot);apply();
 });
}
new MutationObserver(enhance).observe(document.getElementById('app'),{childList:true,subtree:true});
})();
