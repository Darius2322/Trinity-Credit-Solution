const db=supabase.createClient(CONFIG.url,CONFIG.key);
const app=document.getElementById('app'),$=s=>app.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const must=r=>{if(r.error)throw r.error;return r.data};
const data=f=>Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,v.trim()||null]));
const F=(n,l,a='required')=>`<label>${l}<input name="${n}" maxlength="120" ${a}></label>`,S=(n,l,o)=>`<label>${l}<select name="${n}">${o.map(x=>`<option>${x}</option>`).join('')}</select></label>`,G=(t,h)=>`<fieldset><legend>${t}</legend>${h}</fieldset>`;
const say=x=>{$('#msg').textContent=x.message||x};
const when=v=>v?new Date(v).toLocaleString():'None yet';
const ksh=n=>'Ksh '+Number(n).toLocaleString();
const words=n=>{n=Math.floor(n);const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],t=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'],f=x=>x<20?a[x]:x<100?t[x/10|0]+(x%10?' '+a[x%10]:''):x<1000?a[x/100|0]+' Hundred'+(x%100?' and '+f(x%100):''):x<1e6?f(x/1000|0)+' Thousand'+(x%1000?' '+f(x%1000):''):f(x/1e6|0)+' Million'+(x%1e6?' '+f(x%1e6):'');return f(n)+' Shillings Only'};
let user,tab='My applications';
function login(msg=''){
 app.innerHTML=`<h1>Trinity Credit Solutions</h1><p>Apply for a loan and track your application.</p><form>${F('email','Email','type="email" required')}${F('password','Password (8+ characters)','type="password" minlength="8" required')}<button>Sign in</button><button type="button" id="up">Create account</button></form><p role="alert">${esc(msg)}</p>`;
 const f=$('form'),creds=()=>Object.fromEntries(new FormData(f));
 f.onsubmit=async e=>{e.preventDefault();const{error}=await db.auth.signInWithPassword(creds());error?login(error.message):start()};
 $('#up').onclick=async()=>{if(!f.reportValidity())return;const{error}=await db.auth.signUp({...creds(),options:{emailRedirectTo:location.origin}});login(error?error.message:'Check your email to confirm your account, then sign in.')};
}
function shell(html){app.innerHTML=`<nav><b>Trinity Credit</b></nav><p id="msg" role="alert"></p>${html}`}
async function start(){
 const{data:{session}}=await db.auth.getSession();if(!session)return login();user=session.user;
 try{
  const p=must(await db.from('profiles').select('role,active').eq('id',user.id).single());
  if(p.role!=='customer'||!p.active){shell('<p>This account cannot use the customer portal. <button id="o">Sign out</button></p>');$('#o').onclick=async()=>{await db.auth.signOut();login()};return}
  const c=must(await db.from('customers').select('*').eq('user_id',user.id).maybeSingle());
  if(!c){shell(`<h2>Your details</h2><form>${F('full_name','Full name')}${F('phone','Phone number','type="tel" required')}${F('national_id','National ID number')}${F('address','Physical address')}<button>Save and continue</button></form>`);
   $('form').onsubmit=async e=>{e.preventDefault();const v=data(e.target);v.phone=v.phone.replace(/[\s-]/g,'');const{error}=await db.from('customers').insert({...v,user_id:user.id,email:user.email});error?say(error.code==='23505'?'This phone or ID is already registered. Contact Trinity Credit.':error):start()};return}
  dashboard(c,...(await Promise.all([db.from('applications').select('*').order('created_at',{ascending:false}),db.from('loans').select('*'),db.from('loan_balances').select('*'),db.from('transactions').select('*').order('created_at',{ascending:false}),db.rpc('my_contact_summary')])).map(must));
 }catch(x){shell('');say(x)}
}
function dashboard(c,apps,loans,bals,tx,contact){
 const due=bals.reduce((s,b)=>s+Number(b.balance),0),paid=bals.reduce((s,b)=>s+Number(b.repaid),0),step=s=>({received:1,under_review:2,documents_pending:2,approved:3,rejected:3})[s]||0;
 const card=a=>`<article class="app-card ${a.status}"><header><b>${esc(a.reference)}</b><span>${esc(a.status.replace(/_/g,' '))}</span></header><h2>${ksh(a.amount)}</h2><p>${a.term_months||'?'} month(s) · applied ${new Date(a.created_at).toLocaleDateString()}<br>Serial ${esc(a.serial)}</p><div class="flow">${['Received','Review','Decision'].map((t,i)=>`<i class="${step(a.status)>i?'on':''}">${t}</i>`).join('')}</div><button data-dl="${a.id}">Download form</button></article>`;
 const kind={disbursement:'Loan sent to you',repayment:'Payment received',charge:'Charge',adjustment:'Adjustment',write_off:'Written off'};
 const sections={
 'My applications':apps.map(card).join('')||'<p>No applications yet.</p>',
 'Apply':`<button id="blank">Download blank form to fill by hand</button><form id="apply">${G('A. Applicant details',S('marital_status','Marital status',['Single','Married','Divorced','Widowed'])+F('date_of_birth','Date of birth','type="date" required')+F('occupation','Occupation')+F('mpesa_number','Official M-Pesa number','type="tel" required')+F('business_duration','Duration in business','')+F('kra_pin','KRA PIN (if available)','')+F('previous_occupation','Previous occupation','')+F('house_rent','House rent','')+F('kin_name','Next of kin name')+F('kin_contact','Next of kin contact')+F('spouse_name','Spouse name','')+F('spouse_contact','Spouse contact','')+F('spouse_occupation','Spouse occupation',''))}${G('B. Loan details',F('amount','Loan amount (Ksh 1,000 to 100,000)','type="number" min="1000" max="100000" required')+S('term_months','Duration in months',[1,2,3])+S('repayment','Repayment mode',['Daily','Weekly'])+F('purpose','Loan purpose')+F('security_description','Description of security')+F('security_value','Value of security (at least 3 times the loan)','type="number" min="3000" required')+'<label><span><input type="checkbox" name="tuzidi"> Tick for Tuzidi Loan Form (Ksh 500)</span></label>')}${G('C. Guarantor details',F('guarantor_name','Full name')+F('guarantor_id','ID or passport number')+F('guarantor_occupation','Occupation')+F('guarantor_phone','Phone number','type="tel" required')+F('guarantor_address','Physical address')+F('guarantor_relationship','Relationship to you'))}<label><span><input type="checkbox" id="agree" required> I agree to the terms on the form: 15% interest per month (flat), non-refundable application fee, 5% late penalty, and security may be sold on default.</span></label><button>Submit application</button></form>`,
 'Loans & balance':`<div class="cards"><div>Remaining<b>${ksh(due)}</b></div><div>Paid<b>${ksh(paid)}</b></div></div>`+(loans.map(l=>`<article class="app-card"><header><b>${esc(l.reference)}</b><span>${esc(l.status)}</span></header><p>Balance ${ksh(bals.find(b=>b.loan_id===l.id)?.balance||0)} · due ${esc(l.due_on)}</p>${tx.filter(t=>t.loan_id===l.id).map(t=>`<p class="line"><span>${new Date(t.created_at).toLocaleDateString()} · ${kind[t.kind]}</span><b>${ksh(t.amount)}</b></p>`).join('')}</article>`).join('')||'<p>No loans yet.</p>')+'<div class="pay"><b>Pay by M-Pesa: Buy Goods Till 719108</b><br>Recipient shows as QUICKNET COMPUTER SOLUTIONS<br>0718 383 483 / 0742 465 475</div>',
 'Follow-up':`<div class="cards"><div>Times called<b>${contact?.calls||0}</b></div></div><article class="app-card"><p class="line"><span>Last call</span><b>${when(contact?.last_call)}</b></p><p class="line"><span>Next follow-up</span><b>${when(contact?.next_follow_up)}</b></p></article>`,
 'Settings':`<article class="app-card">${[['Name',c.full_name],['Customer number',c.customer_no],['Phone',c.phone],['ID',c.national_id],['Email',user.email]].map(([k,v])=>`<p class="line"><span>${k}</span><b>${esc(v)}</b></p>`).join('')}</article><p>To change your name, phone or ID, contact Trinity Credit.</p><a class="call" href="reset.html">Change password</a><button id="out">Sign out</button>`};
 shell(`<div class="menu">${Object.keys(sections).map(n=>`<button data-t="${n}">${n}</button>`).join('')}</div>${Object.entries(sections).map(([n,h])=>`<section data-s="${n}">${h}</section>`).join('')}`);
 const go=()=>{app.querySelectorAll('[data-s]').forEach(s=>s.hidden=s.dataset.s!==tab);app.querySelectorAll('[data-t]').forEach(b=>b.className=b.dataset.t===tab?'on':'')};
 app.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;go()});go();
 const dl=(a)=>fillForm(a&&{...c,...a},a&&loans.find(l=>l.application_id===a.id)).catch(say);
 $('#blank').onclick=()=>dl(null);app.querySelectorAll('[data-dl]').forEach(b=>b.onclick=()=>dl(apps.find(a=>a.id===b.dataset.dl)));
 $('#out').onclick=async()=>{await db.auth.signOut();login()};
 const f=$('#apply'),sets=[...f.querySelectorAll('fieldset')],send=f.querySelector('button'),agree=$('#agree').closest('label');
 send.insertAdjacentHTML('beforebegin','<button type="button" id="back">Back</button><button type="button" id="next">Next</button>');
 let i=0;const step3=()=>{sets.forEach((s,n)=>s.hidden=n!==i);$('#back').hidden=!i;$('#next').hidden=i===2;send.hidden=agree.hidden=i!==2};step3();
 $('#back').onclick=()=>{i--;step3()};$('#next').onclick=()=>{if([...sets[i].querySelectorAll('input,select')].every(x=>x.reportValidity())){i++;step3();f.scrollIntoView()}};
 f.onsubmit=async e=>{e.preventDefault();if(i<2)return;const{amount,term_months,...d}=data(f);
  if(+d.security_value<3*amount)return say('Security must be worth at least 3 times the loan.');
  d.amount_words=words(amount);d.security_words=words(d.security_value);send.disabled=true;
  const r=await db.from('applications').insert({customer_id:c.id,amount,term_months,form_data:d,status:'received'}).select().single();
  if(r.error){send.disabled=false;return say(r.error)}
  tab='My applications';
  shell(`<article class="app-card approved success"><h2>Application submitted</h2><p class="line"><span>Application number</span><b>${esc(r.data.reference)}</b></p><p class="line"><span>Serial number</span><b>${esc(r.data.serial)}</b></p><h3>Still to do in person</h3><ul><li>Sign the form (you and your guarantor)</li><li>Put your left thumbprint</li><li>Attach 1 passport photo</li><li>Bring your original ID</li><li>Attach a copy of your guarantor's ID</li><li>Attach a photo of the security, taken today</li><li>Pay the non-refundable application fee</li></ul><button id="get">Download my filled form</button><button id="done">Go to my applications</button></article>`);
  $('#get').onclick=()=>fillForm({...c,...r.data}).catch(say);$('#done').onclick=start};
}
start();
