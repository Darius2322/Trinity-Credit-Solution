const db=supabase.createClient('https://cumrlnlixpqjimmfetcz.supabase.co','sb_publishable_tW_9khAb9kOY67LBs_teog_tSjwYc63');
const app=document.getElementById('app'),$=s=>app.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const must=r=>{if(r.error)throw r.error;return r.data};
const data=f=>Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,v.trim()||null]));
const field=(n,l,a='')=>`<label>${l}<input name="${n}" ${a}></label>`;
let user;
function login(msg=''){
 app.innerHTML=`<h1>Trinity Credit Solution</h1><p>Apply for a loan and track your application.</p><form>${field('email','Email','type="email" required')}${field('password','Password (8+ characters)','type="password" minlength="8" required')}<button>Sign in</button><button type="button" id="up">Create account</button></form><p role="alert">${esc(msg)}</p>`;
 const f=$('form'),creds=()=>Object.fromEntries(new FormData(f));
 f.onsubmit=async e=>{e.preventDefault();const{error}=await db.auth.signInWithPassword(creds());error?login(error.message):start()};
 $('#up').onclick=async()=>{if(!f.reportValidity())return;const{error}=await db.auth.signUp({...creds(),options:{emailRedirectTo:location.origin}});login(error?error.message:'Check your email to confirm your account, then sign in.')};
}
function shell(html){app.innerHTML=`<nav><b>Trinity Credit</b><button id="out">Sign out</button></nav><p id="msg" role="alert"></p>${html}`;$('#out').onclick=async()=>{await db.auth.signOut();login()}}
function submit(fn){$('form').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;try{await fn(data(e.target));await start()}catch(x){$('#msg').textContent=x.code==='23505'?'This phone or ID number is already registered. Please contact Trinity Credit to link your account.':x.message;b.disabled=false}}}
async function start(){
 const{data:{session}}=await db.auth.getSession();if(!session)return login();user=session.user;
 try{
  const p=must(await db.from('profiles').select('role,active').eq('id',user.id).single());
  if(p.role!=='customer'||!p.active){shell('<p>This account cannot use the customer portal.</p>');return}
  const c=must(await db.from('customers').select('*').eq('user_id',user.id).maybeSingle());
  if(!c){shell(`<h2>Your details</h2><form>${field('full_name','Full name','required')}${field('phone','Phone number','type="tel" required')}${field('alt_phone','Alternative phone','type="tel"')}${field('national_id','National ID number','required')}${field('address','Physical address','required')}<button>Save and continue</button></form>`);
   return submit(async v=>{v.phone=v.phone.replace(/[\s-]/g,'');must(await db.from('customers').insert({...v,user_id:user.id,email:user.email}))})}
  const [apps,loans,products]=(await Promise.all([db.from('applications').select('*').order('created_at',{ascending:false}),db.from('loan_balances').select('*'),db.from('loan_products').select('id,name').eq('active',true)])).map(must);
  shell(`<h2>Welcome, ${esc(c.full_name)}</h2><p>Customer number ${esc(c.customer_no)}</p>
  <h3>My applications</h3>${apps.map(a=>`<p><b>${esc(a.reference)}</b> · ${Number(a.amount).toLocaleString()}<br>${esc(a.status.replace(/_/g,' '))}</p>`).join('')||'<p>No applications yet.</p>'}
  <h3>My loans</h3>${loans.map(l=>`<p>Balance ${esc(l.balance)} · Repaid ${esc(l.repaid)}</p>`).join('')||'<p>No loans yet.</p>'}
  <h3>Apply for a loan</h3><form>${products.length?`<label>Loan product<select name="product_id">${products.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>`:''}${field('amount','Amount requested','type="number" min="1" step="0.01" required')}${field('term_months','Repayment period (months)','type="number" min="1" step="1" required')}${field('purpose','Purpose of loan','required')}${field('employer','Employer or business','required')}${field('income','Monthly income','type="number" min="0" step="0.01" required')}${field('guarantor_name','Guarantor name (optional)')}${field('guarantor_phone','Guarantor phone (optional)','type="tel"')}<button>Submit application</button></form>`);
  submit(async({product_id,amount,term_months,...form_data})=>{must(await db.from('applications').insert({customer_id:c.id,product_id,amount,term_months,form_data,status:'received'}))});
 }catch(x){shell('');$('#msg').textContent=x.message}
}
start();
