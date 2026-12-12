import {test,expect} from '@playwright/test';
const users=[{id:'00000000-0000-4000-8000-000000000001',email:'a@example.test'},{id:'00000000-0000-4000-8000-000000000002',email:'b@example.test'}];
const password='Only-for-automated-tests-2026';
function token(user){return ['eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',Buffer.from(JSON.stringify({sub:user.id,role:'authenticated',exp:4102444800})).toString('base64url'),'mock-signature'].join('.');}
test.beforeEach(async({page})=>{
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
});
async function login(page,email=users[0].email,pass=password){
 await page.getByRole('textbox',{name:'Email',exact:true}).fill(email);
 await page.locator('input[name=password]').fill(pass);
 await page.getByRole('button',{name:'Войти',exact:true}).click();
}
async function addPupil(page,name='Тестовый ученик'){
 await page.getByRole('button',{name:'Добавить ученика',exact:true}).first().click();
 await page.getByRole('textbox',{name:/Имя ученика/}).fill(name);
 await page.getByRole('spinbutton',{name:/Стоимость урока/}).fill('1500');
 await page.getByRole('button',{name:'Сохранить',exact:true}).click();
 await expect(page.getByRole('dialog')).toHaveCount(0);
}
test('@smoke public build opens, authenticates and switches week/month without layout changes',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('./');await expect(page.getByRole('heading',{name:'Вход в TutorFlow'})).toBeVisible();
 await login(page);await expect(page.getByRole('heading',{name:'Мои занятия'})).toBeVisible();
 const week=await page.locator('.calendar-scroll').boundingBox();
 await page.getByRole('button',{name:'Месяц',exact:true}).click();
 await expect(page.getByRole('region',{name:'Месячное расписание'})).toBeVisible();
 const month=await page.locator('.calendar-scroll').boundingBox();
 expect(month.height).toBe(week.height);expect(month.width).toBe(week.width);expect(errors).toEqual([]);
});
test('main scenario: add pupil and ended lesson, pay, reload and verify persistence',async({page})=>{
 await page.goto('./');await login(page);await addPupil(page);
 await page.getByRole('button',{name:'Добавить занятие',exact:true}).first().click();
 await page.locator('input[type=date]').fill('2026-12-07');
 await page.locator('input[type=time]').fill('16:00');
 await page.getByRole('button',{name:'Сохранить',exact:true}).click();
 const summary=page.getByRole('region',{name:'Финансы за период'});
 await expect(summary.locator('.debt:not(.income) strong')).toHaveText(/1\s?500,00/);
 await page.getByRole('button',{name:/Тестовый ученик, 07\.12\.2026/}).click();
 await page.getByRole('button',{name:'Оплачено',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('Сохранено');
 await page.getByRole('button',{name:'Закрыть',exact:true}).click();
 await expect(summary.locator('.income strong')).toHaveText(/1\s?500,00/);
 await expect(summary.locator('.debt:not(.income) strong')).toHaveText(/0,00/);
 await page.reload();
 await expect(page.getByRole('button',{name:/Тестовый ученик, 07\.12\.2026.*Оплачено/})).toBeVisible();
});
test('wrong login is rejected; second account starts without first account pupils',async({page})=>{
 await page.goto('./');await login(page,users[0].email,'wrong');
 await expect(page.getByRole('alert')).toContainText('Не удалось войти');
 await login(page);await addPupil(page,'Запись первого');
 await page.getByRole('button',{name:'Выйти',exact:true}).click();
 await login(page,users[1].email);
 await expect(page.getByText('Добавьте первого ученика',{exact:true})).toBeVisible();
 await expect(page.getByText('Запись первого',{exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Выйти',exact:true}).click();await login(page);
 await expect(page.getByRole('combobox',{name:'Ученик',exact:true})).toContainText('Все ученики');
 await page.getByRole('combobox',{name:'Ученик',exact:true}).click();
 await expect(page.getByRole('option',{name:'Запись первого',exact:true})).toBeVisible();
});
