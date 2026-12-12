import React from 'react';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import {iso,dateOf,addDays,monday,lessonStatus,lessonLabel,prepaid} from './domain.js';

const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const sortLessons=items=>[...items].sort((a,b)=>a.time.localeCompare(b.time)||a.id.localeCompare(b.id));
function statusSummary(items,now){
 const count=status=>items.filter(item=>lessonStatus(item,now)===status).length;
 return `Занятий: ${items.length}. Запланировано: ${count('planned')}. Не оплачено: ${count('unpaid')}. Оплачено: ${count('paid')}. Оплачено заранее: ${items.filter(item=>prepaid(item,now)).length}.`;
}
function Dots({items,now,limit}){
 return <span className="mobile-event-dots" aria-hidden="true">
  {items.slice(0,limit).map(item=><i key={item.id} className={`event-dot ${lessonStatus(item,now)}`}/>)}
  {items.length>limit&&<span className="mobile-dot-overflow">⋯</span>}
  {items.some(item=>prepaid(item,now))&&<span className="mobile-prepaid">✓</span>}
 </span>;
}

export function MobileCalendar({period,week,month,items,now,formatDate,onDay}){
 const weekly=period==='week';
 const first=weekly?week:monday(month);
 const lastDay=new Date(month.getFullYear(),month.getMonth()+1,0,12).getDate();
 const rows=weekly?1:Math.ceil((((month.getDay()+6)%7)+lastDay)/7);
 const dates=Array.from({length:weekly?7:rows*7},(_,i)=>addDays(first,i));
 return <section className={`mobile-calendar ${weekly?'mobile-week':'mobile-month'}`} aria-label={weekly?'Недельное расписание':'Месячное расписание'}>
  {!weekly&&<div className="mobile-calendar-weekdays" aria-hidden="true">{weekdays.map(day=><span key={day}>{day}</span>)}</div>}
  <div className="mobile-calendar-grid" style={{gridTemplateRows:`repeat(${weekly?7:rows},minmax(0,1fr))`}}>
   {dates.map((date,index)=>{
    const active=weekly||date.getMonth()===month.getMonth();
    const lessons=active?sortLessons(items.filter(item=>item.date===iso(date))):[];
    const today=iso(date)===iso(new Date(now));
    return <ButtonBase key={iso(date)} disabled={!active} className={`mobile-calendar-day${today?' today':''}${active?'':' outside-month'}`} data-date={iso(date)}
     aria-label={`${formatDate(date,true)}. ${statusSummary(lessons,now)}`} aria-current={today?'date':undefined} aria-haspopup="dialog" onClick={()=>onDay(iso(date))}>
     {weekly?<span className="mobile-week-label"><span className="mobile-weekday">{weekdays[index]}</span><span className="mobile-day-number">{date.getDate()}</span><span className="mobile-week-month">{formatDate(date).replace(/^\d+\s/,'')}</span></span>:<span className="mobile-day-number">{date.getDate()}</span>}
     <Dots items={lessons} now={now} limit={weekly?8:3}/>
    </ButtonBase>;
   })}
  </div>
 </section>;
}

export function MobileDay({date,items,now,formatDate,nameOf,describe,formatMoney,formatTime,onClose,onNavigate,onLesson,onAdd,hasStudents,filterName}){
 const lessons=sortLessons(items.filter(item=>item.date===date));
 const weekday=new Intl.DateTimeFormat('ru-RU',{weekday:'long'}).format(dateOf(date));
 return <Dialog open fullScreen className="mobile-day-dialog" aria-labelledby="mobile-day-title" onClose={onClose}>
  <DialogTitle component="div" id="mobile-day-heading-container" className="mobile-day-heading">
   <div className="mobile-day-top"><IconButton aria-label="Назад к календарю" onClick={onClose}>←</IconButton><div><Typography component="h2" id="mobile-day-title">{formatDate(dateOf(date),true)}</Typography><Typography component="p" className="muted mobile-day-weekday">{weekday}</Typography></div></div>
   <div className="mobile-day-navigation"><IconButton aria-label="Предыдущий день" onClick={()=>onNavigate(iso(addDays(dateOf(date),-1)))}>←</IconButton><Button onClick={()=>onNavigate(iso(new Date(now)))}>Сегодня</Button><IconButton aria-label="Следующий день" onClick={()=>onNavigate(iso(addDays(dateOf(date),1)))}>→</IconButton></div>
  </DialogTitle>
  <DialogContent className="mobile-day-content">
   {filterName&&<Typography className="muted">Ученик: {filterName}</Typography>}
   {lessons.length?<div className="mobile-day-list">{lessons.map(item=><ButtonBase key={item.id} className={`mobile-day-lesson ${lessonStatus(item,now)}`} aria-label={describe(item)} aria-haspopup="dialog" onClick={()=>onLesson(item)}>
    <strong>{nameOf(item)}</strong><span className="mobile-day-price">{formatMoney(item.price)}</span>
    <span className="mobile-day-time">{item.time}–{formatTime(item)}</span><span className="mobile-day-status">{lessonLabel(item,now)}</span>
   </ButtonBase>)}</div>:<div className="mobile-day-empty"><Typography component="h3">В этот день занятий нет</Typography><Typography className="muted">{filterName?'Можно добавить занятие для выбранного ученика.':hasStudents?'Добавьте занятие на эту дату или посмотрите соседние дни.':'Сначала добавьте ученика, затем запланируйте занятие.'}</Typography></div>}
  </DialogContent>
  <DialogActions className="mobile-day-actions"><Button variant="contained" fullWidth onClick={onAdd}>{hasStudents?'Добавить занятие':'Добавить ученика'}</Button></DialogActions>
 </Dialog>;
}
