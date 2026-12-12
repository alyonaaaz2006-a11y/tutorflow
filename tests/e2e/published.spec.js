import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';
test.use({trace:'off',screenshot:'off',timezoneId:'Europe/Moscow'});
test.skip(!process.env.DEPLOYED_URL,'Requires the real published HTTPS URL; no API mocks are used.');

test('published HTTPS: create lesson, pay, reload, and confirm second-account isolation',async({page})=>{
 test.setTimeout(90000);
 const env=process.env;
 for(const name of ['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY','TEST_USER_A_EMAIL','TEST_USER_A_PASSWORD','TEST_USER_B_EMAIL','TEST_USER_B_PASSWORD'])expect(env[name],`Missing ${name}`).toBeTruthy();
 const backend=createClient(env.VITE_SUPABASE_URL,env.VITE_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const auth=await backend.auth.signInWithPassword({email:env.TEST_USER_A_EMAIL,password:env.TEST_USER_A_PASSWORD});
 expect(auth.error).toBeNull();
 const owner=auth.data.user.id,name=`Проверка CI ${Date.now()}`;
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date());
 const day=new Date(`${today}T12:00:00Z`),monday=day.getUTCDay()===1;
 day.setUTCDate(day.getUTCDate()-1);const date=day.toISOString().slice(0,10);
 async function login(email,password){
  await page.getByRole('textbox',{name:'Email',exact:true}).fill(email);
  await page.locator('input[name=password]').fill(password);
  await page.getByRole('button',{name:'Войти',exact:true}).click();
  const skip=page.getByRole('button',{name:'Пропустить знакомство',exact:true});
  await expect(skip.or(page.getByRole('heading',{name:'Мои занятия',exact:true}))).toBeVisible();
  if(await skip.isVisible())await skip.click();
  await expect(page.getByRole('heading',{name:'Мои занятия',exact:true})).toBeVisible();
 }
 try{
  const response=await page.goto('./');expect(response.status()).toBe(200);expect(new URL(page.url()).protocol).toBe('https:');
  await login(env.TEST_USER_A_EMAIL,env.TEST_USER_A_PASSWORD);
  await page.getByRole('button',{name:'Добавить ученика',exact:true}).first().click();
  await page.getByRole('textbox',{name:/Имя ученика/}).fill(name);
  await page.getByRole('spinbutton',{name:/Стоимость урока/}).fill('1500');
  await page.getByRole('button',{name:'Сохранить',exact:true}).click();
  await page.getByRole('button',{name:'Добавить занятие',exact:true}).first().click();
  await page.locator('input[type=date]').fill(date);await page.locator('input[type=time]').fill('16:00');
  await page.getByRole('button',{name:'Сохранить',exact:true}).click();
  await page.getByRole('button',{name:new RegExp(name+',')}).click();
  await page.getByRole('button',{name:'Оплачено',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Сохранено');
  await page.getByRole('button',{name:'Закрыть',exact:true}).click();
  await expect(page.locator('.income strong')).toHaveText(/1\s?500,00/);
  await page.reload();await expect(page.getByRole('heading',{name:'Мои занятия',exact:true})).toBeVisible();
  if(monday)await page.getByRole('button',{name:'Предыдущая неделя',exact:true}).click();
  await expect(page.getByRole('button',{name:new RegExp(name+',.*Оплачено')})).toBeVisible();
  await page.getByRole('button',{name:'Выйти',exact:true}).click();
  await login(env.TEST_USER_B_EMAIL,env.TEST_USER_B_PASSWORD);
  const filter=page.getByRole('combobox',{name:'Ученик',exact:true});
  if(await filter.isEnabled()){
   await filter.click();await expect(page.getByRole('option',{name,exact:true})).toHaveCount(0);await page.keyboard.press('Escape');
  }else await expect(page.getByText('Добавьте первого ученика',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Выйти',exact:true}).click();
 }finally{
  // Remove only this run's generated pupil/lessons, preserving unrelated test data.
  const current=await backend.from('tracker_data').select('data,revision').eq('owner_id',owner).single();
  expect(current.error).toBeNull();
  const ids=new Set(current.data.data.students.filter(s=>s.name===name).map(s=>s.id));
  if(ids.size){
   const data={students:current.data.data.students.filter(s=>!ids.has(s.id)),lessons:current.data.data.lessons.filter(l=>!ids.has(l.studentId))};
   const cleanup=await backend.rpc('save_tracker',{p_data:data,p_expected_revision:current.data.revision});expect(cleanup.error).toBeNull();
  }
  await backend.auth.signOut({scope:'local'});
 }
});
