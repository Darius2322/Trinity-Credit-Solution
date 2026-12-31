(()=>{
const root=document.getElementById('app');
const nairobi=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'Africa/Nairobi'});
const gap=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const add=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
const dmy=d=>d?d.split('-').reverse().join('/'):'';
const all=async(t,cols)=>{const out=[];for(let i=0;;i+=1000){const r=await db.from(t).select(cols).order('id').range(i,i+999);if(r.error)throw r.error;out.push(...r.data);if(r.data.length<1000)return out}};
async function data(){
 const[loans,tx,calls,apps]=await Promise.all([all('loans','*,customers(full_name,phone),applications(form_data)'),all('transactions','*'),all('calls','*'),all('applications','*,customers(full_name,phone)')]);
 return{loans,tx,calls,apps};
}
function block({loans,tx,calls,apps},date){
 const weekday=new Date(date).getUTCDay(),good=[],bad=[];
 for(const l of loans){
  if(!l.disbursed_on||l.disbursed_on>date||['cancelled','written_off','awaiting_disbursement'].includes(l.status))continue;
  const mine=tx.filter(t=>t.loan_id===l.id&&nairobi(t.created_at)<=date);
  const owed=mine.filter(t=>t.kind!=='repayment').reduce((s,t)=>s+Number(t.amount),0),reps=mine.filter(t=>t.kind==='repayment');
  const before=-reps.filter(t=>nairobi(t.created_at)<date).reduce((s,t)=>s+Number(t.amount),0),paid=-reps.filter(t=>nairobi(t.created_at)===date).reduce((s,t)=>s+Number(t.amount),0),open=owed-before;
  if(open<=0)continue;
  const m=l.interest_config||{},weekly=l.applications?.form_data?.repayment==='Weekly',imported=m.daily!==undefined,step=weekly?7:1;
  const danger=m.zone==='danger'||(l.due_on&&l.due_on<date);
  if(!danger){if(imported&&m.days?.length&&!m.days.includes(weekday))continue;if(weekly&&new Date(l.disbursed_on).getUTCDay()!==weekday)continue;if(!imported&&l.disbursed_on===date)continue}
  const periods=Math.max(1,Math.ceil(gap(l.disbursed_on,l.due_on||add(l.disbursed_on,30))/step));
  const inst=imported?m.daily:Math.ceil(owed/periods);
  const daily=Math.min(inst,open);
  const due=imported?m.arrears+inst*gap(l.disbursed_on,date)-before:inst*Math.max(0,Math.floor((gap(l.disbursed_on,date)-1)/step))-before;
  const arrears=Math.max(0,Math.min(danger?open-daily:due,open-daily));
  const k=calls.filter(c=>c.customer_id===l.customer_id&&c.outcome!=='Initiated'&&nairobi(c.called_at)<=date).sort((a,b)=>a.called_at<b.called_at?1:-1)[0];
  (danger?bad:good).push({name:l.customers?.full_name,phone:l.customers?.phone,due:dmy(l.due_on),daily,arrears,paid,remarks:k?[k.outcome,k.next_action,k.notes].filter(Boolean).join('. '):''});
 }
 const forms=apps.filter(a=>nairobi(a.created_at)===date).map(a=>a.customers?.full_name);
 const money=tx.filter(t=>t.kind==='repayment'&&nairobi(t.created_at)===date).map(t=>{const l=loans.find(x=>x.id===t.loan_id);return{cash:/^cash/i.test(t.external_ref||''),name:l?.customers?.full_name,amt:-Number(t.amount)}});
 return{good,bad,forms,cash:money.filter(x=>x.cash),bank:money.filter(x=>!x.cash)};
}
async function make(date,week){
 if(!window.ExcelJS)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';s.onload=ok;s.onerror=()=>no(new Error('Could not load the Excel tool'));document.head.append(s)});
 const source=await data(),monday=add(date,-((new Date(date).getUTCDay()+6)%7)),dates=week?[0,1,2,3,4,5,6].map(n=>add(monday,n)):[date];
 const book=new ExcelJS.Workbook(),ws=book.addWorksheet('LOAN FOLLOW UP SHEET',{pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9}});
 [4,36,16,12,8,10,9,8,10,28,9,47].forEach((w,i)=>ws.getColumn(i+1).width=w);
 const thin={style:'thin'},paint=(cell,color,white)=>{cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:color}};cell.font={bold:true,color:{argb:white?'FFFFFFFF':'FF000000'}}};
 const boxed=r=>{for(let c=1;c<=12;c++)ws.getCell(r,c).border={top:thin,left:thin,bottom:thin,right:thin}};
 const banner=(r,text,color,white)=>{ws.mergeCells(r,2,r,11);const c=ws.getCell(r,2);c.value=text;paint(c,color,white);c.alignment={horizontal:'center'}};
 banner(1,'TRINITY CREDIT SOLUTIONS LOAN FOLLOW UP SHEET','FF002060',true);
 let r=2;
 for(const d of dates){
  const b=block(source,d),name=new Date(d).toLocaleDateString('en-GB',{weekday:'long',timeZone:'UTC'}).toUpperCase(),start=add(d,-((new Date(d).getUTCDay()+6)%7));
  banner(r,`${name}   ${dmy(d)}   STARTING ${dmy(start)} TO ${dmy(add(start,6))}`,'FFFFFF00');r++;
  ['NO',`CUSTOMER   ${name} (PERFORMING LOANS)`,'CONTACT','Due Date','DAILY','ARREARS','TOTAL','PAID','BAL','New Loan FormClient','AMT','REMARKS'].forEach((h,i)=>{const c=ws.getCell(r,i+1);c.value=h;paint(c,'FF002060',true)});boxed(r);r++;
  const rows=(list,min)=>{for(let i=0;i<Math.max(min,list.length);i++){const x=list[i];ws.getCell(r,1).value=i+1;if(x){ws.getCell(r,2).value=x.name;ws.getCell(r,3).value=x.phone;ws.getCell(r,4).value=x.due;ws.getCell(r,5).value=x.daily;ws.getCell(r,6).value=x.arrears;ws.getCell(r,8).value=x.paid||null;ws.getCell(r,12).value=x.remarks}ws.getCell(r,7).value={formula:`E${r}+F${r}`};paint(ws.getCell(r,7),'FF3C78D8');ws.getCell(r,9).value={formula:`G${r}-H${r}`};boxed(r);r++}};
  const first=r;rows(b.good,37);
  const total=(row,label,color,from,to)=>{const c=ws.getCell(row,10);c.value=label;paint(c,color);ws.getCell(row,11).value={formula:`SUM(K${from}:K${to})`}};
  const panel=(at,label,color,list,size)=>{ws.getCell(at,10).value=label;paint(ws.getCell(at,10),color);list.slice(0,size).forEach((x,i)=>{ws.getCell(at+1+i,10).value=x.name;ws.getCell(at+1+i,11).value=x.amt})};
  b.forms.slice(0,16).forEach((n,i)=>{ws.getCell(first+i,10).value=n;ws.getCell(first+i,11).value=500});
  total(first+16,'TOTAL FORMS','FFFFFF00',first,first+15);
  panel(first+17,'CASH','FF00FF00',b.cash,9);total(first+27,'TOTAL CASH','FF00FF00',first+18,first+26);
  const bankSize=Math.max(48,b.bank.length);
  panel(first+28,'BANK','FFFF00FF',b.bank,bankSize);
  const zone=r;ws.getCell(r,2).value='DANGEROUS ZONE';for(let c=1;c<=9;c++)paint(ws.getCell(r,c),'FF4A86E8');boxed(r);r++;
  rows(b.bad,41);
  total(Math.max(r,first+29+b.bank.length),'TOTAL BANK','FFFF00FF',first+29,Math.max(r,first+29+b.bank.length)-1);
  r=Math.max(r,first+30+b.bank.length)+1;
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]));a.download=`TRINITY-follow-up-${week?'week-'+monday:date}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1e4);
}
function panelUI(box){
 const d=document.createElement('div');d.className='panel sheetbox';
 d.innerHTML='<h3>Daily follow-up sheet</h3><p class="mut">Built from the latest records.</p><label>Date<input type="date"></label><button class="p" type="button">Download this day</button> <button type="button">Download whole week</button><p></p>';
 const date=d.querySelector('input'),[one,wk]=d.querySelectorAll('button'),msg=d.querySelectorAll('p')[1];date.value=nairobi(Date.now());
 const go=async w=>{one.disabled=wk.disabled=true;msg.textContent='Preparing…';try{await make(date.value,w);msg.textContent='Downloaded.'}catch(e){msg.textContent=e.message}one.disabled=wk.disabled=false};
 one.onclick=()=>go(false);wk.onclick=()=>go(true);box.append(d);
}
if(typeof views!=='undefined')views['Daily sheet']=async box=>{box.innerHTML='';panelUI(box)};
new MutationObserver(()=>{
 if(typeof views!=='undefined'){const h=root.querySelector('header');if(!h||h.querySelector('[data-n="Daily sheet"]'))return;
  const b=document.createElement('button');b.dataset.n='Daily sheet';b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 4h16v16H4zM4 10h16M10 4v16"/></svg>Daily sheet';if(view==='Daily sheet')b.setAttribute('aria-current','page');b.onclick=()=>{view='Daily sheet';term='';render()};h.querySelector('#th').before(b)}
 else{const g=root.querySelector('#q .cards');if(g&&!root.querySelector('.sheetbox'))panelUI(g.parentElement)}
}).observe(root,{childList:true,subtree:true});
})();
