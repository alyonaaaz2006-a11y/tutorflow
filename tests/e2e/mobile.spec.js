import {test,expect,login,users} from './fixtures.js';

const pupil={id:'mobile-pupil',name:'Очень длинное имя ученика для проверки телефона',rate:1500,duration:60};
function seed(mockApi){
 const lessons=Array.from({length:5},(_,i)=>({id:`mobile-lesson-${i}`,studentId:pupil.id,date:'2026-12-07',time:`${String(8+i).padStart(2,'0')}:00`,duration:60,price:1500,paid:i===0}));
 lessons.push({id:'mobile-prepaid',studentId:pupil.id,date:'2026-12-12',time:'16:00',duration:60,price:1500,paid:true});
 mockApi.stores.set(users[0].id,{data:{students:[pupil],lessons},revision:1});
}
const dayButton=(page,date)=>page.locator(`.mobile-calendar-day[data-date="${date}"]`);

for(const width of [320,390,720]){
 test(`phone ${width}px: both calendars fit, dots preserve statuses and a day opens full screen`,async({page,mockApi})=>{
  await page.setViewportSize({width,height:720});seed(mockApi);
  await page.goto('./');await login(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const week=await page.locator('.calendar-scroll').boundingBox();
  expect(week.width).toBeLessThanOrEqual(width);expect(week.height).toBeLessThanOrEqual(720-30);
  expect(await page.locator('.calendar-scroll').evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0);
  await expect(dayButton(page,'2026-12-07')).toHaveAccessibleName(/Занятий: 5.*Не оплачено: 4.*Оплачено: 1/);
  await expect(dayButton(page,'2026-12-12').locator('.mobile-prepaid')).toHaveText('✓');
  await page.getByRole('button',{name:'Месяц',exact:true}).click();
  const month=await page.locator('.calendar-scroll').boundingBox();expect(month.height).toBe(week.height);expect(month.width).toBe(week.width);
  await expect(dayButton(page,'2026-12-07').locator('.event-dot')).toHaveCount(3);
  await expect(dayButton(page,'2026-12-07').locator('.mobile-dot-overflow')).toBeVisible();
  await expect(dayButton(page,'2026-12-07').locator('.event-dot.paid')).toHaveCount(1);
  await expect(dayButton(page,'2026-12-12').locator('.event-dot.planned')).toHaveCount(1);
  await dayButton(page,'2026-12-07').click();
  const day=page.getByRole('dialog',{name:'7 декабря 2026',exact:true});await expect(day).toBeVisible();
  const box=await day.boundingBox();expect(box.x).toBe(0);expect(box.y).toBe(0);expect(box.width).toBe(width);expect(box.height).toBe(720);
  await expect(day.locator('.mobile-day-lesson')).toHaveCount(5);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await day.getByRole('button',{name:'Назад к календарю',exact:true}).click();
  await expect(page.getByRole('region',{name:'Месячное расписание'})).toBeVisible();
 });
}

test('phone: pay, reload, edit date, cancel/delete with confirmation and add to selected empty day',async({page,mockApi})=>{
 await page.setViewportSize({width:390,height:844});seed(mockApi);await page.goto('./');await login(page);
 await dayButton(page,'2026-12-07').click();
 await page.locator('.mobile-day-lesson').filter({hasText:'09:00–10:00'}).click();
 await page.getByRole('button',{name:'Оплачено',exact:true}).click();await expect(page.getByRole('status')).toContainText('Сохранено');
 await page.getByRole('button',{name:'Закрыть',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'7 декабря 2026',exact:true})).toBeVisible();
 await expect(page.locator('.mobile-day-lesson.paid')).toHaveCount(2);
 await page.getByRole('button',{name:'Назад к календарю',exact:true}).click();await page.reload();
 await expect(dayButton(page,'2026-12-07')).toHaveAccessibleName(/Оплачено: 2/);
 await expect(page.locator('.income strong')).toHaveText(/3\s?000,00/);
 await dayButton(page,'2026-12-07').click();await page.locator('.mobile-day-lesson').filter({hasText:'09:00–10:00'}).click();
 await page.getByRole('button',{name:'Редактировать',exact:true}).click();
 await page.locator('input[type=date]').fill('2026-12-08');await page.getByRole('button',{name:'Сохранить',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'8 декабря 2026',exact:true})).toBeVisible();
 await page.locator('.mobile-day-lesson').click();await page.getByRole('button',{name:'Удалить занятие',exact:true}).click();
 await expect(page.getByRole('alertdialog')).toBeVisible();await page.getByRole('button',{name:'Оставить занятие',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'Занятие',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Удалить занятие',exact:true}).click();
 await page.getByRole('alertdialog').getByRole('button',{name:'Удалить занятие',exact:true}).click();
 await expect(page.getByText('В этот день занятий нет',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Добавить занятие',exact:true}).click();
 await expect(page.locator('input[type=date]')).toHaveValue('2026-12-08');
 await page.getByRole('button',{name:'Сохранить',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'8 декабря 2026',exact:true})).toBeVisible();
 await expect(page.locator('.mobile-day-lesson')).toHaveCount(1);
 await page.getByRole('button',{name:'Следующий день',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'9 декабря 2026',exact:true})).toBeVisible();
 await expect(page.getByText('В этот день занятий нет',{exact:true})).toBeVisible();
});

test('phone: empty days, month/year boundary and short landscape viewport stay usable',async({page})=>{
 await page.setViewportSize({width:390,height:568});await page.goto('./');await login(page);
 await dayButton(page,'2026-12-12').click();await expect(page.getByText('В этот день занятий нет',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Добавить ученика',exact:true})).toBeEnabled();
 await page.getByRole('button',{name:'Назад к календарю',exact:true}).click();
 await page.getByRole('button',{name:'Месяц',exact:true}).click();await page.getByRole('button',{name:'Следующий месяц',exact:true}).click();
 await expect(page.locator('.calendar-month')).toHaveText('Январь 2027');
 await dayButton(page,'2027-01-01').click();await page.getByRole('button',{name:'Предыдущий день',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'31 декабря 2026',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Назад к календарю',exact:true}).click();
 await expect(page.locator('.calendar-month')).toHaveText('Декабрь 2026');
 await page.getByRole('button',{name:'Следующий месяц',exact:true}).click();await page.getByRole('button',{name:'Следующий месяц',exact:true}).click();
 await expect(page.locator('.calendar-month')).toHaveText('Февраль 2027');await expect(page.locator('.mobile-calendar-day')).toHaveCount(28);
 const fourRows=await page.locator('.calendar-scroll').boundingBox();
 for(let i=0;i<3;i++)await page.getByRole('button',{name:'Следующий месяц',exact:true}).click();
 await expect(page.locator('.calendar-month')).toHaveText('Май 2027');await expect(page.locator('.mobile-calendar-day')).toHaveCount(42);
 const sixRows=await page.locator('.calendar-scroll').boundingBox();expect(sixRows.height).toBe(fourRows.height);
 await page.setViewportSize({width:640,height:320});
 const calendar=await page.locator('.calendar-scroll').boundingBox();expect(calendar.height).toBeLessThanOrEqual(290);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(640);
});
