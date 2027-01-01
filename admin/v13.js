(()=>{
const root=document.getElementById('app'),F=['applications','loans','call_history'];
const msg=t=>{document.getElementById('msg').textContent=t};
const roles=views.Access;let who='';
views.Access=async box=>{
 await roles(box);
 const[staff,own]=(await Promise.all([db.from('profiles').select('id,full_name,role').in('role',['manager','loan_officer','follow_up_officer']).order('full_name'),db.from('user_permissions').select('*')])).map(r=>must(r).data);
 const d=document.createElement('div');d.className='panel';
 d.innerHTML=`<h3>One person</h3><select id="who"><option value="">Choose a staff member</option>${staff.map(s=>`<option value="${s.id}" ${s.id===who?'selected':''}>${esc(s.full_name)} (${esc(s.role.replace(/_/g,' '))})</option>`).join('')}</select>${staff.length?'':'<p>No staff accounts yet.</p>'}${who?F.map(f=>{const o=own.find(p=>p.user_id===who&&p.feature===f);return`<label>${f.replace(/_/g,' ')}<select data-f="${f}"><option value="">Same as their role</option><option value="1" ${o?.allowed?'selected':''}>Allow</option><option value="0" ${o&&!o.allowed?'selected':''}>Block</option></select></label>`}).join(''):''}`;
 box.prepend(d);
 d.querySelector('#who').onchange=e=>{who=e.target.value;render()};
 d.querySelectorAll('[data-f]').forEach(s=>s.onchange=async()=>{const k={user_id:who,feature:s.dataset.f},r=s.value===''?await db.from('user_permissions').delete().match(k):await db.from('user_permissions').upsert({...k,allowed:s.value==='1'});if(r.error)msg(r.error.message)});
};
const KEYS={full_name:['name','fullname','customername','customer','loanee','client'],phone:['phone','phonenumber','mobile','mobilenumber','contact','telephone','mpesanumber'],national_id:['nationalid','idnumber','idno','id'],email:['email'],address:['address','location','physicaladdress'],balance:['balance','outstanding','amountdue','loanbalance','amount'],due_on:['duedate','due','dueon']};
const DAYS=['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
const iso=v=>{if(v instanceof Date)return new Date(v.getTime()+432e5).toISOString().slice(0,10);const m=String(v||'').match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:''};
function followForm(book){
 const by=new Map();let day=null,zone='ok',found=false;
 book.SheetNames.forEach(n=>XLSX.utils.sheet_to_json(book.Sheets[n],{header:1,defval:''}).forEach(r=>{
  const b=String(r[1]||'').toUpperCase(),d=DAYS.findIndex(x=>b.includes(x)&&b.includes('PERFORMING'));
  if(d>=0){day=d;zone='ok';if(String(r[2]).toUpperCase()==='CONTACT')found=true;return}
  if(b.includes('DANGEROUS')){zone='danger';return}
  const phone=(String(r[2]).replace(/[\s-]/g,'').match(/\d{9,12}/)||[])[0];
  if(typeof r[0]!=='number'||!b||!phone)return;
  const num=v=>Number(v)||0,daily=num(r[4]),arrears=num(r[5]),balance=num(r[8])||num(r[6])||daily+arrears,key=phone.slice(-9);
  const o=by.get(key)||{full_name:String(r[1]).trim(),phone,balance,due_on:iso(r[3]),meta:{daily,arrears,zone,days:[]}};
  if(day!==null&&!o.meta.days.includes(day))o.meta.days.push(day);by.set(key,o)}));
 return found?[...by.values()]:null;
}
const clean=s=>String(s).toLowerCase().replace(/[^a-z]/g,'');
views.Import=async box=>{
 const staff=must(await db.from('profiles').select('id,full_name').neq('role','customer').eq('active',true)).data;
 box.innerHTML=`<div class="panel"><h3>Add loanees from Excel</h3><p class="mut">The first row must hold headings. Needed: Name and Phone. Optional: ID Number, Email, Address, Balance, Due Date. A balance creates an open loan. Only upload files you trust.</p><label>Who will call them<select id="off"><option value="">Nobody yet</option>${staff.map(s=>`<option value="${s.id}">${esc(s.full_name)}</option>`).join('')}</select></label><input id="file" type="file" accept=".xlsx,.xls,.csv"></div><div id="preview"><p>No file chosen yet.</p></div>`;
 box.querySelector('#file').onchange=async e=>{const out=box.querySelector('#preview'),file=e.target.files[0];if(!file)return;
  try{if(file.size>5e6)throw new Error('File is larger than 5 MB.');
   if(!window.XLSX)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('Could not load the Excel tool'));document.head.append(s)});
   const book=XLSX.read(await file.arrayBuffer(),{cellDates:true}),items=followForm(book)||book.SheetNames.flatMap(n=>XLSX.utils.sheet_to_json(book.Sheets[n],{defval:''})).map(r=>{const o={};for(const[head,v]of Object.entries(r)){const k=Object.keys(KEYS).find(k=>KEYS[k].includes(clean(head)));if(k&&o[k]===undefined)o[k]=v instanceof Date?new Date(v.getTime()+432e5).toISOString().slice(0,10):String(v).trim()}return o}).filter(o=>o.full_name||o.phone);
   if(!items.length)throw new Error('No rows with a Name or Phone heading were found.');
   out.innerHTML=`<p><b>${items.length}</b> people found. First five:</p>`+table(['Name','Phone','Balance','Due'],items.slice(0,5).map(o=>`<tr><td>${esc(o.full_name)}</td><td>${esc(o.phone)}</td><td>${esc(o.balance)}</td><td>${esc(o.due_on)}</td></tr>`))+'<button class="p" id="go">Import all</button>';
   out.querySelector('#go').onclick=async ev=>{ev.target.disabled=true;const r=await db.rpc('import_loanees',{items,officer:box.querySelector('#off').value||null});if(r.error){msg(r.error.message);ev.target.disabled=false;return}const x=r.data;out.innerHTML=`<p>Added ${x.added} people and ${x.loans} loans. ${x.already_there} were already there. ${x.rejected} rows could not be read.</p>`};
  }catch(x){msg(x.message)}
 };
};
new MutationObserver(()=>{const h=root.querySelector('header');if(!h||h.querySelector('[data-n=Import]')||me?.role!=='admin')return;
 const b=document.createElement('button');b.dataset.n='Import';b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>Import Excel';if(view==='Import')b.setAttribute('aria-current','page');b.onclick=()=>{view='Import';term='';render()};h.querySelector('#th').before(b)}).observe(root,{childList:true,subtree:true});
})();
