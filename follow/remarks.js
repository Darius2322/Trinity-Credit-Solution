(()=>{
const root=document.getElementById('app');
const ymd=d=>d.toLocaleDateString('en-CA');
function when(text){
 const t=text.toLowerCase(),now=new Date();now.setHours(9,0,0,0);const plus=n=>{const d=new Date(now);d.setDate(d.getDate()+n);return d};
 let m=t.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);
 if(m){const d=new Date(+m[3],m[2]-1,+m[1],9);if(d<plus(-30))d.setFullYear(now.getFullYear());return ymd(d)}
 if(/tomorrow|kesho/.test(t))return ymd(plus(1));
 if(/today|evening|\bmins?\b|\bleo\b/.test(t))return ymd(now);
 if(/next week/.test(t))return ymd(plus(7));
 if(m=t.match(/\b(\d{1,2})(st|nd|rd|th)\b/)){const d=new Date(now.getFullYear(),now.getMonth(),+m[1],9);if(d<plus(0))d.setMonth(d.getMonth()+1);return ymd(d)}
 const w=['sun','mon','tue','wed','thu','fri','sat'].findIndex(x=>new RegExp('\\b'+x+'(day|sday|nesday|rsday|urday)?\\b').test(t));
 return w<0?'':ymd(plus((w-now.getDay()+7)%7||7));
}
const add=()=>{
 document.querySelectorAll('[data-n=Access]').forEach(b=>b.style.display='none');
 const n=root.querySelector('#notes');if(!n||n.dataset.r)return;n.dataset.r=1;n.maxLength=60;n.rows=2;n.placeholder='Short remark, e.g. Will pay on 7th';
 const hint=document.createElement('p'),btn=document.createElement('button');hint.className='mut';btn.type='button';btn.textContent='Save remark and next';btn.hidden=true;n.after(hint,btn);
 n.oninput=()=>{const d=when(n.value);btn.hidden=!d;hint.textContent=d?'Reminder on '+d.split('-').reverse().join('/'):''};
 btn.onclick=()=>{const d=when(n.value),o=/pay|clear|lipa/i.test(n.value)?'Will pay':'Call later';root.querySelector(`[data-o="${o}"]`).click();root.querySelector('#due').value=d;root.querySelector('#save').click()};
};
new MutationObserver(add).observe(root,{childList:true,subtree:true});
if(typeof dial==='function'){
 LISTS.push('Dangerous zone');
 lists=async function(){
  const[fu,bal,done,loans,people]=(await Promise.all([db.from('follow_ups').select('*,customers(full_name,phone)').eq('status','pending').order('due_at').limit(1000),db.from('loan_balances').select('*').gt('balance',0).limit(1000),db.from('calls').select('customer_id').neq('outcome','Initiated').neq('outcome','Remark').gte('called_at',day(0).toISOString()),db.from('loans').select('customer_id,due_on,interest_config').in('status',['active','disbursed','overdue']).limit(1000),db.from('customers').select('id,full_name,phone').limit(1000)])).map(must);
  const who=new Map(people.map(c=>[c.id,c])),owes=new Set(bal.map(b=>b.customer_id)),today=ymd(new Date()),called=new Set(done.map(k=>k.customer_id));
  const person=(id,why)=>({id,name:who.get(id)?.full_name,phone:who.get(id)?.phone,why});
  const span=(a,b,why)=>fu.filter(f=>{const t=new Date(f.due_at);return(a===null||t>=day(a))&&(b===null||t<day(b))}).map(f=>({...person(f.customer_id,why||f.reason),due:f.due_at}));
  const L={'Paying today':span(0,1),'Paying tomorrow':span(1,2),'Not paid yet':bal.filter(b=>!Number(b.repaid)).map(b=>person(b.customer_id,'No payment made yet')),Overdue:span(null,0),'Next 7 days':span(2,9),Later:span(9,null),
   'Dangerous zone':loans.filter(l=>owes.has(l.customer_id)&&(l.interest_config?.zone==='danger'||(l.due_on&&l.due_on<today))).map(l=>person(l.customer_id,'Dangerous zone'))};
  const later=new Set(fu.filter(f=>new Date(f.due_at)>=day(2)).map(f=>f.customer_id)),seen=new Set();
  L['Call today']=[...L['Paying today'],...L.Overdue,...span(1,2,'Reminder: due tomorrow'),...L['Not paid yet'].filter(x=>!later.has(x.id))].filter(x=>{const skip=seen.has(x.id)||called.has(x.id);seen.add(x.id);return!skip});
  return{L,called};
 };
}
if(typeof views!=='undefined')document.addEventListener('change',async e=>{
 if(e.target.id!=='file'||view!=='Import'||!e.target.files[0])return;const file=e.target.files[0];
 try{
  for(let i=0;i<50&&!window.XLSX;i++)await new Promise(r=>setTimeout(r,200));
  const book=XLSX.read(await file.arrayBuffer()),found=new Map();
  book.SheetNames.forEach(s=>XLSX.utils.sheet_to_json(book.Sheets[s],{header:1,defval:''}).forEach(r=>{const p=(String(r[2]).replace(/[\s-]/g,'').match(/\d{9,12}/)||[])[0],t=String(r[11]||'').trim().slice(0,60);if(typeof r[0]==='number'&&p&&t)found.set(p.slice(-9),t)}));
  if(!found.size)return;document.getElementById('rem')?.remove();
  const b=document.createElement('button');b.id='rem';b.className='p';b.textContent=`Add ${found.size} remarks and reminders from this sheet`;e.target.closest('.panel').append(b);
  b.onclick=async()=>{b.disabled=true;
   const people=must(await db.from('customers').select('id,phone').limit(2000)).data,had=must(await db.from('calls').select('customer_id,notes').eq('outcome','Remark').limit(2000)).data;let saved=0,dated=0;
   for(const c of people){const t=found.get(String(c.phone).slice(-9));if(!t||had.some(h=>h.customer_id===c.id&&h.notes===t))continue;
    if((await db.from('calls').insert({customer_id:c.id,outcome:'Remark',notes:t})).error)continue;saved++;
    const d=when(t);if(d&&!(await db.from('follow_ups').insert({customer_id:c.id,assigned_to:me.id,due_at:new Date(d+'T09:00').toISOString(),reason:t})).error)dated++}
   b.textContent=`Saved ${saved} remarks, ${dated} with reminder dates.`};
 }catch(x){document.getElementById('msg').textContent=x.message}
});
})();
