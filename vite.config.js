import {defineConfig,loadEnv} from 'vite';
export default defineConfig(({command,mode})=>{
 const env=loadEnv(mode,process.cwd(),'');
 let origin='';
 if(command==='build'){
  const url=env.VITE_SUPABASE_URL,key=env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key)throw Error('Production build requires VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. See .env.example.');
  const parsed=new URL(url);
  if(parsed.protocol!=='https:'||!/^[-a-z0-9]+\.supabase\.co$/.test(parsed.hostname)||parsed.username||parsed.password)throw Error('Use an HTTPS Supabase project URL.');
  if(!key.startsWith('sb_publishable_')){
   let role;try{role=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString()).role;}catch{}
   if(role!=='anon')throw Error('Only publishable or legacy anon keys may be bundled. Never use service_role/secret keys.');
  }
  origin=parsed.origin;
 }
 return {base:'./',plugins:[{name:'production-security-policy',transformIndexHtml(html){
  if(command!=='build')return html;
  const policy=`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' ${origin} ${origin.replace('https:','wss:')}; object-src 'none'; base-uri 'self'; form-action 'self'`;
  return {html,tags:[{tag:'meta',attrs:{'http-equiv':'Content-Security-Policy',content:policy},injectTo:'head-prepend'},{tag:'meta',attrs:{name:'referrer',content:'no-referrer'},injectTo:'head-prepend'}]};
 }}]};
});
