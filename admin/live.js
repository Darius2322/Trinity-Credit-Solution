(()=>{
const root=document.getElementById('app'),l=document.createElement('link');l.rel='stylesheet';l.href='v9.css';document.head.append(l);
const el=(t,p={})=>Object.assign(document.createElement(t),p);
let timer,on;
function refresh(){
 const busy=document.querySelector('.drawer')||document.activeElement?.matches('input,textarea,select')||[...root.querySelectorAll('input:not([type=checkbox]),textarea')].some(i=>i.value!==i.defaultValue);
 if(busy)return;
 if(typeof render==='function'){if(root.querySelector('header'))render()}else if(typeof home==='function'){if(root.querySelector('#q'))home()}else if(root.querySelector('nav'))start();
}
db.auth.onAuthStateChange((_,s)=>{if(s&&!on){on=1;setTimeout(()=>db.channel('live').on('postgres_changes',{event:'*',schema:'public'},()=>{clearTimeout(timer);timer=setTimeout(refresh,900)}).subscribe(),0)}});
async function photo(id,box){const{data}=await db.storage.from('avatars').download(id);if(data)box.replaceChildren(el('img',{src:URL.createObjectURL(data),alt:'Profile photo'}))}
async function profile(){
 const u=(await db.auth.getUser()).data.user;if(!u)return;
 const p=(await db.from('profiles').select('*').eq('id',u.id).single()).data||{};
 document.querySelector('.drawer')?.remove();
 const d=el('aside',{className:'drawer'}),pic=el('div',{className:'pic',textContent:(p.full_name||u.email).slice(0,2).toUpperCase()}),f=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp',className:'drop'}),m=el('p');
 f.onchange=async()=>{const{error}=await db.storage.from('avatars').upload(u.id,f.files[0],{upsert:true,contentType:f.files[0].type});m.textContent=error?error.message:'Photo saved';if(!error)photo(u.id,pic)};
 d.append(el('button',{className:'x',textContent:'Close',onclick:()=>d.remove()}),pic,el('h2',{textContent:p.full_name||'My account'}));
 [['Email',u.email],['Role',(p.role||'').replace(/_/g,' ')],['Account created',new Date(u.created_at).toLocaleString()],['Last sign in',new Date(u.last_sign_in_at).toLocaleString()]].forEach(([k,v])=>{const r=el('p');r.append(el('small',{textContent:k}),el('span',{textContent:v}));d.append(r)});
 d.append(el('small',{textContent:'Change profile photo'}),f,m,el('a',{href:'reset.html',textContent:'Change password'}),el('button',{textContent:'Sign out',onclick:async()=>{await db.auth.signOut();location.reload()}}));
 document.body.append(d);photo(u.id,pic);
}
new MutationObserver(()=>{
 const nav=root.querySelector('nav');if(nav&&!nav.querySelector('.av'))nav.append(el('div',{className:'av',textContent:'Me'}));
 root.querySelectorAll('.av:not([data-p])').forEach(a=>{a.dataset.p=1;a.onclick=profile;db.auth.getUser().then(r=>r.data.user&&photo(r.data.user.id,a))});
}).observe(root,{childList:true,subtree:true});
})();
