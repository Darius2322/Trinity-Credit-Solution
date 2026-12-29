(()=>{
const root=document.getElementById('app');
const make=(t,p={})=>Object.assign(document.createElement(t),p);
async function details(ref){
 const{data:a}=await db.from('applications').select('*,customers(full_name,phone,national_id,address)').eq('reference',ref).single();
 if(!a)return;
 document.querySelector('.drawer')?.remove();
 const d=make('aside',{className:'drawer'}),x=make('button',{className:'x',textContent:'Close',onclick:()=>d.remove()});
 d.append(x,make('h2',{textContent:a.reference}));
 Object.entries({...a.customers,amount:a.amount,term_months:a.term_months,...a.form_data,status:a.status}).forEach(([k,v])=>{const p=make('p');p.append(make('small',{textContent:k.replace(/_/g,' ')}),make('span',{textContent:v??'Not recorded'}));d.append(p)});
 document.body.append(d);
}
function staffForm(table){
 const f=make('form',{className:'newstaff'});
 f.innerHTML='<h3>Create staff account</h3><input name="full_name" placeholder="Full name" required maxlength="120"><input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Temporary password (12+ characters)" minlength="12" required autocomplete="new-password"><select name="role"><option value="follow_up_officer">Follow-up officer</option><option value="loan_officer">Loan officer</option><option value="manager">Manager</option><option value="admin">Administrator</option></select><button class="p">Create account</button><p role="status"></p>';
 f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button.p'),m=f.querySelector('[role=status]');b.disabled=true;
  const{error}=await db.functions.invoke('create-staff',{body:Object.fromEntries(new FormData(f))});
  if(error){let t=error.message;try{t=(await error.context.json()).error||t}catch{}m.textContent=t;b.disabled=false}else render()};
 table.before(f);
}
new MutationObserver(()=>{
 const up=root.querySelector('#up');if(up&&!up.hidden){up.hidden=true}
 const t=root.querySelector('#body table');
 if(typeof view!=='undefined'&&view==='Staff'&&t&&!root.querySelector('.newstaff'))staffForm(t.parentElement);
 root.querySelectorAll('tr:not(.app)').forEach(r=>{const c=[...r.cells].find(c=>c.textContent.startsWith('APP-'));if(!c)return;r.classList.add('app','link');r.onclick=e=>{if(!e.target.closest('select,input'))details(c.textContent)}});
}).observe(root,{childList:true,subtree:true});
})();
