const db=supabase.createClient(CONFIG.url,CONFIG.key);
const app=document.getElementById('app'),$=s=>app.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const must=r=>{if(r.error)throw r.error;return r.data};
const when=d=>d?new Date(d).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'—';
const PAGES={Dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',Today:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',Tomorrow:'M5 12h14M13 6l6 6-6 6','Next 7 days':'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',Later:'M4 6h16M4 12h16M4 18h10',Overdue:'M12 3l10 18H2zM12 9v5M12 17v1',Customers:'M16 20v-2a4 4 0 0 0-8 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',History:'M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2'};
let me,page='Dashboard';
const say=x=>{$('#msg').textContent=x.message||x};
const day=n=>new Date(new Date().setHours(0,0,0,0)+n*864e5);
const range={Overdue:[null,0],Today:[0,1],Tomorrow:[1,2],'Next 7 days':[2,9],Later:[9,null]};
const inside=(f,p)=>{const t=new Date(f.due_at),[a,b]=range[p];return(a===null||t>=day(a))&&(b===null||t<day(b))};
function login(msg=''){
 app.innerHTML=`<main id="m"><h1>Trinity Follow-Up</h1><form><input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Password" required><button>Sign in</button></form><p>${esc(msg)}</p></main>`;
 $('form').onsubmit=async e=>{e.preventDefault();const{error}=await db.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)));error?login(error.message):start()};
}
async function start(){
 const{data:{session}}=await db.auth.getSession();if(!session)return login();
 const{data}=await db.from('profiles').select('*').eq('id',session.user.id).single();
 if(!data?.active||data.role==='customer'){await db.auth.signOut();return login('No staff access.')}
 me=data;home();
}
function shell(title,html){
 app.innerHTML=`<header><b>Follow-Up</b>${Object.entries(PAGES).map(([n,d])=>`<button data-p="${n}" ${n===page?'aria-current="page"':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${d}"/></svg>${n}</button>`).join('')}<button id="out">Sign out</button></header><main><div class="top"><small>${esc(title)}</small><div class="av">${esc((me.full_name||'Me').slice(0,2).toUpperCase())}</div></div><h2>${esc(title)}</h2><p id="msg" role="alert"></p>${html}</main>`;
 app.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{page=b.dataset.p;home()});
 $('#out').onclick=async()=>{await db.auth.signOut();login()};
}
const rows=list=>list.length?list.map(f=>`<button class="row" data-c="${f.customer_id}">${esc(f.customers?.full_name)} · ${esc(f.customers?.phone)}<br><small>${when(f.due_at)} · ${esc(f.reason)}</small></button>`).join(''):'<p class="mut">Nobody on this list.</p>';
const opens=()=>app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>customer(b.dataset.c).catch(say));
async function excel(name,head,body){
 if(!window.XLSX)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('Could not load the Excel tool'));document.head.append(s)});
 const sheet=XLSX.utils.aoa_to_sheet([head,...body]);sheet['!cols']=head.map(()=>({wch:22}));const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,sheet,'Trinity');XLSX.writeFile(book,name+'-'+new Date().toLocaleDateString('en-CA')+'.xlsx');
}
async function home(){
 try{
  if(page==='Customers'){shell(page,'<form><input name="t" placeholder="Name, phone, ID or customer number" required><button>Search</button></form><div id="res"></div>');
   $('form').onsubmit=async e=>{e.preventDefault();const s=e.target.t.value.replace(/[,()%*\\"]/g,'').trim();try{const r=must(await db.from('customers').select('id,full_name,phone').or(['full_name','phone','national_id','customer_no'].map(c=>`${c}.ilike.%${s}%`).join(',')).limit(30));$('#res').innerHTML=r.map(c=>`<button class="row" data-c="${c.id}">${esc(c.full_name)} · ${esc(c.phone)}</button>`).join('')||'<p>No match.</p>';opens()}catch(x){say(x)}};return}
  if(page==='History'){
   const calls=must(await db.from('calls').select('*,customers(full_name,phone),profiles(full_name)').order('called_at',{ascending:false}).limit(1000));
   const line=k=>[when(k.called_at),k.profiles?.full_name,k.customers?.full_name,k.customers?.phone,k.outcome,k.duration_seconds??'',k.reason,k.notes,k.next_action];
   shell(page,'<button class="p" id="x">Download Excel</button><div id="q">'+calls.map(k=>`<article class="app-card"><p class="line"><b>${esc(k.customers?.full_name)}</b><span>${esc(k.outcome)}</span></p><small>${when(k.called_at)} · ${esc(k.profiles?.full_name)}</small><p>${esc(k.notes)}</p></article>`).join('')+'</div>');
   $('#x').onclick=()=>excel('calls',['Time','Staff','Customer','Phone','Outcome','Seconds','Reason','Notes','Next action'],calls.map(line)).catch(say);return}
  const fu=must(await db.from('follow_ups').select('*,customers(full_name,phone)').eq('status','pending').eq('assigned_to',me.id).order('due_at').limit(1000));
  if(page==='Dashboard'){
   const done=must(await db.from('calls').select('customer_id').eq('staff_id',me.id).gte('called_at',day(0).toISOString()));
   shell(page,'<div id="q"><div class="cards">'+[['Calls today',done.length],['People called today',new Set(done.map(k=>k.customer_id)).size],...Object.keys(range).map(p=>[p,fu.filter(f=>inside(f,p)).length])].map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')+'</div><h3>Call now: overdue and today</h3>'+rows(fu.filter(f=>inside(f,'Overdue')||inside(f,'Today')))+'</div>');
  }else{
   const list=fu.filter(f=>inside(f,page));
   shell(page,'<button class="p" id="x">Download this call list (Excel)</button><div id="q">'+rows(list)+'</div>');
   $('#x').onclick=()=>excel(page.toLowerCase().replace(/ /g,'-'),['Due','Customer','Phone','Reason','Called?','Notes'],list.map(f=>[when(f.due_at),f.customers?.full_name,f.customers?.phone,f.reason,'',''])).catch(say);
  }
  opens();
 }catch(x){shell(page,'');say(x)}
}
async function customer(id){
 const [c,calls,loans,staff]=(await Promise.all([db.from('customers').select('*').eq('id',id).single(),db.from('calls').select('*').eq('customer_id',id).order('called_at',{ascending:false}).limit(30),db.from('loan_balances').select('*').eq('customer_id',id),db.from('profiles').select('id,full_name').neq('role','customer').eq('active',true)])).map(must);
 const tel=p=>p?`<a class="call" href="tel:${esc(p)}">Call ${esc(p)}</a>`:'';
 shell(c.full_name,`${tel(c.phone)}${tel(c.alt_phone)}${loans.map(l=>`<div class="cards"><div>Balance<b>Ksh ${Number(l.balance).toLocaleString()}</b></div><div>Repaid<b>Ksh ${Number(l.repaid).toLocaleString()}</b></div></div>`).join('')}
 <h3>Record this call</h3><form><select name="outcome">${['Answered','Payment promised','Requested callback','No answer','Busy','Switched off','Wrong number','Loan inquiry','Payment confirmed','Other'].map(o=>`<option>${o}</option>`).join('')}</select><input name="reason" placeholder="Reason for call"><textarea name="notes" placeholder="What did the customer say?"></textarea><input name="next_action" placeholder="Next action"><label>Call again on<input name="due" type="datetime-local"></label><div class="seg">${[['Tomorrow',1],['In 3 days',3],['Next week',7],['In 2 weeks',14]].map(([t,n])=>`<button type="button" data-n="${n}">${t}</button>`).join('')}</div><label>Assign to<select name="to">${staff.map(s=>`<option value="${s.id}" ${s.id===me.id?'selected':''}>${esc(s.full_name)}</option>`).join('')}</select></label><button class="p">Save call</button></form>
 <h3>Previous calls</h3>${calls.map(k=>`<article class="app-card"><p class="line"><b>${esc(k.outcome)}</b><span>${when(k.called_at)}</span></p><p>${esc(k.notes)}</p></article>`).join('')||'<p>None.</p>'}`);
 const f=$('form'),client_id=crypto.randomUUID();let began,next;
 app.querySelectorAll('.call').forEach(a=>a.onclick=()=>{began=Date.now()});
 app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{const d=day(+b.dataset.n);d.setHours(9);f.due.value=d.toLocaleDateString('en-CA')+'T09:00'});
 f.onsubmit=async e=>{e.preventDefault();const{due,to,...v}=Object.fromEntries(new FormData(f));
  if(['Payment promised','Requested callback'].includes(v.outcome)&&!due)return say('Choose the date to call again.');
  const btn=f.querySelector('button.p');btn.disabled=true;
  try{const{error}=await db.from('calls').insert({...v,customer_id:id,client_id,duration_seconds:began?Math.min(86400,Math.round((Date.now()-began)/1000)):null});if(error&&error.code!=='23505')throw error;
   const old=must(await db.from('follow_ups').select('id').eq('customer_id',id).eq('status','pending')).map(x=>x.id).filter(x=>x!==next);
   if(due&&!next)next=must(await db.from('follow_ups').insert({customer_id:id,assigned_to:to,due_at:new Date(due).toISOString(),reason:v.next_action||v.outcome}).select('id').single()).id;
   if(old.length)must(await db.from('follow_ups').update({status:'completed'}).in('id',old));
   home();
  }catch(x){say(x);btn.disabled=false}};
}
start();
