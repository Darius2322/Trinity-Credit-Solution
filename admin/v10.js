(()=>{
const root=document.getElementById('app');
const el=(t,p={})=>Object.assign(document.createElement(t),p);
const icons={'Follow-ups':'M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',Penalties:'M12 3l10 18H2zM12 9v5M12 17v1'};
new MutationObserver(()=>{root.querySelectorAll('header [data-n]').forEach(b=>{if(!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${icons[b.dataset.n]}"/></svg>`)})}).observe(root,{childList:true,subtree:true});
document.addEventListener('submit',e=>{const f=e.target;if(!f.matches('.newstaff'))return;const p=f.querySelector('[name=password]').value;if(p.length<12){e.preventDefault();e.stopPropagation();f.querySelector('[role=status]').textContent=`Password is ${p.length} characters. It needs at least 12.`}},true);
async function actions(d){
 const ref=d.querySelector('h2').textContent,a=(await db.from('applications').select('*,customers(*)').eq('reference',ref).single()).data;if(!a)return;
 const msg=el('p'),dl=el('button',{textContent:'Download form',className:'p',onclick:async()=>{const l=(await db.from('loans').select('due_on').eq('application_id',a.id).maybeSingle()).data;fillForm({...a.customers,...a},l).catch(x=>msg.textContent=x.message)}});
 d.append(el('h3',{textContent:'Official use'}),dl);
 if(me.role!=='follow_up_officer'&&!['approved','rejected'].includes(a.status)){
  const amt=el('input',{type:'number',min:1,max:100000,value:a.amount});
  const set=async(status,extra={})=>{if(!confirm(`Mark ${ref} as ${status.replace('_',' ')}?`))return;const{data,error}=await db.from('applications').update({status,...extra}).eq('id',a.id).select('id');if(error||!data.length){msg.textContent=error?error.message:'You do not have permission.';return}d.remove();render()};
  d.append(el('small',{textContent:'Approved amount (Ksh)'}),amt,el('button',{textContent:'Mark received',onclick:()=>set('under_review')}),el('button',{textContent:'Approve',className:'p',onclick:()=>set('approved',{approved_amount:amt.value})}),el('button',{textContent:'Reject',onclick:()=>set('rejected')}));
 }
 d.append(msg);
}
new MutationObserver(()=>{const d=document.querySelector('.drawer:not([data-a])');if(d&&d.querySelector('h2')?.textContent.startsWith('APP-')){d.dataset.a=1;actions(d)}}).observe(document.body,{childList:true});
})();
