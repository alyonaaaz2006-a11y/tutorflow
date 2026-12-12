import {test,expect,login,users,password,addPupil} from './fixtures.js';

const welcome=page=>page.getByRole('dialog',{name:'Добро пожаловать в TutorFlow',exact:true});
const key=user=>`tutorflow-onboarding-v2:${user.id}`;

test('first login shows three steps; back works; completion persists without changing tracker records',async({page})=>{
 await page.goto('./');await expect(welcome(page)).toHaveCount(0);
 await login(page,users[0].email,password,{skipOnboarding:false});
 const dialog=welcome(page);await expect(dialog).toBeVisible();
 await expect(dialog.getByRole('status')).toHaveText('Шаг 1 из 3');
 await expect(dialog.getByRole('button',{name:'Назад',exact:true})).toBeDisabled();
 await dialog.getByRole('button',{name:'Далее',exact:true}).click();
 await expect(dialog.getByRole('heading',{name:'Составьте расписание',exact:true})).toBeVisible();
 await dialog.getByRole('button',{name:'Назад',exact:true}).click();
 await expect(dialog.getByRole('heading',{name:'Добавьте ученика',exact:true})).toBeVisible();
 await dialog.getByRole('button',{name:'Далее',exact:true}).click();
 await dialog.getByRole('button',{name:'Далее',exact:true}).click();
 await expect(dialog.getByRole('status')).toHaveText('Шаг 3 из 3');
 await expect(dialog.getByText(/Синий урок с ✓/)).toBeVisible();
 await dialog.getByRole('button',{name:'Начать работу',exact:true}).click();
 await expect(welcome(page)).toHaveCount(0);
 await expect(page.getByText('Добавьте первого ученика',{exact:true})).toBeVisible();
 expect(await page.evaluate(name=>localStorage.getItem(name),key(users[0]))).toBe('done');
 await addPupil(page,'Сохранённый ученик');await page.reload();
 await expect(page.getByRole('heading',{name:'Мои занятия',exact:true})).toBeVisible();
 await expect(welcome(page)).toHaveCount(0);
 await page.getByRole('combobox',{name:'Ученик',exact:true}).click();
 await expect(page.getByRole('option',{name:'Сохранённый ученик',exact:true})).toBeVisible();
});

test('skip is scoped to account; another account gets its own introduction',async({page})=>{
 await page.goto('./');await login(page,users[0].email,password,{skipOnboarding:false});
 await welcome(page).getByRole('button',{name:'Пропустить знакомство',exact:true}).click();
 await page.getByRole('button',{name:'Выйти',exact:true}).click();
 await login(page,users[1].email,password,{skipOnboarding:false});await expect(welcome(page)).toBeVisible();
 await page.keyboard.press('Escape');await expect(welcome(page)).toHaveCount(0);
 await page.getByRole('button',{name:'Выйти',exact:true}).click();
 await login(page,users[0].email,password,{skipOnboarding:false});
 await expect(page.getByRole('heading',{name:'Мои занятия',exact:true})).toBeVisible();
 await expect(welcome(page)).toHaveCount(0);
});

test('blocked preference storage does not prevent skipping and using the app',async({page})=>{
 await page.addInitScript(()=>{
  const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
  Storage.prototype.getItem=function(key){if(key.startsWith('tutorflow-onboarding-'))throw new DOMException('Blocked','SecurityError');return get.call(this,key);};
  Storage.prototype.setItem=function(key,value){if(key.startsWith('tutorflow-onboarding-'))throw new DOMException('Blocked','SecurityError');return set.call(this,key,value);};
 });
 await page.goto('./');await login(page,users[0].email,password,{skipOnboarding:false});
 await welcome(page).getByRole('button',{name:'Пропустить знакомство',exact:true}).click();
 await expect(welcome(page)).toHaveCount(0);await addPupil(page,'Ученик без подсказок');
 await expect(page.getByRole('combobox',{name:'Ученик',exact:true})).toContainText('Ученик без подсказок');
 await expect(page.getByRole('button',{name:'Добавить занятие',exact:true}).first()).toBeEnabled();
});

