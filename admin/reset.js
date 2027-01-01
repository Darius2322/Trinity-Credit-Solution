(()=>{
const app=document.getElementById('app'),hash=location.hash;
const db=supabase.createClient(CONFIG.url,CONFIG.key);
const show=(html,msg='')=>{app.innerHTML=`<h2>Reset password</h2>${html}<p role="status"></p><p><a href="/">Back to sign in</a></p>`;app.querySelector('[role=status]').textContent=msg};
const form=(input,label,run)=>{show(`<form>${input}<button class="p">${label}</button></form>`);app.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=app.querySelector('button.p');b.disabled=true;await run(new FormData(e.target),b)}};
const say=m=>{app.querySelector('[role=status]').textContent=m};
if(hash.includes('type=recovery'))form('<input name="p" type="password" placeholder="New password (8+ characters)" minlength="8" autocomplete="new-password" required>','Save new password',async(f,b)=>{
 const{error}=await db.auth.updateUser({password:f.get('p')});
 if(error){say(error.message);b.disabled=false;return}
 await db.auth.signOut({scope:'global'});history.replaceState(null,'',location.pathname);show('','Password changed. Sign in with your new password.')});
else{form('<input name="email" type="email" placeholder="Email" required>','Send reset link',async(f,b)=>{
 const{error}=await db.auth.resetPasswordForEmail(f.get('email'),{redirectTo:location.origin+'/reset.html'});
 say(error?.status===429?'Too many requests. Try again later.':'If that email has an account, a reset link is on its way.');b.disabled=false});
 if(hash.includes('error'))say('That link is invalid or has expired. Request a new one.')}
})();
