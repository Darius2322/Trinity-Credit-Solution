const db=supabase.createClient('https://cumrlnlixpqjimmfetcz.supabase.co','sb_publishable_tW_9khAb9kOY67LBs_teog_tSjwYc63');
const app=document.getElementById('app'),$=s=>app.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const must=r=>{if(r.error)throw r.error;return r.data};
const when=d=>new Date(d).toLocaleString();
const list=(a,f)=>a.length?a.map(f).join(''):'<p>None.</p>';
let me;
const fail=e=>{$('#msg').textContent=e.message};
function login(msg=''){
 app.innerHTML=`<h2>Trinity Follow-Up</h2><form><input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Password" required><button>Sign in</button></form><p>${esc(msg)}</p>`;
 $('form').onsubmit=async e=>{e.preventDefault();const{error}=await db.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)));error?login(error.message):start()};
}
async function start(){
 const{data:{session}}=await db.auth.getSession();if(!session)return login();
 const{data}=await db.from('profiles').select('*').eq('id',session.user.id).single();
 if(!data?.active||data.role==='customer'){await db.auth.signOut();return login('No staff access.')}
 me=data;home();
}
function shell(html){app.innerHTML=`<nav><button id="home">Queue</button><button id="out">Sign out</button></nav><p id="msg" role="alert"></p>${html}`;$('#home').onclick=()=>home();$('#out').onclick=async()=>{await db.auth.signOut();login()}}
const open=()=>app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>customer(b.dataset.c,b.dataset.f).catch(fail));
async function home(){
 shell('<h2>Call queue</h2><form><input name="t" placeholder="Name, phone, ID or customer number" required><button>Search</button></form><div id="res"></div><div id="q">Loading…</div>');
 $('form').onsubmit=async e=>{e.preventDefault();const s=e.target.t.value.replace(/[,()%*\\"]/g,'').trim();try{const r=must(await db.from('customers').select('id,full_name,phone').or(['full_name','phone','national_id','customer_no'].map(c=>`${c}.ilike.%${s}%`).join(',')).limit(20));$('#res').innerHTML=list(r,c=>`<button class="row" data-c="${c.id}">${esc(c.full_name)} · ${esc(c.phone)}</button>`);open()}catch(x){fail(x)}};
 try{
  const r=must(await db.from('follow_ups').select('*,customers(full_name)').eq('status','pending').eq('assigned_to',me.id).order('due_at').limit(200));
  const a=new Date().setHours(0,0,0,0),b=new Date().setHours(23,59,59,999);
  const group=(title,f)=>{const x=r.filter(i=>f(new Date(i.due_at)));return`<h3>${title} (${x.length})</h3>`+list(x,i=>`<button class="row" data-c="${i.customer_id}" data-f="${i.id}">${esc(i.customers?.full_name)} · ${esc(when(i.due_at))}<br>${esc(i.reason)}</button>`)};
  $('#q').innerHTML=group('Overdue',d=>d<a)+group('Today',d=>d>=a&&d<=b)+group('Upcoming',d=>d>b);open();
 }catch(x){fail(x)}
}
async function customer(id,fid){
 const [c,calls,apps,loans,staff]=(await Promise.all([db.from('customers').select('*').eq('id',id).single(),db.from('calls').select('*').eq('customer_id',id).order('called_at',{ascending:false}).limit(30),db.from('applications').select('reference,status,amount').eq('customer_id',id),db.from('loan_balances').select('*').eq('customer_id',id),db.from('profiles').select('id,full_name').neq('role','customer').eq('active',true)])).map(must);
 const tel=p=>p?`<a class="call" href="tel:${esc(p)}">Call ${esc(p)}</a>`:'';
 const outcomes=['Answered','No answer','Busy','Switched off','Wrong number','Requested callback','Loan inquiry','Payment promised','Payment confirmed','Other'];
 shell(`<h2>${esc(c.full_name)}</h2>${tel(c.phone)}${tel(c.alt_phone)}
 <h3>Applications</h3>${list(apps,a=>`<p>${esc(a.reference)} · ${esc(a.status)} · ${esc(a.amount)}</p>`)}
 <h3>Loan balances</h3>${list(loans,l=>`<p>Balance ${esc(l.balance)} · repaid ${esc(l.repaid)}</p>`)}
 <h3>Log call</h3><form><select name="outcome">${outcomes.map(o=>`<option>${o}</option>`).join('')}</select><input name="reason" placeholder="Reason for call"><textarea name="notes" placeholder="Customer response and notes"></textarea><input name="next_action" placeholder="Next action"><label>Next follow-up<input name="due" type="datetime-local"></label><label>Assign to<select name="to">${staff.map(s=>`<option value="${s.id}" ${s.id===me.id?'selected':''}>${esc(s.full_name||s.id.slice(0,8))}</option>`).join('')}</select></label><button>Save</button></form>
 <h3>Previous calls</h3>${list(calls,k=>`<p><b>${esc(k.outcome)}</b> · ${esc(when(k.called_at))}<br>${esc(k.notes)}</p>`)}`);
 const client_id=crypto.randomUUID();
 let scheduled=false;
 $('form').onsubmit=async e=>{e.preventDefault();const btn=e.target.querySelector('button');btn.disabled=true;
  try{const{due,to,...v}=Object.fromEntries(new FormData(e.target));
   const{error}=await db.from('calls').insert({...v,customer_id:id,client_id});if(error&&error.code!=='23505')throw error;
   if(due&&!scheduled){must(await db.from('follow_ups').insert({customer_id:id,assigned_to:to,due_at:new Date(due).toISOString(),reason:v.next_action||v.reason}));scheduled=true}
   if(fid)must(await db.from('follow_ups').update({status:'completed'}).eq('id',fid));
   home();
  }catch(x){fail(x);btn.disabled=false}};
}
start();
