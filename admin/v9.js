(()=>{
const root=document.getElementById('app');
const el=(t,p={})=>Object.assign(document.createElement(t),p);
const d=v=>v?new Date(v).toLocaleString():'—',role=r=>(r||'').replace(/_/g,' '),c=v=>`<td>${esc(v??'—')}</td>`,tr=a=>`<tr>${a.map(c).join('')}</tr>`;
const cards=a=>`<div class="cards">${a.map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')}</div>`;
views['Follow-ups']=async box=>{
 const[calls,fu]=(await Promise.all([db.from('calls').select('*,customers(full_name,phone),profiles(full_name,role)').order('called_at',{ascending:false}).limit(500),db.from('follow_ups').select('*,customers(full_name,phone),profiles(full_name,role)').order('due_at').limit(500)])).map(r=>must(r).data);
 const day=new Date().toDateString(),today=calls.filter(k=>new Date(k.called_at).toDateString()===day),pend=fu.filter(f=>f.status==='pending'),who=k=>k.profiles?.full_name||'Staff';
 const by={};calls.forEach(k=>{const s=by[k.staff_id]??={n:who(k),r:role(k.profiles?.role),a:0,t:0,set:new Set(),last:k.called_at};s.a++;if(new Date(k.called_at).toDateString()===day)s.t++;s.set.add(k.customer_id)});
 box.innerHTML=cards([['Calls today',today.length],['People called today',new Set(today.map(k=>k.customer_id)).size],['People called',new Set(calls.map(k=>k.customer_id)).size],['Pending follow-ups',pend.length],['Overdue',pend.filter(f=>new Date(f.due_at)<new Date()).length]])
 +'<p class="mut">Based on the latest 500 calls and follow-ups.</p><h3>By staff member</h3>'+table(['Staff','Role','Calls today','All calls','People','Last call'],Object.values(by).map(s=>tr([s.n,s.r,s.t,s.a,s.set.size,d(s.last)])))
 +'<h3>Call log</h3>'+table(['Time','Staff','Role','Customer','Phone','Outcome','Reason','Notes','Next action'],calls.map(k=>tr([d(k.called_at),who(k),role(k.profiles?.role),k.customers?.full_name,k.customers?.phone,k.outcome,k.reason,k.notes,k.next_action])))
 +'<h3>Scheduled follow-ups</h3>'+table(['Due','Assigned to','Customer','Phone','Reason','Status'],fu.map(f=>tr([d(f.due_at),who(f),f.customers?.full_name,f.customers?.phone,f.reason,f.status])));
};
views.Penalties=async box=>{
 const[loans,bal,tx]=(await Promise.all([db.from('loans').select('*,customers(full_name)').in('status',['active','disbursed','overdue']),db.from('loan_balances').select('*'),db.from('transactions').select('*,loans(reference)').in('kind',['charge','adjustment']).order('created_at',{ascending:false}).limit(500)])).map(r=>must(r).data);
 const pens=tx.filter(t=>t.kind==='charge'&&t.note?.startsWith('Penalty')),now=p=>tx.filter(t=>t.note?.startsWith('Penalty change '+p.id)).reduce((s,t)=>s+Number(t.amount),Number(p.amount));
 box.innerHTML='<p class="mut">Your form sets 5% of the repayment amount per late day or week. Each change is recorded.</p><form class="panel" id="add"><select name="loan">'+loans.map(l=>`<option value="${l.id}">${esc(l.reference)} · ${esc(l.customers?.full_name)} · balance ${esc(bal.find(b=>b.loan_id===l.id)?.balance)}</option>`).join('')+'</select><input name="amount" type="number" min="0.01" step="0.01" placeholder="Penalty amount" required><input name="why" placeholder="Reason" required><button class="p">Add penalty</button></form>'
 +pens.map(p=>`<form class="panel" data-id="${p.id}" data-loan="${p.loan_id}" data-now="${now(p)}"><b>${esc(p.loans?.reference)} · Ksh ${now(p).toFixed(2)}</b><span>${esc(p.note)} · ${d(p.created_at)}</span><input name="to" type="number" min="0" step="0.01" placeholder="New amount (0 to waive)" required><input name="why" placeholder="Reason for change" required><button>Save change</button></form>`).join('');
 box.querySelectorAll('form').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f)),diff=(Number(v.to)-Number(f.dataset.now)).toFixed(2);
  if(f.dataset.id&&!Number(diff))return;if(!confirm('Record this penalty entry?'))return;f.querySelector('button').disabled=true;
  const{error}=await db.from('transactions').insert(f.dataset.id?{loan_id:f.dataset.loan,kind:'adjustment',amount:diff,note:`Penalty change ${f.dataset.id}: ${v.why}`}:{loan_id:v.loan,kind:'charge',amount:v.amount,note:'Penalty: '+v.why});
  await render();if(error)document.getElementById('msg').textContent=error.message});
};
async function staff(id,name){
 const{data,error}=await db.rpc('staff_profile',{target:id});if(error)return alert(error.message);
 document.querySelector('.drawer')?.remove();
 const a=el('aside',{className:'drawer'}),menu=el('div',{className:'menu'}),body=el('div');
 const list=(rows,f)=>rows.length?rows.map(x=>f(x).filter(Boolean).map(esc).join('<br>')).map(h=>`<p>${h}</p>`).join(''):'<p>Nothing recorded yet.</p>';
 const tabs={Profile:()=>list([data],x=>[x.email,'Added: '+d(x.added),'Last sign in: '+d(x.last_sign_in)]),'Sign-ins':()=>list(data.sign_ins,x=>[d(x.at),'IP '+x.ip,x.device]),Activity:()=>list(data.activity,x=>[d(x.at),x.action+' · '+x.record]),Calls:()=>list(data.calls,x=>[d(x.at),x.customer+' · '+x.outcome,x.notes])};
 Object.keys(tabs).forEach((n,i)=>{const b=el('button',{textContent:n,className:i?'':'on'});b.onclick=()=>{menu.querySelectorAll('button').forEach(o=>o.className=o===b?'on':'');body.innerHTML=tabs[n]()};menu.append(b)});
 body.innerHTML=tabs.Profile();a.append(el('button',{className:'x',textContent:'Close',onclick:()=>a.remove()}),el('h2',{textContent:name}),menu,body);document.body.append(a);
}
new MutationObserver(()=>{
 const h=root.querySelector('header');
 if(h&&!h.querySelector('[data-n]'))['Follow-ups',...(['admin','manager'].includes(me.role)?['Penalties']:[])].forEach(n=>{const b=el('button',{textContent:n,onclick:()=>{view=n;page=0;render()}});b.dataset.n=n;if(view===n)b.setAttribute('aria-current','page');h.querySelector('#th').before(b)});
 if(me?.role==='admin')root.querySelectorAll('tr[data-id]:not([data-s])').forEach(r=>{r.dataset.s=1;r.classList.add('link');r.addEventListener('click',e=>{if(!e.target.closest('select,button,input'))staff(r.dataset.id,[...r.cells].find(x=>!x.querySelector('input'))?.textContent)})});
}).observe(root,{childList:true,subtree:true});
})();
