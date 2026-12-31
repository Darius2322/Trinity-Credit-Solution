(()=>{
const root=document.getElementById('app'),el=(t,p={})=>Object.assign(document.createElement(t),p);
const svg=d=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="${d}"/></svg>`;
const kind=typeof views!=='undefined'?'admin':typeof dial==='function'?'follow':'loans';
const bar=el('div',{id:'bar'}),scrim=el('div',{id:'scrim'});
bar.innerHTML=`<img src="favicon.svg" alt="" width="34" height="34"><b>Trinity</b>${kind==='loans'?'':`<button data-a="search" aria-label="Search">${svg('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4')}</button>`}<button data-a="bell" aria-label="Notifications">${svg('M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4')}<i></i></button><button data-a="me" class="me" aria-label="My profile">ME</button><button data-a="menu" aria-label="Menu">${svg('M4 6h16M4 12h16M4 18h16')}</button>`;
document.body.append(bar,scrim);
const close=()=>document.body.classList.remove('open');scrim.onclick=close;
function drawer(title,nodes){document.querySelector('.drawer')?.remove();const d=el('aside',{className:'drawer'});d.append(el('button',{className:'x',textContent:'Close',onclick:()=>d.remove()}),el('h2',{textContent:title}),...nodes);document.body.append(d)}
async function alerts(){
 const out=[],today=new Date().toLocaleDateString('en-CA'),end=new Date(new Date().setHours(48,0,0,0)).toISOString(),when=d=>new Date(d).toLocaleString();
 const get=async q=>(await q).data||[];
 if(kind!=='loans'){
  let f=db.from('follow_ups').select('due_at,reason,customers(full_name)').eq('status','pending').lt('due_at',end).order('due_at').limit(30);if(kind==='follow')f=f.eq('assigned_to',me.id);
  (await get(f)).forEach(x=>out.push(`Call ${x.customers?.full_name||'customer'} · ${when(x.due_at)}`));
 }
 if(kind==='admin')(await get(db.from('applications').select('reference,customers(full_name)').eq('status','received').limit(30))).forEach(a=>out.unshift(`New application ${a.reference} from ${a.customers?.full_name}`));
 if(kind!=='follow')(await get(db.from('loans').select('reference,due_on').in('status',['active','disbursed','overdue']).lte('due_on',today).limit(30))).forEach(l=>out.push(`Loan ${l.reference} is due (${l.due_on})`));
 if(kind==='loans')(await get(db.from('applications').select('reference,status').limit(10))).forEach(a=>out.push(`${a.reference}: ${a.status.replace(/_/g,' ')}`));
 bar.querySelector('i').textContent=out.length||'';return out;
}
const terms=['Loan is repayable within agreed duration (Maximum 3 months).','Interest is charged at 15% per month.','Late payment penalty: 5% of Repayment amount per day/Week (depending on agreed repayment plan).','Security must be at least 3 Times Loan Value.','In case of default, security will be sold to recover the loan balance.','One must clear any outstanding loan to qualify for another loan. No Top-Ups Allowed.','Loan is processed and disbursed within 24 working hours upon submission of complete documents.','Loan Application Fee is Ksh 500 (Tuzidi-Ksh5000)','Both Applicant and Guarantor must sign this form.','Loan disbursement is done from BANK to the Registered Client Number/Account-NO CASH and also repayment is to Company Till No i.e TILL NO: 719108'];
const list=()=>{const o=el('ol');terms.forEach(t=>o.append(el('li',{textContent:t})));return o};
bar.onclick=async e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
 if(a==='menu')document.body.classList.toggle('open');
 if(a==='me')root.querySelector('.av')?.click();
 if(a==='search'){if(kind==='admin'){view='Customers';term='';await render();root.querySelector('#find input')?.focus()}else{page='Customers';await home();root.querySelector('input[name=t]')?.focus()}}
 if(a==='bell'){const n=await alerts();drawer('Notifications',n.length?n.map(t=>el('p',{textContent:t})):[el('p',{textContent:'No notifications right now.'})])}
};
let asked,counted;
async function gate(){
 const u=(await db.auth.getSession()).data.session?.user;if(!u)return;
 const{data,error}=await db.from('terms_acceptance').select('user_id').eq('user_id',u.id).maybeSingle();if(data||error)return;
 const m=el('div',{id:'gate'}),box=el('div'),msg=el('p'),ok=el('button',{className:'p',textContent:'I have read and agree'});
 ok.onclick=async()=>{const r=await db.from('terms_acceptance').insert({user_id:u.id});if(r.error)msg.textContent=r.error.message;else m.remove()};
 box.append(el('h2',{textContent:'Terms and conditions'}),list(),ok,el('button',{textContent:'Sign out',onclick:async()=>{await db.auth.signOut();location.reload()}}),msg);m.append(box);document.body.append(m);
}
function run(){
 const menu=root.querySelector(':scope>header')||root.querySelector('.menu'),on=!!menu;
 document.body.classList.toggle('has-bar',on);if(!on)close();
 if(menu&&!menu.dataset.s){menu.dataset.s=1;menu.addEventListener('click',close);
  const item=(label,fn)=>menu.append(el('button',{type:'button',className:'extra',textContent:label,onclick:fn}));
  item('Light or dark theme',()=>root.querySelector('.mode')?.click());
  if(kind==='loans'){item('Terms and conditions',()=>drawer('Terms and conditions',[list()]));item('Sign out',async()=>{await db.auth.signOut();location.reload()})}
  if(kind==='loans'&&!asked){asked=1;gate()}
  if(!counted){counted=1;setTimeout(alerts,1500)}
 }
 const up=root.querySelector('#up');
 if(kind==='loans'&&up&&!root.querySelector('#tc')){const l=el('label'),c=el('input',{type:'checkbox',id:'tc'}),b=el('button',{type:'button',textContent:'Read the terms and conditions',onclick:()=>drawer('Terms and conditions',[list()])});l.append(el('span',{textContent:'To create an account, tick: I have read and agree to the terms '}));l.firstChild.prepend(c);up.before(b,l)}
 root.querySelectorAll('p:not(.empty)').forEach(p=>{if(/^(No |Nobody|None|Nothing)/.test(p.textContent))p.classList.add('empty')});
}
document.addEventListener('click',e=>{if(e.target.id==='up'&&!root.querySelector('#tc')?.checked){e.stopPropagation();e.preventDefault();alert('Please read and accept the terms and conditions first.')}},true);
new MutationObserver(run).observe(root,{childList:true,subtree:true});run();
})();
