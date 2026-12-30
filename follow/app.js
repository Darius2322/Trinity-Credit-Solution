const db=supabase.createClient(CONFIG.url,CONFIG.key);
const app=document.getElementById('app'),$=s=>app.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const must=r=>{if(r.error)throw r.error;return r.data};
const when=d=>d?new Date(d).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'—';
const day=n=>new Date(new Date().setHours(0,0,0,0)+n*864e5);
const av=n=>`<span class="face">${esc(String(n||'?').split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase())}</span>`;
const MENU={Dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',Calls:'M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',Customers:'M16 20v-2a4 4 0 0 0-8 0v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',History:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2'};
const LISTS=['Call today','Paying today','Paying tomorrow','Not paid yet','Overdue','Next 7 days','Later'];
let me,page='Dashboard',sub='Call today',queue=[],at=null;
const say=x=>{$('#msg').textContent=x.message||x};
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
 app.innerHTML=`<header><b>Follow-Up</b>${Object.entries(MENU).map(([n,d])=>`<button data-p="${n}" ${n===page?'aria-current="page"':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${d}"/></svg>${n}</button>`).join('')}<button id="out">Sign out</button></header><main><div class="top"><small>${esc(title)}</small><div class="av">${esc((me.full_name||'Me').slice(0,2).toUpperCase())}</div></div>${page==='Calls'?`<div class="seg sub">${LISTS.map(l=>`<button data-l="${l}" class="${l===sub?'on':''}">${l}</button>`).join('')}</div>`:''}<h2>${esc(title)}</h2><p id="msg" role="alert"></p>${html}</main>`;
 app.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{page=b.dataset.p;at=null;home()});
 app.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{sub=b.dataset.l;at=null;home()});
 $('#out').onclick=async()=>{await db.auth.signOut();login()};
}
async function lists(){
 const[fu,bal,done]=(await Promise.all([db.from('follow_ups').select('*,customers(full_name,phone)').eq('status','pending').eq('assigned_to',me.id).order('due_at').limit(1000),db.from('loan_balances').select('*').gt('balance',0).eq('repaid',0).limit(1000),db.from('calls').select('customer_id').eq('staff_id',me.id).neq('outcome','Initiated').gte('called_at',day(0).toISOString())])).map(must);
 const ids=bal.map(b=>b.customer_id),unpaid=ids.length?must(await db.from('customers').select('id,full_name,phone').in('id',ids)):[];
 const called=new Set(done.map(k=>k.customer_id));
 const item=(f,why)=>({id:f.customer_id,name:f.customers?.full_name,phone:f.customers?.phone,why:why||f.reason,due:f.due_at});
 const span=(a,b,why)=>fu.filter(f=>{const t=new Date(f.due_at);return(a===null||t>=day(a))&&(b===null||t<day(b))}).map(f=>item(f,why&&`${why} · ${f.reason||''}`));
 const L={'Paying today':span(0,1),'Paying tomorrow':span(1,2),'Not paid yet':unpaid.map(c=>({id:c.id,name:c.full_name,phone:c.phone,why:'No payment made yet'})),Overdue:span(null,0),'Next 7 days':span(2,9),Later:span(9,null)};
 const seen=new Set();
 L['Call today']=[...L.Overdue,...L['Paying today'],...span(1,2,'Reminder: due tomorrow'),...L['Not paid yet']].filter(x=>{const skip=seen.has(x.id)||called.has(x.id)||(x.why==='No payment made yet'&&fu.some(f=>f.customer_id===x.id&&new Date(f.due_at)>=day(2)));seen.add(x.id);return!skip});
 return{L,called};
}
const rows=list=>list.length?list.map((x,i)=>`<button class="row person" data-i="${i}">${av(x.name)}<span><b>${esc(x.name)}</b><br>${esc(x.phone)}<br><small>${esc(x.why)}${x.due?' · '+when(x.due):''}</small></span></button>`).join(''):'<p class="mut">Nobody on this list.</p>';
const opens=list=>app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{queue=list;dial(+b.dataset.i).catch(say)});
async function excel(name,head,body){
 if(!window.XLSX)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('Could not load the Excel tool'));document.head.append(s)});
 const sheet=XLSX.utils.aoa_to_sheet([head,...body]);sheet['!cols']=head.map(()=>({wch:22}));const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,sheet,'Trinity');XLSX.writeFile(book,name+'-'+new Date().toLocaleDateString('en-CA')+'.xlsx');
}
async function home(){
 try{
  if(page==='Customers'){shell(page,'<form><input name="t" placeholder="Name, phone, ID or customer number" required><button>Search</button></form><div id="res"></div>');
   $('form').onsubmit=async e=>{e.preventDefault();const s=e.target.t.value.replace(/[,()%*\\"]/g,'').trim();try{const r=must(await db.from('customers').select('id,full_name,phone').or(['full_name','phone','national_id','customer_no'].map(c=>`${c}.ilike.%${s}%`).join(',')).limit(30)).map(c=>({id:c.id,name:c.full_name,phone:c.phone,why:'Search'}));$('#res').innerHTML=rows(r);opens(r)}catch(x){say(x)}};return}
  if(page==='History'){
   const calls=must(await db.from('calls').select('*,customers(full_name,phone),profiles(full_name)').order('called_at',{ascending:false}).limit(1000));
   shell(page,'<button class="p" id="x">Download Excel</button><div id="q">'+calls.map(k=>`<article class="app-card"><p class="line"><b>${esc(k.customers?.full_name)}</b><span>${esc(k.outcome)}</span></p><small>${when(k.called_at)} · ${esc(k.profiles?.full_name)}</small><p>${esc(k.notes)}</p></article>`).join('')+'</div>');
   $('#x').onclick=()=>excel('calls',['Time','Staff','Customer','Phone','Outcome','Seconds','Notes','Next action'],calls.map(k=>[when(k.called_at),k.profiles?.full_name,k.customers?.full_name,k.customers?.phone,k.outcome,k.duration_seconds??'',k.notes,k.next_action])).catch(say);return}
  const{L,called}=await lists();
  if(page==='Dashboard'){
   shell(page,'<div id="q"><div class="cards">'+[['Called today',called.size],...LISTS.map(l=>[l,L[l].length])].map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')+'</div><button class="p" id="go">Start calling</button></div>');
   $('#go').onclick=()=>{page='Calls';sub='Call today';home()};return}
  const list=L[sub];
  shell(sub,`<div id="q"><p class="mut">${list.length} to call · ${called.size} called today</p><button class="p" id="go" ${list.length?'':'disabled'}>Start calling</button> <button id="x">Excel</button>${rows(list)}</div>`);
  opens(list);
  $('#go').onclick=()=>{queue=list;dial(0).catch(say)};
  $('#x').onclick=()=>excel(sub.toLowerCase().replace(/ /g,'-'),['Customer','Phone','Why','Date','Result','Notes'],list.map(x=>[x.name,x.phone,x.why,x.due?when(x.due):'','',''])).catch(say);
 }catch(x){shell(page,'');say(x)}
}
async function dial(i){
 if(i>=queue.length){at=null;shell('List finished','<p>You have reached the end of this list.</p><button class="p" id="end">Back to lists</button>');$('#end').onclick=()=>{page='Calls';home()};return}
 at=i;const x=queue[i];
 const[c,calls,loans]=(await Promise.all([db.from('customers').select('*').eq('id',x.id).single(),db.from('calls').select('*').eq('customer_id',x.id).order('called_at',{ascending:false}).limit(10),db.from('loan_balances').select('*').eq('customer_id',x.id)])).map(must);
 shell(`${i+1} of ${queue.length}`,`<div class="track"><b></b></div><article class="app-card dialer">${av(c.full_name)}<h2>${esc(c.full_name)}</h2><p>${esc(c.phone)}</p><p class="mut">${esc(x.why)}</p>${loans.map(l=>`<p>Balance <b>Ksh ${Number(l.balance).toLocaleString()}</b> · paid Ksh ${Number(l.repaid).toLocaleString()}</p>`).join('')}<a class="call" href="tel:${esc(c.phone)}">Call now</a>${c.alt_phone?`<a class="call" href="tel:${esc(c.alt_phone)}">Call ${esc(c.alt_phone)}</a>`:''}</article>
 <textarea id="notes" placeholder="Notes (what did you agree?)"></textarea><h3>Result</h3><div class="results">${['Paid','Will pay','Call later','No answer','Not reachable','Wrong number'].map(o=>`<button data-o="${o}">${o}</button>`).join('')}</div>
 <div id="pick" hidden><div class="seg">${[['Tomorrow',1],['In 3 days',3],['Next week',7]].map(([t,n])=>`<button data-n="${n}">${t}</button>`).join('')}</div><label>Or choose the date<input id="due" type="date"></label><button class="p" id="save">Save and next</button></div>
 <p><button id="prev" ${i?'':'disabled'}>Previous</button> <button id="skip">Skip</button></p><h3>Earlier calls</h3>${calls.map(k=>`<p class="line"><span>${esc(k.outcome)} ${esc(k.notes)}</span><small>${when(k.called_at)}</small></p>`).join('')||'<p>None.</p>'}`);
 $('.track b').style.width=Math.round((i+1)*100/queue.length)+'%';
 let row,began,outcome;
 app.querySelectorAll('a.call').forEach(a=>a.onclick=()=>{if(row)return;began=Date.now();row=db.from('calls').insert({customer_id:c.id,outcome:'Initiated',reason:x.why}).select('id').single().then(r=>{if(r.error){say(r.error);row=null;return}return r.data.id})});
 const save=async(due)=>{const all=app.querySelectorAll('button');all.forEach(b=>b.disabled=true);
  try{const v={outcome,notes:$('#notes').value.trim()||null,next_action:due?'Call on '+due:null,duration_seconds:began?Math.min(86400,Math.round((Date.now()-began)/1000)):null};
   const id=await row;
   if(id)must(await db.from('calls').update(v).eq('id',id).select('id').single());else must(await db.from('calls').insert({...v,customer_id:c.id,reason:x.why}));
   const old=must(await db.from('follow_ups').select('id').eq('customer_id',c.id).eq('status','pending')).map(f=>f.id);
   if(due)must(await db.from('follow_ups').insert({customer_id:c.id,assigned_to:me.id,due_at:new Date(due+'T09:00').toISOString(),reason:outcome}));
   if(old.length)must(await db.from('follow_ups').update({status:'completed'}).in('id',old));
   setTimeout(()=>dial(i+1).catch(say),900);
  }catch(e){say(e);all.forEach(b=>b.disabled=false)}};
 app.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{outcome=b.dataset.o;app.querySelectorAll('[data-o]').forEach(o=>o.className=o===b?'on':'');const needs=outcome==='Will pay'||outcome==='Call later';$('#pick').hidden=!needs;if(!needs)save()});
 app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{$('#due').value=day(+b.dataset.n).toLocaleDateString('en-CA')});
 $('#save').onclick=()=>{const d=$('#due').value;if(!d||d<day(0).toLocaleDateString('en-CA'))return say('Choose today or a later date.');save(d)};
 $('#prev').onclick=()=>dial(i-1).catch(say);$('#skip').onclick=()=>dial(i+1).catch(say);
 scrollTo(0,0);
}
start();
