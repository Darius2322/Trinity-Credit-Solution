(()=>{
const root=document.getElementById('app'),el=(t,p={})=>Object.assign(document.createElement(t),p);
const ymd=n=>new Date(Date.now()+n*864e5).toLocaleDateString('en-CA'),dmy=d=>d?d.split('-').reverse().join('/'):'';
const chips=input=>{const s=el('div',{className:'seg'});[['Today',0],['Tomorrow',1],['In 3 days',3],['Next week',7]].forEach(([t,n])=>s.append(el('button',{type:'button',textContent:t,onclick:()=>{input.value=ymd(n)}})));return s};
const bar=document.getElementById('bar');
if(bar){bar.querySelector('[data-a=me]').before(el('button',{type:'button',textContent:'◐',ariaLabel:'Change theme',onclick:()=>root.querySelector('.mode')?.click()}))}
async function remarkBox(host,id){
 const box=el('div',{className:'remark'}),note=el('textarea',{maxLength:60,rows:2,placeholder:'Remark, e.g. Will pay on 7th'}),date=el('input',{type:'date',min:ymd(0)}),msg=el('p'),list=el('div');
 const show=async()=>{const r=(await db.from('calls').select('notes,called_at').eq('customer_id',id).not('notes','is',null).order('called_at',{ascending:false}).limit(8)).data||[];list.replaceChildren(...r.map(k=>el('p',{className:'latest',textContent:`${new Date(k.called_at).toLocaleDateString('en-GB')}: ${k.notes}`})))};
 const save=el('button',{type:'button',className:'p',textContent:'Save remark',onclick:async()=>{
  const text=note.value.trim()||(date.value?'Call on '+dmy(date.value):'');if(!text)return msg.textContent='Type a remark or choose a date.';save.disabled=true;
  let r=await db.from('calls').insert({customer_id:id,outcome:'Remark',notes:text,next_action:date.value?'Call on '+date.value:null});
  if(!r.error&&date.value){await db.from('follow_ups').update({status:'completed'}).eq('customer_id',id).eq('status','pending');r=await db.from('follow_ups').insert({customer_id:id,assigned_to:me.id,due_at:new Date(date.value+'T09:00').toISOString(),reason:text})}
  save.disabled=false;msg.textContent=r.error?r.error.message:date.value?'Saved. Reminder set for '+dmy(date.value):'Remark saved.';if(!r.error){note.value='';date.value='';show()}}});
 box.append(el('h3',{textContent:'Remark and reminder date'}),note,el('label',{textContent:'Remind me on'}),date,chips(date),save,msg,list);host(box);show();
}
function run(){
 const menu=root.querySelector(':scope>header')||root.querySelector('.menu');
 if(menu&&!menu.querySelector('.mclose'))menu.prepend(el('button',{type:'button',className:'mclose',textContent:'✕ Close menu',onclick:()=>document.body.classList.remove('open')}));
 const top=root.querySelector('.top')||root.querySelector('nav');
 if(top&&bar&&!top.querySelector('.bell')){const b=el('button',{type:'button',className:'bell',ariaLabel:'Notifications',onclick:()=>bar.querySelector('[data-a=bell]').click()});b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/></svg><i></i>';const a=top.querySelector('.av');a?a.before(b):top.append(b);b.querySelector('i').textContent=bar.querySelector('i').textContent}
 const pick=root.querySelector('#pick'),note=root.querySelector('#notes');
 if(pick&&note&&!pick.dataset.up){pick.dataset.up=1;pick.className='remark';pick.hidden=false;note.after(pick);
  const due=pick.querySelector('#due'),save=pick.querySelector('#save');due.parentElement.firstChild.textContent='Remind me on';save.textContent='Save remark and date';
  note.addEventListener('input',()=>setTimeout(()=>{const m=pick.parentElement.textContent.match(/Reminder on (\d\d)\/(\d\d)\/(\d{4})/);if(m)due.value=`${m[3]}-${m[2]}-${m[1]}`;const x=note.parentElement.querySelectorAll('button');x.forEach(b=>{if(b.textContent==='Save remark and next')b.hidden=true})},0));
  let id;try{id=localStorage.lastCall}catch{}
  if(id)db.from('calls').select('notes').eq('customer_id',id).not('notes','is',null).order('called_at',{ascending:false}).limit(1).then(r=>{if(r.data?.[0]&&!root.querySelector('.dialer .latest'))root.querySelector('.dialer')?.append(el('p',{className:'latest',textContent:'Last remark: '+r.data[0].notes}))});
 }
 const back=root.querySelector('#body #back');
 if(back&&!back.dataset.r){back.dataset.r=1;db.from('loans').select('customer_id').eq('id',term).single().then(r=>{if(r.data&&back.isConnected)remarkBox(b=>(root.querySelector('#pay')||back).after(b),r.data.customer_id)})}
}
new MutationObserver(run).observe(root,{childList:true,subtree:true});run();
new MutationObserver(()=>{const d=document.querySelector('.drawer:not([data-p])');if(!d)return;d.dataset.p=1;const x=d.querySelector('.x');if(x)x.textContent='‹ Back';
 const no=[...d.querySelectorAll(':scope>small')].find(s=>s.textContent.startsWith('CUS-'));
 if(no&&typeof views!=='undefined')db.from('customers').select('id').eq('customer_no',no.textContent).single().then(r=>{if(r.data)remarkBox(b=>no.after(b),r.data.id)})
}).observe(document.body,{childList:true});
document.addEventListener('click',e=>{
 if(e.target.id!=='save'||!root.querySelector('#pick')||root.querySelector('[data-o].on'))return;
 const due=root.querySelector('#due').value;if(!due)return;
 e.stopPropagation();const pay=/pay|clear|lipa/i.test(root.querySelector('#notes').value);
 root.querySelector(`[data-o="${pay?'Will pay':'Call later'}"]`).click();root.querySelector('#save').click();
},true);
})();
