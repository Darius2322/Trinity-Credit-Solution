(()=>{
const root=document.getElementById('app'),el=(t,p={})=>Object.assign(document.createElement(t),p);
const loans=typeof views==='undefined'&&typeof dial!=='function';
const TERMS=['Loan is repayable within agreed duration (Maximum 3 months).','Interest is charged at 15% per month.','Late payment penalty: 5% of Repayment amount per day/Week (depending on agreed repayment plan).','Security must be at least 3 Times Loan Value.','In case of default, security will be sold to recover the loan balance.','One must clear any outstanding loan to qualify for another loan. No Top-Ups Allowed.','Loan is processed and disbursed within 24 working hours upon submission of complete documents.','Loan Application Fee is Ksh 500 (Tuzidi-Ksh5000)','Both Applicant and Guarantor must sign this form.','Loan disbursement is done from BANK to the Registered Client Number/Account-NO CASH and also repayment is to Company Till No i.e TILL NO: 719108'];
const field=(label,attrs)=>`<label>${label}<input ${attrs} required></label>`;
if(loans){
 const signup=()=>{
  history.pushState({signup:1},'');
  app.innerHTML=`<h1>Create account</h1><form>${field('Full name','name="full_name" maxlength="120"')}${field('Email','name="email" type="email"')}${field('Password (8+ characters)','name="password" type="password" minlength="8" autocomplete="new-password"')}${field('Confirm password','name="again" type="password" minlength="8" autocomplete="new-password"')}<div class="terms"><b>Terms and conditions</b><ol>${TERMS.map(t=>`<li>${t}</li>`).join('')}</ol></div><label class="agree"><input type="checkbox" required><span>I have read and accept the terms and conditions</span></label><button>Create account</button><button type="button" id="backin">Back to sign in</button></form><p role="alert"></p>`;
  const f=app.querySelector('form'),msg=app.querySelector('[role=alert]');
  app.querySelector('#backin').onclick=()=>history.back();
  f.onsubmit=async e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f));if(v.password!==v.again){msg.textContent='The two passwords do not match.';return}
   const b=f.querySelector('button');b.disabled=true;
   const{error}=await db.auth.signUp({email:v.email,password:v.password,options:{emailRedirectTo:location.origin,data:{full_name:v.full_name,terms_ok:true}}});
   b.disabled=false;if(error){msg.textContent=error.message;return}login('Check your email to confirm your account, then sign in.')};
 };
 login=function(msg=''){
  app.innerHTML=`<h1>Trinity Credit Solutions</h1><form>${field('Email','name="email" type="email"')}${field('Password','name="password" type="password"')}<button>Sign in</button><button type="button" id="new">Create account</button></form><p role="alert">${esc(msg)}</p>`;
  const f=app.querySelector('form');
  f.onsubmit=async e=>{e.preventDefault();const{error}=await db.auth.signInWithPassword(Object.fromEntries(new FormData(f)));error?login(error.message):start()};
  app.querySelector('#new').onclick=signup;
 };
 addEventListener('popstate',()=>{if(app.querySelector('#backin'))login()});
 new MutationObserver(async()=>{const b=document.querySelector('#gate button.p:not([data-a])');if(!b)return;b.dataset.a=1;if((await db.auth.getUser()).data.user?.user_metadata?.terms_ok)b.click()}).observe(document.body,{childList:true});
}
function passwordToggle(link){
 const open=el('button',{type:'button',className:'pwtoggle',textContent:'Change password'}),f=el('form',{className:'pwform',hidden:true});
 f.innerHTML=field('New password','name="a" type="password" minlength="8" autocomplete="new-password"')+field('Confirm new password','name="b" type="password" minlength="8" autocomplete="new-password"')+'<label class="agree"><input type="checkbox" class="see"><span>Show passwords</span></label><button class="p">Save new password</button><p></p>';
 open.onclick=()=>{f.hidden=!f.hidden;open.classList.toggle('on',!f.hidden)};
 f.querySelector('.see').onchange=e=>f.querySelectorAll('input:not(.see)').forEach(i=>i.type=e.target.checked?'text':'password');
 f.onsubmit=async e=>{e.preventDefault();const v=new FormData(f),m=f.querySelector('p');if(v.get('a')!==v.get('b'))return m.textContent='The two passwords do not match.';
  const{error}=await db.auth.updateUser({password:v.get('a')});m.textContent=error?error.message:'Password changed.';if(!error)f.reset()};
 link.replaceWith(open,f);
}
const colour=t=>/^(approved|completed|active|successful|paid|allowed)$/.test(t)?'g':/^(rejected|overdue|written off|written_off|suspended|cancelled)$/.test(t)?'r':/^(received|under review|under_review|documents pending|documents_pending|pending|draft|awaiting disbursement|awaiting_disbursement|will pay|call later)$/.test(t)?'a':'';
function run(){
 document.querySelectorAll('a[href="reset.html"].call,.drawer a[href="reset.html"]').forEach(passwordToggle);
 document.querySelectorAll('.drawer:not(.profile) .pic').forEach(p=>p.closest('.drawer').classList.add('profile'));
 document.querySelectorAll('.app-card header span,.pill,td,td select,.tag').forEach(n=>{if(n.tagName==='TD'&&n.children.length)return;const c=colour((n.tagName==='SELECT'?n.value:n.textContent).trim().toLowerCase());if(c){if(n.dataset.st!==c)n.dataset.st=c}else if(n.dataset.st)delete n.dataset.st});
}
const o=new MutationObserver(run);o.observe(root,{childList:true,subtree:true});o.observe(document.body,{childList:true});run();
})();
