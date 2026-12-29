(()=>{
const root=document.getElementById('app');
const el=(t,p={})=>Object.assign(document.createElement(t),p);
let tab='My applications';
function menu(){
 const heads=[...root.querySelectorAll(':scope>h3')];if(!heads.length)return;
 let m=root.querySelector('.menu');
 if(!m){m=el('div',{className:'menu'});heads.forEach(h=>{const n=h.textContent,b=el('button',{textContent:n==='My loans'?'Loans & balance':n,onclick:()=>{tab=n;menu()}});b.dataset.t=n;m.append(b)});heads[0].before(m)}
 m.querySelectorAll('button').forEach(b=>b.className=b.dataset.t===tab?'on':'');
 let at;[...root.children].forEach(n=>{if(n.tagName==='H3')at=n.textContent;if(at)n.hidden=at!==tab});
}
function wizard(){
 const f=root.querySelector('form'),sets=f?[...f.querySelectorAll('fieldset')]:[];if(!sets.length||f.dataset.w)return;f.dataset.w=1;
 const bar=el('div',{className:'steps'}),back=el('button',{type:'button',textContent:'Back'}),next=el('button',{type:'button',textContent:'Next'}),send=f.querySelector('button:not([type=button])'),agree=f.querySelector('input[type=checkbox]').closest('label');
 ['A. You','B. Loan','C. Guarantor'].forEach(t=>bar.append(el('span',{textContent:t})));f.prepend(bar);send.before(back,next);
 let i=0;const go=()=>{sets.forEach((s,n)=>s.hidden=n!==i);[...bar.children].forEach((s,n)=>s.className=n<=i?'on':'');back.hidden=!i;next.hidden=i===2;send.hidden=agree.hidden=i!==2};
 back.onclick=()=>{i--;go()};next.onclick=()=>{if([...sets[i].querySelectorAll('input,select')].every(x=>x.reportValidity())){i++;go();bar.scrollIntoView()}};go();
}
new MutationObserver(()=>{menu();wizard()}).observe(root,{childList:true,subtree:true});
})();
