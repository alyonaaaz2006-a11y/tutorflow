import React, {useState, useEffect, useRef, useId} from 'react';
import {createRoot} from 'react-dom/client';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import SvgIcon from '@mui/material/SvgIcon';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import {ThemeProvider} from '@mui/material/styles';
import GlobalStyles from '@mui/material/GlobalStyles';
import theme, {designCssVariables} from './theme.js';
import AuthGate from './auth.jsx';
import LessonDateField from './LessonDateField.jsx';
import './style.css';

const KEY = 'tutor-tracker-v1';
const days = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const statuses = {planned:'Запланировано', unpaid:'Не оплачено', paid:'Оплачено'};
const ended = (l, now) => new Date(`${l.date}T${l.time}:00`).getTime()+Number(l.duration)*60000 <= now;
const lessonStatus = (l, now) => ended(l, now) ? (l.paid?'paid':'unpaid') : 'planned';
const prepaid = (l, now) => !ended(l,now)&&l.paid;
const lessonLabel = (l, now) => prepaid(l,now)?'Запланировано · оплачено заранее':statuses[lessonStatus(l,now)];
function PrepaidMark(){return <span className="prepaid-mark" title="Оплачено заранее" aria-hidden="true">✓</span>;}
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dateOf = s => new Date(`${s}T12:00:00`);
const displayDate = value => {const [year,month,day]=(value instanceof Date?iso(value):value).split('-');return `${day}.${month}.${year}`;};
const calendarDate = (date,withYear=false) => new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',...(withYear?{year:'numeric'}:{})}).formatToParts(date).filter(part=>part.type!=='literal').map(part=>part.value).join(' ');
const calendarMonth = date => {const month=new Intl.DateTimeFormat('ru-RU',{month:'long'}).format(date);return `${month[0].toUpperCase()}${month.slice(1)} ${date.getFullYear()}`;};
const addDays = (d,n) => {const x=new Date(d); x.setDate(x.getDate()+n);return x;};
const monday = d => addDays(d,-((d.getDay()+6)%7));
const minutes = s => Number(s.slice(0,2))*60+Number(s.slice(3));
const clock = n => `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
const money = n => new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2}).format(n);
function initialData(){
 try {
  const raw=localStorage.getItem(KEY);if(!raw)return {students:[],lessons:[]};
  const d=JSON.parse(raw);if(!Array.isArray(d.students)||!Array.isArray(d.lessons))throw Error();
  const cleaned={...d,students:d.students.map(s=>({...s,duration:s.duration||60})),lessons:d.lessons.filter(l=>l.status!=='cancelled').map(({status,...l})=>l)};
  if(JSON.stringify(cleaned)!==raw){try{localStorage.setItem(KEY,JSON.stringify(cleaned));}catch{cleaned.migrationError=true;}}
  return cleaned;
 }catch{return {students:[],lessons:[],loadError:true};}
}
// Partition intersecting intervals into groups, assigning each a free column.
function layoutLessons(items){
 const sorted=[...items].sort((a,b)=>minutes(a.time)-minutes(b.time));let groups=[],group=[],end=-1;
 for(const item of sorted){const start=minutes(item.time);if(start>=end&&group.length){groups.push(group);group=[];end=-1;}group.push(item);end=Math.max(end,start+item.duration);}if(group.length)groups.push(group);
 return groups.flatMap(g=>{const ends=[];const placed=g.map(l=>{const start=minutes(l.time);let col=ends.findIndex(e=>e<=start);if(col<0)col=ends.length;ends[col]=start+l.duration;return {...l,col};});return placed.map(l=>({...l,columns:ends.length}));});
}
function StudentSelect({students,value,onChange,disabled=false,autoFocus=false,className}){
 const id=useId();
 return <FormControl size="small" fullWidth className={className} disabled={disabled}>
  <InputLabel id={`${id}-label`} shrink={className==='filter-control'?true:undefined}>Ученик</InputLabel>
  <Select labelId={`${id}-label`} label="Ученик" displayEmpty={className==='filter-control'} renderValue={className==='filter-control'?(selected=>selected?students.find(s=>s.id===selected)?.name:'Все ученики'):undefined} value={value} onChange={onChange} autoFocus={autoFocus}>
   {className==='filter-control'&&<MenuItem value="">Все ученики</MenuItem>}
   {students.map(student=><MenuItem key={student.id} value={student.id}>{student.name}</MenuItem>)}
  </Select>
 </FormControl>;
}
function MonthCalendar({month,items,now,describe,nameOf,onLesson,onDay}){
 const gridRef=useRef(null);
 const first=monday(month);
 const last=new Date(month.getFullYear(),month.getMonth()+1,0,12);
 const rowCount=Math.ceil((((month.getDay()+6)%7)+last.getDate())/7);
 const dates=Array.from({length:rowCount*7},(_,i)=>addDays(first,i));
 const [limit,setLimit]=useState(1);
 useEffect(()=>{
  const grid=gridRef.current;
  const resize=()=>setLimit(Math.max(0,Math.min(3,Math.floor((grid.getBoundingClientRect().height/rowCount-56)/22))));
  resize();const observer=new ResizeObserver(resize);observer.observe(grid);return()=>observer.disconnect();
 },[rowCount]);
 return <section className="calendar month-calendar" aria-label="Месячное расписание">
  <div className="month-weekdays">{days.map(day=><span key={day}>{day}</span>)}</div>
  <div className="month-grid" ref={gridRef} style={{gridTemplateRows:`repeat(${rowCount},minmax(0,1fr))`}}>
   {dates.map(date=>{
    const inMonth=date.getMonth()===month.getMonth();
    const lessons=inMonth?items.filter(l=>l.date===iso(date)).sort((a,b)=>a.time.localeCompare(b.time)||a.id.localeCompare(b.id)):[];
    const overflow=lessons.length>limit;
    return <div key={iso(date)} data-date={iso(date)} className={`month-day${limit===0?' no-preview':''}${inMonth?'':' outside-month'}${iso(date)===iso(new Date(now))?' today':''}`}>
     <span className="month-date" title={calendarDate(date,true)}>{date.getDate()}</span>
     <div className="month-day-lessons">{lessons.slice(0,limit).map(l=><ButtonBase key={l.id} className={`month-event ${lessonStatus(l,now)}`} title={describe(l)} aria-label={describe(l)} aria-haspopup="dialog" onClick={()=>onLesson(l)}><span className="month-event-time">{l.time}</span><span className="month-event-name">{nameOf(l)}</span>{prepaid(l,now)&&<PrepaidMark/>}</ButtonBase>)}</div>
     {overflow&&<ButtonBase className="month-more" title="Все занятия дня" aria-label={`Все занятия ${calendarDate(date,true)}`} aria-haspopup="dialog" onClick={()=>onDay(iso(date))}>•••</ButtonBase>}
    </div>;
   })}
  </div>
 </section>;
}
function App({user,onLogout,authError}){
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{const tick=()=>setNow(Date.now());const timer=setInterval(tick,1000);window.addEventListener('focus',tick);return()=>{clearInterval(timer);window.removeEventListener('focus',tick);};},[]);
 const [data,setData]=useState(initialData);const [cursor,setCursor]=useState(()=>monday(new Date()));const week=monday(cursor);const [filter,setFilter]=useState('');
 const originalForm=useRef('');
 const [confirmation,setConfirmation]=useState(null);
 const [savedAt,setSavedAt]=useState(0);
 const [period,setPeriod]=useState('week');
 const [modal,setModal]=useState(null);const [error,setError]=useState('');const [saveError,setSaveError]=useState('');
 function persist(next){if(data.loadError){setSaveError('Сохранение заблокировано: сначала восстановите чтение данных, чтобы не перезаписать прежние записи.');return false;}try{localStorage.setItem(KEY,JSON.stringify(next));setData(next);setSaveError('');return true;}catch{setSaveError('Не удалось сохранить данные в браузере. Проверьте доступ к хранилищу и свободное место. Изменение не сохранено.');return false;}}
 const selected=data.lessons.filter(l=>!filter||l.studentId===filter);
 const month=new Date(cursor.getFullYear(),cursor.getMonth(),1,12);
 const periodStart=period==='week'?week:month;
 const periodEnd=period==='week'?addDays(week,6):new Date(cursor.getFullYear(),cursor.getMonth()+1,0,12);
 const periodLessons=selected.filter(l=>l.date>=iso(periodStart)&&l.date<=iso(periodEnd)&&ended(l,now));
 const debt=periodLessons.filter(l=>!l.paid).reduce((s,l)=>s+Math.round(l.price*100),0)/100;
 const income=periodLessons.filter(l=>l.paid).reduce((s,l)=>s+Math.round(l.price*100),0)/100;
 const periodLabel=`${calendarDate(periodStart,true)} - ${calendarDate(periodEnd,true)}`;
 const dates=Array.from({length:7},(_,i)=>addDays(week,i));
 const weekLessons=selected.filter(l=>l.date>=iso(week)&&l.date<=iso(dates[6]));
 const visible=selected.filter(l=>l.date>=iso(periodStart)&&l.date<=iso(periodEnd));
 const startHour=Math.min(8,...weekLessons.map(l=>Math.floor(minutes(l.time)/60)));
 const endHour=Math.max(20,...weekLessons.map(l=>Math.ceil((minutes(l.time)+l.duration)/60)));
 const calendarHours=endHour-startHour;const calendarMinutes=calendarHours*60;
 function formKey(m){return JSON.stringify({...m,duration:String(m.duration??''),price:String(m.price??''),rate:String(m.rate??'')});}
 const dirty=Boolean(modal&&['student','lesson'].includes(modal.type)&&formKey(modal)!==originalForm.current);
 useEffect(()=>{if(!dirty)return;const warn=e=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
 function beginModal(m){setError('');setSaveError('');setSavedAt(0);originalForm.current=formKey(m);setModal(m);}
 function closeModal(){if(dirty){setConfirmation('discard');return;}setModal(null);setSavedAt(0);}
 function openStudent(student){beginModal(student?{...student,type:'student'}:{type:'student',name:'',rate:'',duration:60});}
 function navigate(offset){setCursor(period==='week'?addDays(week,offset*7):new Date(cursor.getFullYear(),cursor.getMonth()+offset,1,12));}
 function nameOf(l){return data.students.find(s=>s.id===l.studentId)?.name||'';}
 function describe(l){return `${nameOf(l)}, ${displayDate(l.date)}, ${l.time}–${clock(minutes(l.time)+l.duration)}, ${lessonLabel(l,now)}, ${money(l.price)}`;}
 function openLesson(){if(!data.students.length){openStudent();return;}const student=data.students.find(s=>s.id===filter)||data.students[0];const today=new Date();beginModal({type:'lesson',studentId:student.id,date:period==='month'?(calendarMonth(month)===calendarMonth(today)?iso(today):iso(month)):(iso(week)===iso(monday(today))?iso(today):iso(week)),time:'16:00',duration:student.duration||60,price:student.rate,repeat:false,weekdays:[],dayTimes:{},paid:false});}
 function view(l){beginModal({...l,type:'preview'});}
 function togglePayment(paid){setSavedAt(0);const lesson=data.lessons.find(l=>l.id===modal.id);if(!lesson)return;if(persist({...data,lessons:data.lessons.map(l=>l.id===lesson.id?{...l,paid}:l)})){setModal(m=>({...m,paid}));setSavedAt(Date.now());}}
 function edit(l){beginModal({...l,type:'lesson',repeat:false});}
 function cancelLesson(){setConfirmation('delete');}
 function confirmAction(scope='single'){
  if(confirmation==='delete'){
   const target=data.lessons.find(l=>l.id===modal?.id);
   if(!target){setConfirmation(null);return;}
   const following=scope==='following'&&Boolean(target.seriesId);
   const lessons=data.lessons.filter(l=>following?!(l.seriesId===target.seriesId&&l.studentId===target.studentId&&(l.date>target.date||(l.date===target.date&&l.time>=target.time))):l.id!==target.id);
   if(!persist({...data,lessons})){setConfirmation(null);return;}
  }
  setConfirmation(null);setModal(null);setSavedAt(0);
 }

 const update=patch=>{setError('');setModal(m=>({...m,...patch}));};
 function submit(e){e.preventDefault();setError('');
  if(modal.type==='student'){
   if(!modal.name.trim()||modal.rate===''||!Number.isFinite(Number(modal.rate))||Number(modal.rate)<0||!Number.isInteger(Number(modal.duration))||Number(modal.duration)<=0||Number(modal.duration)>1440){setError('Укажите имя, неотрицательную стоимость и длительность от 1 до 1440 минут.');return;}
   const student={id:modal.id||crypto.randomUUID(),name:modal.name.trim(),rate:Number(modal.rate),duration:Number(modal.duration)};
   const students=modal.id?data.students.map(s=>s.id===modal.id?student:s):[...data.students,student];
   if(persist({...data,students})){setFilter(student.id);setModal(null);}return;
  }
  const {studentId,date,time}=modal;const until='2027-05-31';const duration=Number(modal.duration),price=Number(modal.price);
  if(!data.students.some(s=>s.id===studentId)||!date||!time||modal.duration===''||!Number.isFinite(duration)||duration<=0||!Number.isInteger(duration)||modal.price===''||!Number.isFinite(price)||price<0){setError('Заполните все поля. Длительность — положительное целое число минут, стоимость — неотрицательное число.');return;}
  if((!modal.repeat||modal.id)&&minutes(time)+duration>1440){setError('Занятие должно завершаться в пределах выбранного дня.');return;}
  let lessonDates=[date];
  const dayTime = d => modal.repeat&&!modal.id ? modal.dayTimes[(dateOf(d).getDay()+6)%7] : time;
  if(modal.repeat&&!modal.id){
   if(date>until){setError(`Повторения создаются до 31.05.2027 включительно. Дата начала позже этой даты — выберите более раннее начало.`);return;}
   if(!modal.weekdays.length){setError('Выберите хотя бы один день недели.');return;}
   lessonDates=[];for(let d=dateOf(date);iso(d)<=until;d=addDays(d,1)){if(modal.weekdays.includes((d.getDay()+6)%7))lessonDates.push(iso(d));}
   if(!lessonDates.length){setError('В выбранном диапазоне нет занятий в указанные дни.');return;}
  }
  if(lessonDates.some(d=>!dayTime(d)||minutes(dayTime(d))+duration>1440)){setError('Укажите время для каждого выбранного дня. Занятие должно завершаться в тот же день.');return;}
  const base={studentId,time,duration,price,paid:Boolean(modal.paid)};
  const seriesId=!modal.id&&modal.repeat?crypto.randomUUID():null;
  const lessons=modal.id?data.lessons.map(l=>l.id===modal.id?{...base,id:l.id,date,...(l.seriesId&&l.studentId===studentId?{seriesId:l.seriesId}:{})}:l):[...data.lessons,...lessonDates.map(date=>({...base,date,time:dayTime(date),id:crypto.randomUUID(),...(seriesId?{seriesId}:{})}))];
  if(persist({...data,lessons})){setCursor(period==='month'?dateOf(date):monday(dateOf(date)));setModal(null);}
 }
 return <main>
  <header className="app-header"><div className="app-heading"><p className="eyebrow">Личный кабинет репетитора</p><h1>Мои занятия</h1><p className="muted">Расписание и оплата</p></div><div className="account"><div className="account-details"><span>Демо-аккаунт</span><strong>{user.email}</strong></div><Button className="account-logout" onClick={onLogout}>Выйти</Button></div></header>
  <section className="summary" aria-label="Финансы за период">
   <div className="summary-top">
    <ToggleButtonGroup size="small" exclusive value={period} aria-label="Период календаря и финансов" onChange={(_,value)=>{if(value!==null)setPeriod(value);}}>
     <ToggleButton value="week">Неделя</ToggleButton><ToggleButton value="month">Месяц</ToggleButton>
    </ToggleButtonGroup>
    <strong>{periodLabel}</strong>{filter&&<span className="muted">{data.students.find(s=>s.id===filter)?.name}</span>}
   </div>
   <div className="summary-cards">
    <Card variant="outlined" className="finance-card"><CardContent className="debt income"><span>Доход за {period==='week'?'неделю':'месяц'}</span><strong>{money(income)}</strong><small>Оплаченные завершившиеся уроки</small></CardContent></Card>
    <Card variant="outlined" className="finance-card"><CardContent className="debt"><span>{filter?'Задолженность ученика':'Общая задолженность'} за {period==='week'?'неделю':'месяц'}</span><strong>{money(debt)}</strong><small>Неоплаченные завершившиеся уроки за выбранный период</small></CardContent></Card>
   </div>
  </section>
  {authError&&<Alert severity="error">{authError}</Alert>}
  {data.loadError&&<Alert severity="error">Не удалось прочитать сохранённые данные. Хранилище не перезаписано. Перед добавлением записей проверьте данные браузера.</Alert>}
  {data.migrationError&&<Alert severity="error">Не удалось сохранить обновлённый формат данных в браузере.</Alert>}
  {saveError&&<Alert severity="error">{saveError}</Alert>}
  <section className="toolbar">
   <div className="actions">
    <StudentSelect className="filter-control" students={data.students} value={filter} disabled={!data.students.length} onChange={e=>setFilter(e.target.value)}/>
    <Button onClick={()=>openStudent()}>Добавить ученика</Button>
    <Button disabled={!filter} title={filter?"Изменить выбранного ученика":"Выберите ученика в фильтре"} onClick={()=>openStudent(data.students.find(s=>s.id===filter))}>Редактировать ученика</Button>
    <Button variant="contained" onClick={openLesson} disabled={!data.students.length}>Добавить занятие</Button>
   </div>
  </section>
  {!visible.length&&<div className="empty"><div>{!data.students.length?<><strong>Добавьте первого ученика</strong><p>Укажите имя, стоимость и длительность — затем запланируйте занятие.</p></>:filter?<><strong>У {data.students.find(s=>s.id===filter)?.name} {period==='week'?'на этой неделе':'в этом месяце'} нет занятий</strong><p>Добавьте занятие для ученика или посмотрите расписание всех учеников.</p></>:!data.lessons.length?<><strong>Запланируйте первое занятие</strong><p>Ученики уже добавлены. Выберите дату и время или настройте повторения.</p></>:<><strong>{period==='week'?'На этой неделе':'В этом месяце'} занятий нет</strong><p>Добавьте занятие или перейдите к {period==='week'?'другой неделе':'другому месяцу'}.</p></>}</div><div className="actions"><Button onClick={data.students.length?openLesson:()=>openStudent()}>{data.students.length?'Добавить занятие':'Добавить ученика'}</Button>{filter&&<Button onClick={()=>setFilter('')}>Показать всех учеников</Button>}</div></div>}
  <div className="calendar-toolbar">
  <div className="calendar-context">
  <h2 className="calendar-month">{calendarMonth(period==='week'?week:month)}</h2>
  <div className="legend"><span><i/>Запланировано</span><span><i className="red"/>Не оплачено</span><span><i className="green"/>Оплачено</span><span><PrepaidMark/>Оплачено заранее</span></div>
  </div>
   <div className="navigation"><IconButton aria-label={period==='week'?'Предыдущая неделя':'Предыдущий месяц'} onClick={()=>navigate(-1)}>←</IconButton><Button onClick={()=>setCursor(period==='week'?monday(new Date()):new Date())}>Сегодня</Button><IconButton aria-label={period==='week'?'Следующая неделя':'Следующий месяц'} onClick={()=>navigate(1)}>→</IconButton></div>
  </div>
  <div className="calendar-scroll" style={{'--calendar-hours':calendarHours}}>{period==='month'?<MonthCalendar month={month} items={visible} now={now} describe={describe} nameOf={nameOf} onLesson={view} onDay={date=>beginModal({type:'day',date})}/>:<section className="calendar" aria-label="Недельное расписание"><div className="calendar-head"><div className="time-title">Время</div>{dates.map((d,i)=><div className={iso(d)===iso(new Date())?'today':''} key={iso(d)}><span>{days[i]}</span><strong>{calendarDate(d)}</strong></div>)}</div><div className="calendar-body"><div className="time-axis">{Array.from({length:calendarHours+1},(_,i)=><span key={i} className={i%2?'hour-label odd':'hour-label'} style={{top:`${i*100/calendarHours}%`}}>{clock((startHour+i)*60)}</span>)}</div>{dates.map(d=><div className="day" key={iso(d)} style={{backgroundSize:`100% ${100/calendarHours}%`}}>{layoutLessons(visible.filter(l=>l.date===iso(d))).map(l=><ButtonBase key={l.id} className={`lesson ${lessonStatus(l,now)}${prepaid(l,now)?' has-prepayment':''}`} aria-haspopup="dialog" aria-expanded={modal?.id===l.id} aria-label={`${data.students.find(s=>s.id===l.studentId)?.name}, ${displayDate(l.date)}, ${l.time}–${clock(minutes(l.time)+l.duration)}, ${lessonLabel(l,now)}, ${money(l.price)}`} style={{top:`${(minutes(l.time)-startHour*60)*100/calendarMinutes}%`,height:`${l.duration*100/calendarMinutes}%`,width:`calc(${100/l.columns}% - 6px)`,left:`calc(${l.col*100/l.columns}% + 3px)`}} onClick={()=>view(l)} title={`${data.students.find(s=>s.id===l.studentId)?.name}, ${displayDate(l.date)}, ${l.time}–${clock(minutes(l.time)+l.duration)}, ${lessonLabel(l,now)}, ${money(l.price)}`}><span className="lesson-content"><strong className="lesson-name">{data.students.find(s=>s.id===l.studentId)?.name}</strong><span className="lesson-time">{l.time}<span className="lesson-time-end">–{clock(minutes(l.time)+l.duration)}</span></span></span>{prepaid(l,now)&&<PrepaidMark/>}</ButtonBase>)}</div>)}</div></section>}</div>
  <footer>Данные хранятся только в этом браузере. Очистка данных браузера удалит записи.</footer>
  <Dialog open={Boolean(modal)} onClose={()=>{if(!confirmation)closeModal();}} fullWidth maxWidth={false} aria-labelledby="dialog-title" slotProps={{paper:{className:['preview','day'].includes(modal?.type)?'app-dialog compact':'app-dialog'}}}>
   {modal&&<>
    <DialogTitle component="div" id="dialog-title-container" className="modal-heading"><Typography component="h2" id="dialog-title">{modal.type==='day'?calendarDate(dateOf(modal.date),true):modal.type==='student'?(modal.id?'Редактирование ученика':'Новый ученик'):modal.id?'Занятие':'Новое занятие'}</Typography><IconButton aria-label="Закрыть" onClick={closeModal}>×</IconButton></DialogTitle>
    {modal.type==='day'?<DialogContent className="day-lessons">{selected.filter(l=>l.date===modal.date).sort((a,b)=>a.time.localeCompare(b.time)||a.id.localeCompare(b.id)).map(l=><ButtonBase key={l.id} className={`month-event day-event ${lessonStatus(l,now)}`} aria-label={describe(l)} onClick={()=>view(l)}><span className="month-event-time">{l.time}–{clock(minutes(l.time)+l.duration)}</span><span className="month-event-name">{nameOf(l)}</span><small>{lessonLabel(l,now)}</small></ButtonBase>)}</DialogContent>:modal.type==='preview'?<DialogContent className="quick-lesson">
     <Typography component="strong" className="student-name">{data.students.find(s=>s.id===modal.studentId)?.name}</Typography>
     <Typography component="p">{displayDate(modal.date)} · {modal.time}–{clock(minutes(modal.time)+modal.duration)}</Typography>
     <Typography component="p">{money(modal.price)}</Typography>
     <ToggleButtonGroup className="payment-toggle" exclusive fullWidth value={modal.paid} aria-label="Оплата урока" onChange={(_,paid)=>{if(paid!==null)togglePayment(paid);}}>
      <ToggleButton autoFocus value={false}>Не оплачено</ToggleButton><ToggleButton value={true}>Оплачено</ToggleButton>
     </ToggleButtonGroup>
     <Typography component="div" className="save-feedback" role="status">{savedAt&&now-savedAt<3500?'✓ Сохранено':''}</Typography>
     {saveError&&<Alert severity="error">{saveError}</Alert>}
     <div className="quick-actions">
      <Button variant="contained" onClick={()=>edit(data.lessons.find(l=>l.id===modal.id))}>Редактировать</Button>
      <IconButton className="lesson-delete" aria-label="Удалить занятие" title="Удалить занятие" onClick={cancelLesson}>
       <SvgIcon><path d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Zm4 2v7m4-7v7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></SvgIcon>
      </IconButton>
     </div>
    </DialogContent>:<form onSubmit={submit} className="dialog-form">
     <DialogContent className="form-content">
      {modal.type==='student'?<>
       {modal.id&&<p className="muted">Новые ставка и длительность применяются к новым занятиям. Уже созданные уроки сохранят свои значения.</p>}
       <TextField label="Имя ученика" autoFocus required value={modal.name} onChange={e=>update({name:e.target.value})}/>
       <TextField label="Стоимость урока, ₽" type="number" required value={modal.rate} onChange={e=>update({rate:e.target.value})} slotProps={{htmlInput:{min:0,step:'0.01'}}}/>
       <TextField label="Длительность урока, мин" type="number" required value={modal.duration} onChange={e=>update({duration:e.target.value})} slotProps={{htmlInput:{min:1,max:1440,step:1}}}/>
      </>:<>
       <StudentSelect students={data.students} value={modal.studentId} autoFocus onChange={e=>update({studentId:e.target.value,duration:data.students.find(s=>s.id===e.target.value).duration||60,...(!modal.id?{price:data.students.find(s=>s.id===e.target.value).rate}:{})})}/>
       <div className="form-row"><LessonDateField label={modal.repeat?'Дата начала':'Дата'} value={modal.date} onChange={date=>update({date})}/>{(!modal.repeat||modal.id)&&<TextField label="Начало" type="time" required value={modal.time} onChange={e=>update({time:e.target.value})} slotProps={{inputLabel:{shrink:true}}}/>}</div>
       <div className="form-row"><Typography component="p" className="lesson-duration">Длительность: <strong>{modal.duration} мин</strong></Typography><TextField label="Стоимость, ₽" type="number" required value={modal.price} onChange={e=>update({price:e.target.value})} slotProps={{htmlInput:{min:0,step:'0.01'}}}/></div>
       {!modal.id&&<>
        <FormControlLabel control={<Checkbox checked={modal.repeat} onChange={e=>update({repeat:e.target.checked})}/>} label="Повторять каждую неделю"/>
        {modal.repeat&&<fieldset className="repeat-options"><legend>Дни повторения</legend><div className="weekdays">{days.map((day,i)=><FormControlLabel key={day} label={day} control={<Checkbox checked={modal.weekdays.includes(i)} onChange={e=>update({weekdays:e.target.checked?[...modal.weekdays,i]:modal.weekdays.filter(v=>v!==i),dayTimes:{...modal.dayTimes,[i]:modal.dayTimes[i]||modal.time}})}/>}/>)}</div>
         {[...modal.weekdays].sort((a,b)=>a-b).map(i=><TextField key={i} className="schedule-day" label={`Время начала · ${days[i]}`} type="time" required value={modal.dayTimes[i]||""} onChange={e=>update({dayTimes:{...modal.dayTimes,[i]:e.target.value}})} slotProps={{inputLabel:{shrink:true}}}/>)}
         <p className="muted">Повторения до 31.05.2027 включительно.</p>
        </fieldset>}
       </>}
       {modal.id&&<><p className="muted">Изменения применятся только к этому занятию. Проведение определяется автоматически после окончания урока.</p><Typography component="p" fontWeight={600}>{lessonLabel(modal,now)}</Typography><Button color="error" onClick={cancelLesson}>Отменить и удалить занятие</Button></>}
      </>}
      {error&&<Alert severity="error">{error}</Alert>}{saveError&&<Alert severity="error">{saveError}</Alert>}
     </DialogContent>
     <DialogActions><Button onClick={closeModal}>Закрыть</Button><Button variant="contained" type="submit">Сохранить</Button></DialogActions>
    </form>}
   </>}
  </Dialog>
  <Dialog role="alertdialog" open={Boolean(confirmation)} onClose={()=>setConfirmation(null)} fullWidth maxWidth={false} aria-labelledby="confirm-title" aria-describedby="confirm-description" slotProps={{paper:{className:'app-dialog compact'}}}>
   {confirmation&&<>
    <DialogTitle id="confirm-title">{confirmation==='delete'?(modal?.seriesId?'Какие занятия удалить?':'Удалить это занятие?'):'Закрыть без сохранения?'}</DialogTitle>
    <DialogContent>
     <Typography component="p" id="confirm-description">{confirmation==='delete'?`${data.students.find(s=>s.id===modal?.studentId)?.name}, ${displayDate(modal.date)}, ${modal.time}${modal.seriesId?'':'. Остальные занятия сохранятся. Удаление необратимо.'}`:'В форме есть несохранённые изменения. При закрытии они будут потеряны.'}</Typography>
     {confirmation==='delete'&&modal?.seriesId&&<div className="series-delete-actions">
      <Button className="series-delete-choice" color="error" fullWidth onClick={()=>confirmAction('single')}>Только это занятие</Button>
      <Button className="series-delete-choice" color="error" fullWidth onClick={()=>confirmAction('following')}>Это и последующие занятия серии</Button>
     </div>}
    </DialogContent>
    {confirmation==='delete'&&modal?.seriesId?<DialogActions className="series-delete-footer"><Button className="series-delete-cancel" variant="text" autoFocus onClick={()=>setConfirmation(null)}>Отменить</Button></DialogActions>:<DialogActions><Button autoFocus onClick={()=>setConfirmation(null)}>{confirmation==='delete'?'Оставить занятие':'Продолжить редактирование'}</Button><Button color="error" onClick={()=>confirmAction()}>{confirmation==='delete'?'Удалить занятие':'Закрыть без сохранения'}</Button></DialogActions>}
   </>}
  </Dialog>
 </main>;
}
createRoot(document.getElementById('root')).render(<ThemeProvider theme={theme}><GlobalStyles styles={{':root':designCssVariables}}/><AuthGate>{props=><App {...props}/>}</AuthGate></ThemeProvider>);
