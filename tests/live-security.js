import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createClient} from '@supabase/supabase-js';
const url=process.env.VITE_SUPABASE_URL,key=process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const required=['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY','TEST_USER_A_EMAIL','TEST_USER_A_PASSWORD','TEST_USER_B_EMAIL','TEST_USER_B_PASSWORD'];
for(const name of required)if(!process.env[name])throw Error(`Missing ${name}; use dedicated test accounts. No security test was run.`);
const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
test('live Supabase: anonymous denied; B cannot read or overwrite A; stale revision rejected',async()=>{
 const a=createClient(url,key,options),b=createClient(url,key,options),anon=createClient(url,key,options);
 const la=await a.auth.signInWithPassword({email:process.env.TEST_USER_A_EMAIL,password:process.env.TEST_USER_A_PASSWORD});
 const lb=await b.auth.signInWithPassword({email:process.env.TEST_USER_B_EMAIL,password:process.env.TEST_USER_B_PASSWORD});
 assert.equal(la.error,null,'Account A login failed');assert.equal(lb.error,null,'Account B login failed');
 const aid=la.data.user.id,bid=lb.data.user.id;assert.notEqual(aid,bid);
 async function ensure(client,id){
  let row=await client.from('tracker_data').select('*').eq('owner_id',id).maybeSingle();assert.equal(row.error,null);
  if(!row.data){const saved=await client.rpc('save_tracker',{p_data:{students:[],lessons:[]},p_expected_revision:0});assert.equal(saved.error,null);row=await client.from('tracker_data').select('*').eq('owner_id',id).single();}
  assert.equal(row.error,null);return row.data;
 }
 const originalA=await ensure(a,aid),originalB=await ensure(b,bid);
 const anonymous=await anon.from('tracker_data').select('*');assert.ok(anonymous.error,'Anonymous must not read records');
 const foreign=await b.from('tracker_data').select('*').eq('owner_id',aid);assert.equal(foreign.error,null);assert.deepEqual(foreign.data,[]);
 const direct=await b.from('tracker_data').update({data:{students:[],lessons:[]}}).eq('owner_id',aid);assert.ok(direct.error,'Direct writes must be denied');
 const savedB=await b.rpc('save_tracker',{p_data:originalB.data,p_expected_revision:originalB.revision});assert.equal(savedB.error,null);
 const currentA=await a.from('tracker_data').select('*').eq('owner_id',aid).single();assert.equal(currentA.error,null);assert.deepEqual(currentA.data,originalA);
 const stale=await a.rpc('save_tracker',{p_data:originalA.data,p_expected_revision:0});assert.equal(stale.error?.code,'40001');
 await Promise.all([a.auth.signOut({scope:'local'}),b.auth.signOut({scope:'local'})]);
});
