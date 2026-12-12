import React,{useState} from 'react';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import {addDays,iso} from './domain.js';

const money=value=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB'}).format(value);
function exampleDate(offset){const [year,month,day]=iso(addDays(new Date(),offset)).split('-');return `${day}.${month}.${year}`;}
function ExampleField(props){return <TextField {...props} slotProps={{input:{readOnly:true}}}/>;}
function Hint({children,done=false}){return <Typography component="p" className={`onboarding-example-hint${done?' complete':''}`} aria-live="polite"><span aria-hidden="true">{done?'✓':'↓'}</span> {children}</Typography>;}

function StudentExample(){
 const [phase,setPhase]=useState(0);
 return <>
  <Hint done={phase===2}>{phase===0?'Нажмите «Добавить ученика».':phase===1?'Посмотрите пример заполнения и нажмите «Сохранить».':'Ученик добавлен в учебном примере.'}</Hint>
  {phase===0?<Button className="onboarding-target" onClick={()=>setPhase(1)}>Добавить ученика</Button>:phase===1?<div className="onboarding-example-form">
   <ExampleField label="Имя ученика" value="Анна"/>
   <div className="onboarding-example-row"><ExampleField label="Стоимость урока, ₽" value="1500"/><ExampleField label="Длительность, мин" value="60"/></div>
   <Button variant="contained" className="onboarding-target" onClick={()=>setPhase(2)}>Сохранить</Button>
  </div>:<div className="onboarding-example-student"><span className="onboarding-example-avatar" aria-hidden="true">А</span><div><strong>Анна</strong><Typography component="p">{money(1500)} · 60 мин</Typography></div></div>}
 </>;
}
function LessonExample(){
 const [phase,setPhase]=useState(0);
 return <>
  <Hint done={phase===2}>{phase===0?'Нажмите «Добавить занятие».':phase===1?'Посмотрите пример даты и времени, затем нажмите «Сохранить».':'Так занятие появится в календаре.'}</Hint>
  {phase===0?<Button variant="contained" className="onboarding-target" onClick={()=>setPhase(1)}>Добавить занятие</Button>:phase===1?<div className="onboarding-example-form">
   <ExampleField label="Ученик" value="Анна"/>
   <div className="onboarding-example-row"><ExampleField label="Дата" value={exampleDate(1)}/><ExampleField label="Начало" value="16:00"/></div>
   <Typography component="p" className="muted">60 мин · {money(1500)}</Typography>
   <Button variant="contained" className="onboarding-target" onClick={()=>setPhase(2)}>Сохранить</Button>
  </div>:<div className="onboarding-example-calendar"><Typography component="p" className="muted">{exampleDate(1)}</Typography><div className="onboarding-example-lesson planned"><strong>Анна</strong><span>16:00–17:00</span><small>Запланировано</small></div></div>}
 </>;
}
function PaymentExample(){
 const [opened,setOpened]=useState(false),[paid,setPaid]=useState(false);
 return <>
  <Hint done={paid}>{!opened?'Нажмите на карточку урока.':paid?'Оплата отмечена — задолженность уменьшилась.':'Нажмите «Оплачено».'}</Hint>
  {!opened?<ButtonBase className="onboarding-example-lesson unpaid onboarding-target" aria-label="Открыть учебный урок Анны" onClick={()=>setOpened(true)}><strong>Анна</strong><span>{exampleDate(-1)} · 16:00–17:00</span><small>Не оплачено</small></ButtonBase>:<div className={`onboarding-example-payment ${paid?'paid':'unpaid'}`}>
   <Typography component="h3">Занятие</Typography><strong>Анна</strong><Typography component="p">{exampleDate(-1)} · 16:00–17:00</Typography><Typography component="p">{money(1500)}</Typography>
   <ToggleButtonGroup value={paid} exclusive fullWidth aria-label="Оплата в учебном примере" onChange={(_,value)=>{if(value!==null)setPaid(value);}}>
    <ToggleButton value={false}>Не оплачено</ToggleButton><ToggleButton value={true} className={paid?'':'onboarding-target'}>Оплачено</ToggleButton>
   </ToggleButtonGroup>
   <Typography component="p" className="onboarding-example-payment-status">{paid?'✓ Оплачено':'Не оплачено'}</Typography>
  </div>}
  <div className="onboarding-example-debt"><span>Задолженность в примере</span><strong>{money(paid?0:1500)}</strong></div>
 </>;
}

export default function OnboardingExample({step}){
 return <section className="onboarding-example" aria-label="Учебный пример">
  <Typography component="p" className="onboarding-example-caption">Учебный пример · записи не сохраняются</Typography>
  {step===0?<StudentExample/>:step===1?<LessonExample/>:<PaymentExample/>}
 </section>;
}
