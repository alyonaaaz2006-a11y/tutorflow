import React,{useState} from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MobileStepper from '@mui/material/MobileStepper';
import Typography from '@mui/material/Typography';
import OnboardingExample from './OnboardingExample.jsx';

const steps=[
 {title:'Добавьте ученика',text:'Укажите имя, стоимость и длительность занятия. Позже ученика можно выбрать в фильтре и отредактировать.'},
 {title:'Составьте расписание',text:'Добавьте разовый урок или повторения по дням недели. Переключайтесь между неделей и месяцем, чтобы видеть расписание на нужный период.'},
 {title:'Отмечайте оплату',text:'Нажмите на урок и выберите «Оплачено». Красный цвет — завершившийся неоплаченный урок, зелёный — оплаченный. Синий урок с ✓ оплачен заранее.'},
];

export default function Onboarding({userId,enabled=true}){
 const key=`tutorflow-onboarding-v2:${userId}`;
 const [open,setOpen]=useState(()=>{try{return localStorage.getItem(key)!=='done';}catch{return true;}});
 const [step,setStep]=useState(0);
 function finish(){
  // This preference must never block access or modify any pupil/lesson records.
  try{localStorage.setItem(key,'done');}catch{}
  setOpen(false);
 }
 if(!open||!enabled)return null;
 return <Dialog open aria-labelledby="onboarding-title" aria-describedby="onboarding-description" onClose={(_,reason)=>{if(reason==='escapeKeyDown')finish();}} slotProps={{paper:{className:'onboarding-dialog'}}}>
  <DialogTitle id="onboarding-title">Добро пожаловать в TutorFlow</DialogTitle>
  <DialogContent className="onboarding-content">
   <Typography className="eyebrow" component="p" role="status" aria-live="polite">Шаг {step+1} из {steps.length}</Typography>
   <Typography component="h2" className="onboarding-step-title">{steps[step].title}</Typography>
   <Typography id="onboarding-description">{steps[step].text}</Typography>
   <OnboardingExample key={step} step={step}/>
   {step===2&&<div className="onboarding-legend" aria-hidden="true"><i className="planned"/><i className="unpaid"/><i className="paid"/><span>✓</span></div>}
  </DialogContent>
  <MobileStepper className="onboarding-stepper" variant="dots" steps={steps.length} activeStep={step} position="static"
   backButton={<Button variant="text" disabled={step===0} onClick={()=>setStep(value=>value-1)}>Назад</Button>}
   nextButton={<Button variant="contained" onClick={()=>step===steps.length-1?finish():setStep(value=>value+1)}>{step===steps.length-1?'Начать работу':'Далее'}</Button>}/>
  <DialogActions className="onboarding-footer"><Button variant="text" aria-label="Пропустить знакомство" onClick={finish}>Пропустить</Button></DialogActions>
 </Dialog>;
}
