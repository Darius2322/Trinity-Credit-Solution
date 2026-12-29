const fs=require('fs');
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY;
if(!url||!key)throw new Error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY');
if(!key.startsWith('sb_publishable_'))throw new Error('Only a publishable key may be used in a web app');
fs.writeFileSync('config.js','window.CONFIG='+JSON.stringify({url,key})+';\n');
const edit=(f,fn)=>fs.writeFileSync(f,fn(fs.readFileSync(f,'utf8')));
edit('app.js',s=>s.replace(/createClient\('https:[^)]*\)/,'createClient(CONFIG.url,CONFIG.key)'));
edit('index.html',s=>s.includes('config.js')?s:s.replace('<script src="app.js">','<script src="config.js"></script><script src="app.js">'));
