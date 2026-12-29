(()=>{
const root=document.getElementById('app');
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const words=n=>{n=Math.floor(Number(n));if(!n)return'';const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],t=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
 const f=x=>x<20?a[x]:x<100?t[x/10|0]+(x%10?' '+a[x%10]:''):x<1000?a[x/100|0]+' Hundred'+(x%100?' and '+f(x%100):''):x<1e6?f(x/1000|0)+' Thousand'+(x%1000?' '+f(x%1000):''):f(x/1e6|0)+' Million'+(x%1e6?' '+f(x%1e6):'');return f(n)+' Shillings Only'};
async function download(v){
 const msg=document.getElementById('msg');
 try{
  const file=await db.storage.from('forms').download('loan-form.pdf');if(file.error)throw new Error('The form is not available yet. Please contact Trinity Credit.');
  const serial=await db.rpc('issue_form_serial');if(serial.error)throw serial.error;
  const{PDFDocument,StandardFonts,rgb}=PDFLib,pdf=await PDFDocument.load(await file.data.arrayBuffer()),font=await pdf.embedFont(StandardFonts.Helvetica),[p]=pdf.getPages(),H=p.getHeight();
  const put=(text,x,y,max=150)=>{text=String(text??'').replace(/[^\x20-\x7e\u00a0-\u00ff]/g,'');if(!text)return;let s=10;while(s>5&&font.widthOfTextAtSize(text,s)>max)s-=.5;p.drawText(text,{x,y:H-y+3,size:s,font,color:rgb(0,0,.55)})};
  p.drawRectangle({x:52,y:H-120,width:90,height:11,color:rgb(1,1,1)});put(serial.data,53,119,90);
  if(v){const d=v.form_data;
   [[v.full_name,123,169,440],[v.national_id,192,190,85],[d.marital_status,408,190,165],[d.date_of_birth,136,211,140],[d.occupation,392,211,180],[d.mpesa_number,200,231,75],[d.business_duration,441,231,135],[d.kra_pin,186,252,90],[d.previous_occupation,437,252,140],[v.address,156,273,120],[d.house_rent,394,273,175],[d.kin_name,156,293,175],[d.kin_contact,376,293,195],[d.spouse_name,134,314,195],[d.spouse_contact,376,314,195],[d.spouse_occupation,163,335,400],
   [words(v.amount)+' ('+Number(v.amount).toLocaleString()+')',241,419,300],[v.term_months+' month(s)',235,460,100],[d.purpose,115,525,450],[d.security_description,149,567,385],[words(d.security_value),194,587,350],
   [d.guarantor_name,124,668,415],[d.guarantor_id,148,688,135],[d.guarantor_occupation,371,688,160],[d.guarantor_phone,146,709,390],[d.guarantor_address,156,730,380],[d.guarantor_relationship,196,750,345]].forEach(a=>put(...a));
   put('X',d.repayment==='Weekly'?251:202,503)}
  const a=el('a');a.href=URL.createObjectURL(new Blob([await pdf.save()],{type:'application/pdf'}));a.download='Trinity-loan-form.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
 }catch(x){msg.textContent=x.message}
}
const F=(n,l,a='required')=>`<label>${l}<input name="${n}" maxlength="120" ${a}></label>`,S=(n,l,o)=>`<label>${l}<select name="${n}" required>${o.map(x=>`<option>${x}</option>`).join('')}</select></label>`,G=(t,h)=>`<fieldset><legend>${t}</legend>${h}</fieldset>`;
async function enhance(form){
 const c=(await db.from('customers').select('*').eq('user_id',user.id).single()).data,apps=(await db.from('applications').select('*')).data||[];
 form.innerHTML=G('A. Applicant details',S('marital_status','Marital status',['Single','Married','Divorced','Widowed'])+F('date_of_birth','Date of birth','type="date" required')+F('occupation','Occupation')+F('mpesa_number','Official M-Pesa number','type="tel" required')+F('business_duration','Duration in business','')+F('kra_pin','KRA PIN (if available)','')+F('previous_occupation','Previous occupation','')+F('house_rent','House rent','')+F('kin_name','Next of kin name')+F('kin_contact','Next of kin contact')+F('spouse_name','Spouse name','')+F('spouse_contact','Spouse contact','')+F('spouse_occupation','Spouse occupation',''))
 +G('B. Loan details',F('amount','Loan amount (Ksh 1,000 to 100,000)','type="number" min="1000" max="100000" required')+S('term_months','Duration in months',[1,2,3])+S('repayment','Repayment mode',['Daily','Weekly'])+F('purpose','Loan purpose')+F('security_description','Description of security')+F('security_value','Estimated value of security (Ksh, at least 3 times the loan)','type="number" min="3000" required')+'<p class="mut" id="est"></p>')
 +G('C. Guarantor details',F('guarantor_name','Full name')+F('guarantor_id','ID or passport number')+F('guarantor_occupation','Occupation')+F('guarantor_phone','Phone number','type="tel" required')+F('guarantor_address','Physical address')+F('guarantor_relationship','Relationship to you'))
 +'<label><span><input type="checkbox" required> I have read the terms on the form: 15% interest per month (flat), Ksh 500 application fee (non-refundable), 5% late penalty, and security may be sold on default.</span></label><button>Submit application</button>';
 form.oninput=()=>{const a=+form.amount.value,m=+form.term_months.value;form.querySelector('#est').textContent=a?`Interest Ksh ${(a*.15*m).toLocaleString()}. Loan plus interest Ksh ${(a*(1+.15*m)).toLocaleString()}, excluding fees and penalties.`:''};
 form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button'),{amount,term_months,...form_data}=Object.fromEntries(new FormData(form));
  if(+form_data.security_value<3*amount){document.getElementById('msg').textContent='Security must be worth at least 3 times the loan.';form.security_value.focus();return}
  b.disabled=true;const{error}=await db.from('applications').insert({customer_id:c.id,amount,term_months,form_data,status:'received'});if(error){document.getElementById('msg').textContent=error.message;b.disabled=false}else start()};
 const blank=el('button','','Download blank form to fill by hand');blank.type='button';blank.onclick=()=>download();
 const pay=el('div','pay');pay.innerHTML='<b>Repayments: M-Pesa, Buy Goods Till 719108</b><br>Recipient shows as QUICKNET COMPUTER SOLUTIONS<br>0718 383 483 / 0742 465 475<br>Kemera Market, Evans Building, 1st floor, Room 1';
 form.before(blank);form.after(pay);
 root.querySelectorAll('p>b').forEach(t=>{const a=apps.find(x=>x.reference===t.textContent);if(!a)return;const b=el('button','','Download filled form');b.type='button';b.onclick=()=>download({...c,...a});t.parentElement.append(el('br'),b)});
}
new MutationObserver(()=>{const f=root.querySelector('form');if(f?.querySelector('[name=amount]')&&!f.dataset.v){f.dataset.v=1;enhance(f)}}).observe(root,{childList:true,subtree:true});
})();
