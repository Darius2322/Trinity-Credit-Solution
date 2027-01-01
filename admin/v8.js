(()=>{
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
new MutationObserver(()=>{
 document.querySelectorAll('.bar:not(.v8)').forEach(bar=>{const s=bar.querySelector('select');bar.classList.add('v8');if(!s)return;s.hidden=true;
  const seg=el('div','seg'),cards=el('div','cards'),rows=[...bar.nextElementSibling.querySelectorAll('tr')].slice(1);
  [...s.options].forEach((o,i)=>{const b=el('button',i?'':'on',i?o.value.replace(/_/g,' '):'All');b.onclick=()=>{seg.querySelectorAll('button').forEach(x=>x.className=x===b?'on':'');s.value=o.value;s.onchange()};seg.append(b);
   const c=el('div','',b.textContent);c.append(el('b','',rows.filter(r=>!i||[...r.cells].some(x=>(x.querySelector('select')?.value||x.textContent)===o.value)).length));cards.append(c)});
  bar.before(cards,seg)});
 const st=document.querySelector('.stats');
 if(st&&me?.role==='admin'&&!document.querySelector('.tpl')){const d=el('div','panel tpl'),f=el('input'),m=el('p','mut');f.type='file';f.accept='application/pdf';
  d.append(el('h3','','Official loan application form'),el('p','mut','Upload your PDF once. Applicants receive it with a serial number filled in.'),f,m);
  f.onchange=async()=>{m.textContent='Uploading…';const{error}=await db.storage.from('forms').upload('loan-form.pdf',f.files[0],{upsert:true,contentType:'application/pdf'});m.textContent=error?error.message:'Form saved.'};st.after(d)}
}).observe(document.getElementById('app'),{childList:true,subtree:true});
})();
