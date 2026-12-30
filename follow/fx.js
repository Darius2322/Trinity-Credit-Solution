(()=>{
const real=window.fetch.bind(window);
const icon=document.createElement('link');icon.rel='icon';icon.href='favicon.svg';document.head.append(icon);
function party(text){
 const o=document.createElement('div');o.className='party';o.innerHTML='<div><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M14 27l8 8 16-17"/></svg><b></b></div>';o.querySelector('b').textContent=text;
 for(let i=0;i<24;i++){const c=document.createElement('i');c.style.left=Math.random()*100+'%';c.style.animationDelay=Math.random()*.4+'s';c.style.background=['#ffc400','#2563c9','#16a34a'][i%3];o.append(c)}
 document.body.append(o);setTimeout(()=>o.remove(),1800);
}
const done=[['POST','/rest/v1/calls','Call saved'],['PATCH','/rest/v1/calls','Call saved'],['POST','/rest/v1/applications','Application sent'],['PATCH','/rest/v1/applications','Application updated'],['POST','/rest/v1/transactions','Entry recorded'],['POST','/rpc/disburse_loan','Loan disbursed'],['POST','/functions/v1/create-staff','Account created']];
window.fetch=async(u,o)=>{const r=await real(u,o);const m=done.find(d=>o?.method===d[0]&&String(u).includes(d[1]));if(m&&r.ok&&!String(o.body).includes('"Initiated"'))party(m[2]);return r};
})();
