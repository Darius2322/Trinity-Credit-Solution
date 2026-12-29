(()=>{
const add=()=>document.querySelectorAll('input[type=password]:not([data-eye])').forEach(i=>{i.dataset.eye=1;const b=document.createElement('button');b.type='button';b.textContent='Show password';b.onclick=()=>{const s=i.type==='password';i.type=s?'text':'password';b.textContent=s?'Hide password':'Show password'};(i.closest('label')||i).after(b);
 if(!location.pathname.includes('reset')&&!i.closest('.newstaff')){const a=document.createElement('a');a.href='reset.html';a.textContent='Forgot password?';b.after(a)}});
new MutationObserver(add).observe(document.getElementById('app'),{childList:true,subtree:true});add();
})();
