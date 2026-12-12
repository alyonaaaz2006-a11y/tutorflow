// Calendar and accounting rules shared by the interface and automated tests.
export const SERIES_END = '2027-05-31';
export const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const dateOf = s => new Date(`${s}T12:00:00`);
export const addDays = (d,n) => {const x=new Date(d);x.setDate(x.getDate()+n);return x;};
export const monday = d => addDays(d,-((d.getDay()+6)%7));
export const minutes = s => Number(s.slice(0,2))*60+Number(s.slice(3));
export const validDate = s => typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number(s.slice(0,4))>=1000 && Number(s.slice(0,4))<=9999 && Number.isFinite(dateOf(s).getTime()) && iso(dateOf(s))===s;
export const validTime = s => typeof s==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
export const ended = (l,now) => new Date(`${l.date}T${l.time}:00`).getTime()+Number(l.duration)*60000<=now;
export const lessonStatus = (l,now) => ended(l,now)?(l.paid?'paid':'unpaid'):'planned';
export const prepaid = (l,now) => !ended(l,now)&&l.paid;
const labels={planned:'Запланировано',unpaid:'Не оплачено',paid:'Оплачено'};
export const lessonLabel = (l,now) => prepaid(l,now)?'Запланировано · оплачено заранее':labels[lessonStatus(l,now)];

export function summarize(lessons,{from,to,studentId='',now=Date.now()}){
 const relevant=lessons.filter(l=>(!studentId||l.studentId===studentId)&&l.date>=from&&l.date<=to&&ended(l,now));
 const total=paid=>relevant.filter(l=>l.paid===paid).reduce((sum,l)=>sum+Math.round(l.price*100),0)/100;
 return {income:total(true),debt:total(false)};
}

export function saveStudent(form,students,uuid=()=>crypto.randomUUID()){
 const duration=Number(form.duration),rate=Number(form.rate);
 if(!String(form.name??'').trim()||form.rate===''||!Number.isFinite(rate)||rate<0||!Number.isInteger(duration)||duration<1||duration>1440)throw Error('Укажите имя, неотрицательную стоимость и длительность от 1 до 1440 минут.');
 const student={id:form.id||uuid(),name:form.name.trim(),rate,duration};
 return {student,students:form.id?students.map(s=>s.id===form.id?student:s):[...students,student]};
}

export function saveLesson(form,students,existing,uuid=()=>crypto.randomUUID()){
 const {studentId,date,time}=form;
 const duration=Number(form.duration),price=Number(form.price);
 if(!students.some(s=>s.id===studentId)||!validDate(date)||form.duration===''||!Number.isInteger(duration)||duration<1||duration>1440||form.price===''||!Number.isFinite(price)||price<0)throw Error('Заполните все поля. Длительность — положительное целое число минут, стоимость — неотрицательное число.');
 const repeating=form.repeat&&!form.id;
 const timeFor=d=>repeating?form.dayTimes?.[(dateOf(d).getDay()+6)%7]:time;
 let dates=[date];
 if(repeating){
  if(date>SERIES_END)throw Error('Повторения создаются до 31.05.2027 включительно. Дата начала позже этой даты — выберите более раннее начало.');
  if(!Array.isArray(form.weekdays)||!form.weekdays.length||form.weekdays.some(d=>!Number.isInteger(d)||d<0||d>6))throw Error('Выберите хотя бы один день недели.');
  dates=[];
  // Bound work before expanding untrusted or accidentally very old dates.
  if((dateOf(SERIES_END)-dateOf(date))/86400000>3660)throw Error('Выберите дату начала не более чем за десять лет до окончания серии.');
  for(let d=dateOf(date);iso(d)<=SERIES_END;d=addDays(d,1))if(form.weekdays.includes((d.getDay()+6)%7))dates.push(iso(d));
  if(!dates.length)throw Error('В выбранном диапазоне нет занятий в указанные дни.');
 }
 if(dates.some(d=>!validTime(timeFor(d))||minutes(timeFor(d))+duration>1440))throw Error('Укажите время для каждого выбранного дня. Занятие должно завершаться в тот же день.');
 const base={studentId,time,duration,price,paid:Boolean(form.paid)};
 if(form.id){
  if(!existing.some(l=>l.id===form.id))throw Error('Занятие больше не существует. Обновите расписание.');
  return existing.map(l=>l.id===form.id?{...base,id:l.id,date,...(l.seriesId&&l.studentId===studentId?{seriesId:l.seriesId}:{})}:l);
 }
 const seriesId=repeating?uuid():null;
 return [...existing,...dates.map(date=>({...base,date,time:timeFor(date),id:uuid(),...(seriesId?{seriesId}:{})}))];
}

export function removeLessons(lessons,id,scope='single'){
 const target=lessons.find(l=>l.id===id);
 if(!target)return lessons;
 return lessons.filter(l=>scope==='following'&&target.seriesId?!(l.seriesId===target.seriesId&&l.studentId===target.studentId&&(l.date>target.date||(l.date===target.date&&l.time>=target.time))):l.id!==target.id);
}

export function normalizeTracker(data){
 if(!data||!Array.isArray(data.students)||!Array.isArray(data.lessons))throw Error('Invalid tracker structure');
 if(data.students.length>10000||data.lessons.length>50000)throw Error('Tracker is too large');
 const ids=new Set();
 const students=data.students.map(s=>{
  if(!s||typeof s.id!=='string'||!s.id||ids.has(s.id)||typeof s.name!=='string'||!s.name.trim()||!Number.isFinite(s.rate)||s.rate<0)throw Error('Invalid student');
  const duration=s.duration??60;
  if(!Number.isInteger(duration)||duration<1||duration>1440)throw Error('Invalid duration');
  ids.add(s.id);return {id:s.id,name:s.name,rate:s.rate,duration};
 });
 const lessonIds=new Set();
 const lessons=data.lessons.filter(l=>l?.status!=='cancelled').map(l=>{
  if(!l||typeof l.id!=='string'||!l.id||lessonIds.has(l.id)||!ids.has(l.studentId)||!validDate(l.date)||!validTime(l.time)||!Number.isInteger(l.duration)||l.duration<1||l.duration>1440||minutes(l.time)+l.duration>1440||!Number.isFinite(l.price)||l.price<0||typeof l.paid!=='boolean'||(l.seriesId!==undefined&&(typeof l.seriesId!=='string'||!l.seriesId)))throw Error('Invalid lesson');
  lessonIds.add(l.id);
  return {id:l.id,studentId:l.studentId,date:l.date,time:l.time,duration:l.duration,price:l.price,paid:l.paid,...(l.seriesId?{seriesId:l.seriesId}:{})};
 });
 return {students,lessons};
}
