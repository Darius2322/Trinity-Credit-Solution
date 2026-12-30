window.fillForm=async(v,loan)=>{
 if(!window.PDFLib)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';s.onload=ok;s.onerror=()=>no(new Error('Check your connection and try again'));document.head.append(s)});
 const file=await db.storage.from('forms').download('loan-form.pdf');if(file.error)throw new Error('The official form has not been uploaded yet.');
 let serial=v?.serial;if(!serial){const r=await db.rpc('issue_form_serial');if(r.error)throw r.error;serial=r.data}
 const{PDFDocument,StandardFonts,rgb}=PDFLib,pdf=await PDFDocument.load(await file.data.arrayBuffer()),font=await pdf.embedFont(StandardFonts.Helvetica),[p1,p2]=pdf.getPages(),H=p1.getHeight(),ink=rgb(0,0,.55);
 const put=(p,text,x,y,max=150,size=10)=>{text=String(text??'').replace(/[^\x20-\x7e\u00a0-\u00ff]/g,'');if(!text)return;while(size>5&&font.widthOfTextAtSize(text,size)>max)size-=.5;p.drawText(text,{x,y:H-y+3,size,font,color:ink})};
 const money=n=>'Ksh '+Number(n).toLocaleString();
 p1.drawRectangle({x:52,y:H-120,width:90,height:11,color:rgb(1,1,1)});put(p1,serial,53,119,90);
 if(v){const d=v.form_data||{},o=v.official||{};
  [[v.full_name,123,169,440],[v.national_id,192,190,85],[d.marital_status,408,190,165],[d.date_of_birth,136,211,140],[d.occupation,392,211,180],[d.mpesa_number,200,231,75],[d.business_duration,441,231,135],[d.kra_pin,186,252,90],[d.previous_occupation,437,252,140],[v.address,156,273,120],[d.house_rent,394,273,175],[d.kin_name,156,293,175],[d.kin_contact,376,293,195],[d.spouse_name,134,314,195],[d.spouse_contact,376,314,195],[d.spouse_occupation,163,335,400],
  [d.amount_words?d.amount_words+' ('+Number(v.amount).toLocaleString()+')':money(v.amount),241,419,300],[v.term_months+' month(s)',235,460,100],[d.purpose,115,525,450],[d.security_description,149,567,385],[d.security_words,194,587,350],
  [d.guarantor_name,124,668,415],[d.guarantor_id,148,688,135],[d.guarantor_occupation,371,688,160],[d.guarantor_phone,146,709,390],[d.guarantor_address,156,730,380],[d.guarantor_relationship,196,750,345]].forEach(a=>put(p1,...a));
  put(p1,'X',d.repayment==='Weekly'?251:202,503);
  if(d.tuzidi){put(p1,'X',424,439);put(p2,'X',348,681)}
  put(p2,o.received_by,196,510,190);put(p2,o.date_received,145,531);
  if(v.status==='approved'){const a=Number(v.approved_amount||v.amount),i=a*.15*v.term_months;
   put(p2,o.officer,170,552,190);put(p2,money(a),195,573,300);put(p2,o.date_approved,150,614);
   put(p2,money(a),140,665,300);put(p2,money(a),180,697,300);put(p2,money(i),277,712,250);put(p2,money(a+i),142,728,300);put(p2,loan?.due_on,135,747)}
 }
 const stamp='Generated online on '+new Date().toLocaleString('en-GB',{timeZone:'Africa/Nairobi'})+(v?.reference?' · '+v.reference:'')+' · SN '+serial;
 pdf.getPages().forEach(p=>p.drawText(stamp,{x:44,y:18,size:7,font,color:rgb(.3,.3,.3)}));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await pdf.save()],{type:'application/pdf'}));a.download='Trinity-loan-form'+(v?.reference?'-'+v.reference:'')+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
};
