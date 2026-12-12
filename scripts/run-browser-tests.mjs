import {spawnSync} from 'node:child_process';
const env={...process.env,VITE_SUPABASE_URL:process.env.VITE_SUPABASE_URL||'https://tutorflow-test.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:process.env.VITE_SUPABASE_PUBLISHABLE_KEY||'sb_publishable_smoke_only_not_a_secret'};
for(const args of [['build'],['exec','playwright','test',...process.argv.slice(2)]]){
 const result=spawnSync('pnpm',args,{stdio:'inherit',env});
 if(result.status!==0)process.exit(result.status||1);
}
