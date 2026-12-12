import {test,expect,login,users,password,addPupil} from './fixtures.js';

const welcome=page=>page.getByRole('dialog',{name:'Добро пожаловать в TutorFlow',exact:true});
const key=user=>`tutorflow-onboarding-v1:${user.id}`;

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
