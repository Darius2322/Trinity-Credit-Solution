(()=>{
const BASE=['Paid','Will pay','Successful','Call later','No answer','Not reachable','Wrong number','Out of service','Did not attend'],OK=['Paid','Will pay','Successful','Payment promised','Payment confirmed','Answered'];
const custom=()=>{try{return JSON.parse(localStorage.statuses||'[]')}catch{return[]}};
const empty=t=>`<p class="mut">${t}</p>`;
let filter='All';
const today=async ids=>{const m=new Map();if(!ids.length)return m;must(await db.from('calls').select('customer_id,outcome,called_at').in('customer_id',ids).neq('outcome','Initiated').gte('called_at',day(0).toISOString()).order('called_at')).forEach(k=>{const p=m.get(k.customer_id);m.set(k.customer_id,{s:k.outcome,altered:!!p&&(p.altered||p.s!==k.outcome)})});return m};
const original=home;
home=async function(){
 if(page!=='Calls')return original();
 try{
  const{L}=await lists();let list=L[sub];
  if(sub==='Call today'){const done=must(await db.from('calls').select('customer_id,customers(full_name,phone)').eq('staff_id',me.id).neq('outcome','Initiated').gte('called_at',day(0).toISOString()));const have=new Set(list.map(x=>x.id));done.forEach(k=>{if(!have.has(k.customer_id)){have.add(k.customer_id);list.push({id:k.customer_id,name:k.customers?.full_name,phone:k.customers?.phone,why:'Called today'})}})}
  const st=await today(list.map(x=>x.id)),group=x=>!st.has(x.id)?'Pending':OK.includes(st.get(x.id).s)?'Successful':'Other';
  const n={Total:list.length,Pending:0,Successful:0,Altered:0,Other:0};list.forEach(x=>{n[group(x)]++;if(st.get(x.id)?.altered)n.Altered++});
  const shown=list.filter(x=>filter==='All'||group(x)===filter);
  let last;try{last=localStorage.lastCall}catch{}
  const resume=shown.findIndex(x=>x.id===last);
  shell(sub,`<div id="q"><div class="stat5">${Object.entries(n).map(([k,v])=>`<div><b>${v}</b>${k}</div>`).join('')}</div><div class="seg">${['All','Pending','Successful','Other'].map(f=>`<button data-f="${f}" class="${f===filter?'on':''}">${f}</button>`).join('')}</div>${resume>=0?'<button id="resume">Continue where you left off</button>':''}<button class="p" id="go" ${shown.length?'':'disabled'}>Start calling</button> <button id="x" ${list.length?'':'disabled'}>Export Excel</button>${shown.length?shown.map((x,i)=>`<button class="row person" data-i="${i}">${av(x.name)}<span><b>${esc(x.name)}</b><br>${esc(x.phone)}<br><span class="tag">${esc(st.get(x.id)?.s||'Pending')}</span> <small>${esc(x.why)}</small></span></button>`).join(''):empty('Nobody on this list. Try another list above.')}</div>`);
  opens(shown);
  app.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;home()});
  $('#go').onclick=()=>{queue=shown;const i=shown.findIndex(x=>!st.has(x.id));dial(Math.max(i,0)).catch(say)};
  if(resume>=0)$('#resume').onclick=()=>{queue=shown;dial(resume).catch(say)};
  $('#x').onclick=()=>excel(sub.toLowerCase().replace(/ /g,'-'),['Customer','Phone','Why','Status today'],list.map(x=>[x.name,x.phone,x.why,st.get(x.id)?.s||'Pending'])).catch(say);
 }catch(e){shell(sub,'');say(e)}
};
dial=async function(i){
 if(!queue.length||i>=queue.length){shell('List finished','<p class="mut">Nobody else to call on this list.</p><button class="p" id="end">Back to lists</button>');$('#end').onclick=()=>{page='Calls';home()};return}
 const x=queue[i];
 const[c,calls,loans]=(await Promise.all([db.from('customers').select('*').eq('id',x.id).single(),db.from('calls').select('*').eq('customer_id',x.id).neq('outcome','Initiated').order('called_at',{ascending:false}).limit(10),db.from('loan_balances').select('*').eq('customer_id',x.id)])).map(must);
 const now=(await today([x.id])).get(x.id);try{localStorage.lastCall=x.id}catch{}
 shell('Call',`<div class="pager"><button id="prev" ${i?'':'disabled'}>‹ Prev</button><b>${i+1} of ${queue.length}</b><button id="skip">Next ›</button></div><div class="track"><b></b></div>
 <article class="app-card dialer">${av(c.full_name)}<h2>${esc(c.full_name)}</h2><p>${esc(c.phone)}</p><p><button id="cn">Copy name</button> <button id="cp">Copy phone</button></p><p><span class="tag">${esc(now?.s||'No status yet')}</span> ${now?.altered?'<span class="tag">Altered</span>':''}</p><p class="mut">${esc(x.why)}</p>${loans.map(l=>`<p>Balance <b>Ksh ${Number(l.balance).toLocaleString()}</b> · paid Ksh ${Number(l.repaid).toLocaleString()}</p>`).join('')}<a class="call" href="tel:${esc(c.phone)}">Call now</a>${c.alt_phone?`<a class="call" href="tel:${esc(c.alt_phone)}">Call ${esc(c.alt_phone)}</a>`:''}</article>
 <textarea id="notes" placeholder="Notes (what did you agree?)"></textarea><div class="results three">${[...BASE,...custom()].map(o=>`<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div><button id="edit">Edit my own statuses</button>
 <div id="pick" hidden><div class="seg">${[['Tomorrow',1],['In 3 days',3],['Next week',7]].map(([t,n])=>`<button data-n="${n}">${t}</button>`).join('')}</div><label>Or choose the date<input id="due" type="date"></label><button class="p" id="save">Save and next</button></div>
 <h3>Earlier calls</h3>${calls.map(k=>`<p class="line"><span>${esc(k.outcome)} ${esc(k.notes)}</span><small>${when(k.called_at)}</small></p>`).join('')||empty('No earlier calls.')}`);
 $('.track b').style.width=Math.round((i+1)*100/queue.length)+'%';
 let row,began,outcome;
 $('#cn').onclick=()=>navigator.clipboard.writeText(c.full_name);$('#cp').onclick=()=>navigator.clipboard.writeText(c.phone);
 app.querySelectorAll('a.call').forEach(a=>a.onclick=()=>{if(row)return;began=Date.now();row=db.from('calls').insert({customer_id:c.id,outcome:'Initiated',reason:x.why}).select('id').single().then(r=>{if(r.error){say(r.error);row=null;return}return r.data.id})});
 const save=async due=>{const all=app.querySelectorAll('button');all.forEach(b=>b.disabled=true);
  try{const v={outcome,notes:$('#notes').value.trim()||null,next_action:due?'Call on '+due:null,duration_seconds:began?Math.min(86400,Math.round((Date.now()-began)/1000)):null},id=await row;
   if(id)must(await db.from('calls').update(v).eq('id',id).select('id').single());else must(await db.from('calls').insert({...v,customer_id:c.id,reason:x.why}));
   const old=must(await db.from('follow_ups').select('id').eq('customer_id',c.id).eq('status','pending')).map(f=>f.id);
   if(due)must(await db.from('follow_ups').insert({customer_id:c.id,assigned_to:me.id,due_at:new Date(due+'T09:00').toISOString(),reason:outcome}));
   if(old.length)must(await db.from('follow_ups').update({status:'completed'}).in('id',old));
   setTimeout(()=>dial(i+1).catch(say),900);
  }catch(e){say(e);all.forEach(b=>b.disabled=false)}};
 app.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{outcome=b.dataset.o;app.querySelectorAll('[data-o]').forEach(o=>o.className=o===b?'on':'');const need=outcome==='Will pay'||outcome==='Call later';$('#pick').hidden=!need;if(!need)save()});
 app.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{$('#due').value=day(+b.dataset.n).toLocaleDateString('en-CA')});
 $('#save').onclick=()=>{const d=$('#due').value;if(!d||d<day(0).toLocaleDateString('en-CA'))return say('Choose today or a later date.');save(d)};
 $('#edit').onclick=()=>{const v=prompt('Your own statuses, separated by commas',custom().join(', '));if(v===null)return;try{localStorage.statuses=JSON.stringify(v.split(',').map(s=>s.trim().slice(0,40)).filter(Boolean).slice(0,4))}catch{}dial(i)};
 $('#prev').onclick=()=>dial(i-1).catch(say);$('#skip').onclick=()=>dial(i+1).catch(say);
 scrollTo(0,0);
};
})();
