import {createClient} from '@supabase/supabase-js';
import {normalizeTracker} from './domain.js';
const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const cloudConfigured=Boolean(url&&key);
export const supabase=cloudConfigured?createClient(url,key,{auth:{storageKey:'tutorflow-auth-v2',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null;
export async function loadRemoteTracker(userId){
 const {data,error}=await supabase.from('tracker_data').select('data,revision').eq('owner_id',userId).maybeSingle();
 if(error)throw Error('Не удалось загрузить записи с сервера. Проверьте соединение и повторите попытку.');
 return data?{data:normalizeTracker(data.data),revision:data.revision}:{data:{students:[],lessons:[]},revision:0};
}
export async function saveRemoteTracker(next,revision){
 const clean=normalizeTracker(next);
 const {data,error}=await supabase.rpc('save_tracker',{p_data:clean,p_expected_revision:revision});
 if(error)throw Error(error.code==='40001'?'Расписание изменилось в другой вкладке. Обновите страницу перед сохранением. Ваше изменение не записано.':'Не удалось сохранить записи на сервере. Проверьте соединение и повторите попытку.');
 return {data:clean,revision:data};
}
