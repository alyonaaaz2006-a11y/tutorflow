import {test as base,expect} from '@playwright/test';
export {expect};
export const users=[{id:'00000000-0000-4000-8000-000000000001',email:'a@example.test'},{id:'00000000-0000-4000-8000-000000000002',email:'b@example.test'}];
export const password='Only-for-automated-tests-2026';
function token(user){return ['eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',Buffer.from(JSON.stringify({sub:user.id,role:'authenticated',exp:4102444800})).toString('base64url'),'mock-signature'].join('.');}
export const test=base.extend({mockApi:[async({page},use)=>{
 await page.clock.install({time:new Date('2026-12-12T12:00:00')});
 const stores=new Map();
 await page.route('https://*.supabase.co/**',async route=>{
  const req=route.request(),url=new URL(req.url()),body=req.postDataJSON();
  const respond=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  if(url.pathname==='/auth/v1/token'){
   const user=users.find(u=>u.email===body.email);
   if(!user||body.password!==password)return respond({error:'invalid_grant',error_description:'Invalid login credentials'},400);
   return respond({access_token:token(user),token_type:'bearer',expires_in:3600,expires_at:4102444800,refresh_token:`test-refresh-${user.id}`,user:{...user,aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}}});
  }
  const user=users.find(u=>req.headers().authorization===`Bearer ${token(u)}`);
  if(!user)return respond({message:'Not authorized'},401);
  if(url.pathname==='/auth/v1/logout')return respond({});
  if(url.pathname==='/auth/v1/user')return respond(user);
  if(url.pathname==='/rest/v1/tracker_data'){
   const current=stores.get(user.id);
   return respond(current?{data:current.data,revision:current.revision}:null);
  }
  if(url.pathname==='/rest/v1/rpc/save_tracker'){
   const current=stores.get(user.id)||{revision:0};
   if(body.p_expected_revision!==current.revision)return respond({code:'40001',message:'Conflict'},409);
   stores.set(user.id,{data:body.p_data,revision:current.revision+1});return respond(current.revision+1);
  }
  return respond({message:'Unexpected API request'},404);
 });
 await use({stores});
},{auto:true}]});
export async function login(page,email=users[0].email,pass=password,{skipOnboarding=true}={}){
 await page.getByRole('textbox',{name:'Email',exact:true}).fill(email);
 await page.locator('input[name=password]').fill(pass);
 await page.getByRole('button',{name:'Войти',exact:true}).click();
 if(skipOnboarding&&pass===password&&users.some(user=>user.email===email)){
  const skip=page.getByRole('button',{name:'Пропустить знакомство',exact:true});
  await expect(skip.or(page.getByRole('heading',{name:'Мои занятия',exact:true}))).toBeVisible();
  if(await skip.isVisible())await skip.click();
 }
}
export async function addPupil(page,name='Тестовый ученик'){
 await page.getByRole('button',{name:'Добавить ученика',exact:true}).first().click();
 await page.getByRole('textbox',{name:/Имя ученика/}).fill(name);
 await page.getByRole('spinbutton',{name:/Стоимость урока/}).fill('1500');
 await page.getByRole('button',{name:'Сохранить',exact:true}).click();
 await expect(page.getByRole('dialog')).toHaveCount(0);
}
