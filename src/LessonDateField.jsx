import React, {useEffect, useId, useRef, useState} from 'react';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';
import SvgIcon from '@mui/material/SvgIcon';
import Popover from '@mui/material/Popover';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';

const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const iso=date=>`${String(date.getFullYear()).padStart(4,'0')}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const fromISO=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)?new Date(`${value}T12:00:00`):new Date();
const addDays=(date,n)=>{const next=new Date(date);next.setDate(next.getDate()+n);return next;};
const firstOfMonth=date=>{const next=new Date(date);next.setDate(1);next.setHours(12,0,0,0);return next;};
const shiftedMonth=(date,n)=>{const next=firstOfMonth(date);next.setMonth(next.getMonth()+n);const last=addDays(shiftFirst(next),-1).getDate();next.setDate(Math.min(date.getDate(),last));return next;};
const shiftFirst=date=>{const next=firstOfMonth(date);next.setMonth(next.getMonth()+1);return next;};
const fullDate=date=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric'}).formatToParts(date).filter(p=>p.type!=='literal').map(p=>p.value).join(' ');
const monthTitle=date=>{const name=new Intl.DateTimeFormat('ru-RU',{month:'long'}).format(date);return `${name[0].toUpperCase()}${name.slice(1)} ${date.getFullYear()}`;};

export default function LessonDateField({label,value,onChange}){
 const fieldRef=useRef(null),dayRefs=useRef(new Map());
 const id=useId();
 const [anchor,setAnchor]=useState(null);
 const [month,setMonth]=useState(()=>firstOfMonth(fromISO(value)));
 const [focused,setFocused]=useState(()=>iso(fromISO(value)));
 const open=Boolean(anchor);
 const start=addDays(month,-((month.getDay()+6)%7));
 const dates=Array.from({length:42},(_,i)=>addDays(start,i));
 useEffect(()=>{
  if(!open)return;
  const timer=setTimeout(()=>dayRefs.current.get(focused)?.focus(),0);
  return()=>clearTimeout(timer);
 },[open,focused]);
 function openPicker(){const selected=fromISO(value);setMonth(firstOfMonth(selected));setFocused(iso(selected));setAnchor(fieldRef.current);}
 function choose(date){onChange(iso(date));setAnchor(null);}
 function moveFocus(date){setMonth(firstOfMonth(date));setFocused(iso(date));}
 function navigate(n){moveFocus(shiftedMonth(fromISO(focused),n));}
 function keyDown(event){
  const current=fromISO(focused),weekday=(current.getDay()+6)%7;
  const steps={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7,Home:-weekday,End:6-weekday};
  if(Object.hasOwn(steps,event.key)){event.preventDefault();event.stopPropagation();moveFocus(addDays(current,steps[event.key]));}
  else if(event.key==='PageUp'||event.key==='PageDown'){event.preventDefault();event.stopPropagation();navigate(event.key==='PageUp'?-1:1);}
 }
 return <>
  <TextField className="lesson-date-field" ref={fieldRef} label={label} type="date" required value={value} onChange={event=>onChange(event.target.value)}
   onKeyDown={event=>{if(event.target.tagName==='INPUT'&&(event.key==='F4'||event.key===' '||(event.altKey&&event.key==='ArrowDown'))){event.preventDefault();openPicker();}}}
   slotProps={{inputLabel:{shrink:true},input:{endAdornment:<InputAdornment position="end"><IconButton className="date-open" aria-label="Выбрать дату занятия" title="Выбрать дату занятия" aria-haspopup="dialog" aria-expanded={open} aria-controls={open?id:undefined} onClick={openPicker}>
    <SvgIcon><path d="M7 3v4m10-4v4M4 10h16M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></SvgIcon>
   </IconButton></InputAdornment>}}}/>
  <Popover open={open} anchorEl={anchor} onClose={()=>setAnchor(null)} anchorOrigin={{vertical:'bottom',horizontal:'left'}} transformOrigin={{vertical:'top',horizontal:'left'}} marginThreshold={16}
   slotProps={{paper:{className:'lesson-date-popover',id,role:'dialog','aria-label':'Выбор даты занятия'}}}>
   <div className="date-picker">
    <div className="date-picker-header"><IconButton aria-label="Предыдущий месяц выбора даты" onClick={()=>navigate(-1)}>←</IconButton><h2 aria-live="polite">{monthTitle(month)}</h2><IconButton aria-label="Следующий месяц выбора даты" onClick={()=>navigate(1)}>→</IconButton></div>
    <div className="date-picker-weekdays" aria-hidden="true">{weekdays.map(day=><span key={day}>{day}</span>)}</div>
    <div className="date-picker-days" role="group" aria-label="Дни месяца" onKeyDown={keyDown}>
     {dates.map(date=>{const key=iso(date),selected=key===value,today=key===iso(new Date());return <ButtonBase key={key} ref={node=>{if(node)dayRefs.current.set(key,node);else dayRefs.current.delete(key);}} tabIndex={key===focused?0:-1} aria-label={fullDate(date)} aria-pressed={selected} aria-current={today?'date':undefined} className={`date-picker-day${date.getMonth()!==month.getMonth()?' outside':''}${today?' current':''}${selected?' selected':''}`} onClick={()=>choose(date)}>{date.getDate()}</ButtonBase>;})}
    </div>
    <div className="date-picker-footer"><Button variant="text" onClick={()=>choose(new Date())}>Сегодня</Button><Button variant="text" className="date-picker-close" onClick={()=>setAnchor(null)}>Закрыть календарь</Button></div>
   </div>
  </Popover>
 </>;
}