test('interactive examples add a demo pupil and lesson and toggle payment without writing tracker data',async({page,mockApi})=>{
 const records={students:[{id:'real-pupil',name:'Исходный ученик',rate:1900,duration:45}],lessons:[{id:'real-lesson',studentId:'real-pupil',date:'2026-12-11',time:'16:00',duration:45,price:1900,paid:false}]};
 mockApi.stores.set(users[0].id,{data:structuredClone(records),revision:1});
 await page.goto('./');await login(page,users[0].email,password,{skipOnboarding:false});
 const dialog=welcome(page),example=dialog.getByRole('region',{name:'Учебный пример',exact:true});
 await example.getByRole('button',{name:'Добавить ученика',exact:true}).click();
 await expect(example.getByRole('textbox',{name:'Имя ученика',exact:true})).toHaveValue('Анна');
 await expect(example.getByRole('textbox',{name:'Имя ученика',exact:true})).toHaveAttribute('readonly','');
 await example.getByRole('button',{name:'Сохранить',exact:true}).click();
 await expect(example.getByText('Ученик добавлен в учебном примере.',{exact:false})).toBeVisible();
 await dialog.getByRole('button',{name:'Далее',exact:true}).click();
 await example.getByRole('button',{name:'Добавить занятие',exact:true}).click();
 await expect(example.getByRole('textbox',{name:'Дата',exact:true})).toHaveValue('13.12.2026');
 await expect(example.getByRole('textbox',{name:'Начало',exact:true})).toHaveValue('16:00');
 await example.getByRole('button',{name:'Сохранить',exact:true}).click();
 await expect(example.getByText('Запланировано',{exact:true})).toBeVisible();
 await dialog.getByRole('button',{name:'Далее',exact:true}).click();
 await example.getByRole('button',{name:'Открыть учебный урок Анны',exact:true}).click();
 await example.getByRole('button',{name:'Оплачено',exact:true}).click();
 await expect(example.locator('.onboarding-example-debt strong')).toHaveText(/^0,00\s?₽$/);
 await expect(example.locator('.onboarding-example-payment')).toHaveClass(/\bpaid\b/);
 await example.getByRole('button',{name:'Не оплачено',exact:true}).click();
 await expect(example.locator('.onboarding-example-debt strong')).toHaveText(/1\s?500,00/);
 await example.getByRole('button',{name:'Оплачено',exact:true}).click();
 await dialog.getByRole('button',{name:'Начать работу',exact:true}).click();
 expect(mockApi.stores.get(users[0].id)).toEqual({data:records,revision:1});
 await expect(page.locator('.debt:not(.income) strong')).toHaveText(/1\s?900,00/);
 await expect(page.getByRole('button',{name:/Исходный ученик, 11\.12\.2026.*Не оплачено/})).toBeVisible();
});

test('updated introduction appears once after the old introduction was completed',async({page})=>{
 await page.addInitScript(id=>localStorage.setItem(`tutorflow-onboarding-v1:${id}`,'done'),users[0].id);
 await page.goto('./');await login(page,users[0].email,password,{skipOnboarding:false});await expect(welcome(page)).toBeVisible();
 await welcome(page).getByRole('button',{name:'Пропустить знакомство',exact:true}).click();
 expect(await page.evaluate(id=>localStorage.getItem(`tutorflow-onboarding-v1:${id}`),users[0].id)).toBe('done');
 expect(await page.evaluate(name=>localStorage.getItem(name),key(users[0]))).toBe('done');
 await page.reload();await expect(page.getByRole('heading',{name:'Мои занятия',exact:true})).toBeVisible();await expect(welcome(page)).toHaveCount(0);
});

for(const viewport of [{width:320,height:568},{width:390,height:844},{width:640,height:320}]){
 test(`example actions and navigation remain reachable at ${viewport.width}x${viewport.height}`,async({page})=>{
  await page.setViewportSize(viewport);await page.goto('./');await login(page,users[0].email,password,{skipOnboarding:false});
  const dialog=welcome(page),example=dialog.getByRole('region',{name:'Учебный пример',exact:true});
  await example.getByRole('button',{name:'Добавить ученика',exact:true}).click();
  await example.getByRole('button',{name:'Сохранить',exact:true}).click();
  expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0);
  await expect(dialog.getByRole('button',{name:'Далее',exact:true})).toBeInViewport();
  await dialog.getByRole('button',{name:'Далее',exact:true}).click();
  await example.getByRole('button',{name:'Добавить занятие',exact:true}).click();
  await example.getByRole('button',{name:'Сохранить',exact:true}).click();
  await dialog.getByRole('button',{name:'Далее',exact:true}).click();
  await example.getByRole('button',{name:'Открыть учебный урок Анны',exact:true}).click();
  await example.getByRole('button',{name:'Оплачено',exact:true}).click();
  expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0);
  await expect(dialog.getByRole('button',{name:'Начать работу',exact:true})).toBeInViewport();
  await dialog.getByRole('button',{name:'Пропустить знакомство',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Мои занятия',exact:true})).toBeVisible();
 });
}
