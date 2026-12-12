import {test,expect,login,addPupil,users} from './fixtures.js';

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
