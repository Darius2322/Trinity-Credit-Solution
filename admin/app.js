const db=supabase.createClient('https://cumrlnlixpqjimmfetcz.supabase.co','sb_publishable_tW_9khAb9kOY67LBs_teog_tSjwYc63');
const app=document.getElementById('app'),$=s=>app.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const theme=t=>{document.documentElement.dataset.theme=t;try{localStorage.theme=t}catch{}};
try{theme(localStorage.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))}catch{}
let me,view='Overview',page=0,term='';
const must=r=>{if(r.error)throw r.error;return r};
const table=(heads,rows)=>rows.length?`<div class="scroll"><table><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.join('')}</table></div>`:'<p class="mut">No records yet.</p>';
const options=(list,cur)=>list.map(o=>`<option ${o===cur?'selected':''}>${o}</option>`).join('');

function login(msg=''){
 app.innerHTML=`<div class="auth"><h2>Trinity Credit Solution</h2><p class="mut">Staff sign in</p><form><input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Password (8+ characters)" minlength="8" required><button class="p">Sign in</button><button type="button" id="up">Create account</button></form><p role="alert">${esc(msg)}</p></div>`;
 const f=$('form'),creds=()=>Object.fromEntries(new FormData(f));
 f.onsubmit=async e=>{e.preventDefault();const{error}=await db.auth.signInWithPassword(creds());error?login(error.message):start()};
 $('#up').onclick=async()=>{if(!f.reportValidity())return;const{error}=await db.auth.signUp(creds());login(error?error.message:'Account created. Confirm your email, then ask an administrator for staff access.')};
}
async function start(){
 const{data:{session}}=await db.auth.getSession();if(!session)return login();
 const{data,error}=await db.from('profiles').select('*').eq('id',session.user.id).single();
 if(error||!data.active||data.role==='customer'){await db.auth.signOut();return login(error?error.message:'This account does not have staff access.')}
 me=data;render();
}
async function render(){
 const tabs=['Overview','Customers','Applications',...(['admin','manager'].includes(me.role)?['Loans']:[]),...(me.role==='admin'?['Staff']:[])];
 app.innerHTML=`<header><b>Trinity Credit</b>${tabs.map(t=>`<button data-v="${t}" ${t===view?'aria-current="page"':''}>${t}</button>`).join('')}<button id="th">Theme</button><button id="out">Sign out</button></header><main><h2>${view}</h2><p id="msg" role="alert"></p><div id="body">Loading…</div></main>`;
 app.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{view=b.dataset.v;page=0;term='';render()});
 $('#th').onclick=()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
 $('#out').onclick=async()=>{await db.auth.signOut();view='Overview';login()};
 try{await views[view]($('#body'))}catch(e){$('#msg').textContent=e.message;$('#body').textContent=''}
}
async function save(q){const{data,error}=await q.select('id');await render();if(error||!data.length)$('#msg').textContent=error?error.message:'You do not have permission to make this change.'}
const count=async(t,f=q=>q)=>must(await f(db.from(t).select('*',{count:'exact',head:true}))).count;
const views={
 async Overview(el){
  const end=new Date();end.setHours(23,59,59,999);
  const items=[['Customers',count('customers')],['Applications',count('applications')],['Awaiting review',count('applications',q=>q.in('status',['received','under_review']))],['Active loans',count('loans',q=>q.in('status',['disbursed','active']))],['Overdue loans',count('loans',q=>q.in('status',['disbursed','active','overdue']).lt('due_on',new Date().toLocaleDateString('en-CA')))],['Follow-ups due',count('follow_ups',q=>q.eq('status','pending').lte('due_at',end.toISOString()))]];
  const n=await Promise.all(items.map(i=>i[1]));
  el.innerHTML=`<div class="stats">${items.map((i,k)=>`<div>${i[0]}<strong>${n[k]}</strong></div>`).join('')}</div>`;
 },
 async Customers(el){
  let q=db.from('customers').select('*').order('created_at',{ascending:false}).range(page*25,page*25+24);
  const s=term.replace(/[,()%*\\"]/g,'');if(s)q=q.or(['full_name','phone','national_id','customer_no'].map(c=>`${c}.ilike.%${s}%`).join(','));
  const{data}=must(await q),add=me.role!=='follow_up_officer';
  el.innerHTML=`<form id="find"><input name="t" value="${esc(term)}" placeholder="Search name, phone, ID or customer number"><button>Search</button></form>${add?'<details><summary>Add customer</summary><form id="add"><input name="full_name" placeholder="Full name" required><input name="phone" type="tel" placeholder="Phone" required><input name="national_id" placeholder="National ID"><input name="email" type="email" placeholder="Email"><button class="p">Save customer</button></form></details>':''}${table(['Number','Name','Phone','Status'],data.map(c=>`<tr><td>${esc(c.customer_no)}</td><td>${esc(c.full_name)}</td><td><a href="tel:${esc(c.phone)}">${esc(c.phone)}</a></td><td>${esc(c.status)}</td></tr>`))}<p><button id="prev" ${page?'':'disabled'}>Previous</button> <button id="next" ${data.length<25?'disabled':''}>Next</button></p>`;
  $('#find').onsubmit=e=>{e.preventDefault();term=e.target.t.value.trim();page=0;render()};
  $('#prev').onclick=()=>{page--;render()};$('#next').onclick=()=>{page++;render()};
  if(add)$('#add').onsubmit=e=>{e.preventDefault();const v=Object.fromEntries([...new FormData(e.target)].map(([k,x])=>[k,x.trim()||null]));v.phone=v.phone?.replace(/[\s-]/g,'');save(db.from('customers').insert(v))};
 },
 async Applications(el){
  const{data}=must(await db.from('applications').select('*,customers(full_name)').order('created_at',{ascending:false}).limit(100));
  const all=['draft','received','under_review','documents_pending','approved','rejected','cancelled'];
  el.innerHTML='<p class="mut">Latest 100.</p>'+table(['Reference','Customer','Amount','Status'],data.map(a=>`<tr><td>${esc(a.reference)}</td><td>${esc(a.customers?.full_name)}</td><td>${Number(a.amount).toLocaleString()}</td><td><select data-id="${a.id}" ${me.role==='follow_up_officer'?'disabled':''}>${options(all,a.status)}</select></td></tr>`));
  el.querySelectorAll('select').forEach(s=>s.onchange=()=>confirm('Change status to '+s.value+'?')?save(db.from('applications').update({status:s.value}).eq('id',s.dataset.id)):render());
 },
 async Loans(el){
  const [apps,loans,bals]=(await Promise.all([db.from('applications').select('id,reference,amount,customers(full_name),loans(id)').eq('status','approved'),db.from('loans').select('*,customers(full_name)').order('created_at',{ascending:false}).limit(100),db.from('loan_balances').select('*')])).map(r=>must(r).data);
  const wait=apps.filter(a=>![].concat(a.loans||[]).length);
  el.innerHTML='<h3>Awaiting disbursement</h3>'+(wait.map(a=>`<form data-app="${a.id}"><b>${esc(a.reference)} · ${esc(a.customers?.full_name)} · ${esc(a.amount)}</b><label>Disbursed on <input name="disbursed" type="date" required></label><label>Due on <input name="due" type="date" required></label><input name="ref" placeholder="Payment reference" required><button class="p">Record disbursement</button></form>`).join('')||'<p class="mut">None.</p>')+'<h3>Loans</h3>'+(loans.map(l=>{const b=bals.find(x=>x.loan_id===l.id),open=['active','disbursed','overdue'].includes(l.status);return`<p><b>${esc(l.reference)} · ${esc(l.customers?.full_name)}</b><br>Principal ${esc(l.principal)} · Balance ${esc(b?.balance)} · Due ${esc(l.due_on)} · ${esc(l.status)}</p>${open?`<form data-loan="${l.id}"><select name="kind"><option value="repayment">Repayment</option><option value="charge">Charge (interest or fee)</option></select><input name="amount" type="number" min="0.01" step="0.01" placeholder="Amount" required><input name="ref" placeholder="Unique reference" required><button>Post</button></form>`:''}`}).join('')||'<p class="mut">No loans yet.</p>');
  el.querySelectorAll('form').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f));if(!confirm('Post this entry? It cannot be edited.'))return;f.querySelector('button').disabled=true;
   const{error}=f.dataset.app?await db.rpc('disburse_loan',{app_id:f.dataset.app,...v}):await db.from('transactions').insert({loan_id:f.dataset.loan,kind:v.kind,amount:v.kind==='repayment'?'-'+v.amount:v.amount,external_ref:v.ref.trim()});
   await render();if(error)$('#msg').textContent=error.code==='23505'?'That reference has already been used.':error.message});
 },
 async Staff(el){
  const{data}=must(await db.from('profiles').select('*').order('created_at',{ascending:false}).limit(200));
  el.innerHTML='<p class="mut">People create an account on the sign-in page; assign their role here.</p>'+table(['Name / ID','Role','Access'],data.map(p=>`<tr data-id="${p.id}"><td>${esc(p.full_name||p.id.slice(0,8))}</td><td><select ${p.id===me.id?'disabled':''}>${options(['customer','follow_up_officer','loan_officer','manager','admin'],p.role)}</select></td><td><button ${p.id===me.id?'disabled':''} data-a="${p.active}">${p.active?'Suspend':'Activate'}</button></td></tr>`));
  el.querySelectorAll('tr[data-id]').forEach(r=>{const up=v=>save(db.from('profiles').update(v).eq('id',r.dataset.id));r.querySelector('select').onchange=e=>confirm('Change role to '+e.target.value+'?')?up({role:e.target.value}):render();r.querySelector('button').onclick=e=>up({active:e.target.dataset.a!=='true'})});
 }
};
start();
