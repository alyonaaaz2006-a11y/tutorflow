import React,{useEffect,useRef,useState} from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import {loadRemoteTracker,saveRemoteTracker} from './backend.js';
export default function TrackerGate({children,...props}){
 return props.cloud?<CloudTracker key={props.user.id} {...props}>{children}</CloudTracker>:children(props);
}
function CloudTracker({children,...props}){
 const [state,setState]=useState({loading:true,data:null,error:''}),[attempt,setAttempt]=useState(0);
 const revision=useRef(0),saving=useRef(false),active=useRef(true);
 useEffect(()=>{
  active.current=true;let cancelled=false;
  loadRemoteTracker(props.user.id).then(result=>{if(!cancelled){revision.current=result.revision;setState({loading:false,data:result.data,error:''});}}).catch(()=>{if(!cancelled)setState({loading:false,data:null,error:'Не удалось загрузить записи. Проверьте соединение или обратитесь к автору.'});});
  return()=>{cancelled=true;active.current=false;};
 },[props.user.id,attempt]);
 async function persist(next){
  if(saving.current)throw Error('Дождитесь сохранения предыдущего изменения.');
  saving.current=true;
  try{const result=await saveRemoteTracker(next,revision.current);revision.current=result.revision;if(!active.current)throw Error('Вход изменился. Откройте расписание заново.');return result.data;}
  finally{saving.current=false;}
 }
 if(state.loading)return <main className="auth-page"><Typography role="status">Загружаем расписание…</Typography></main>;
 if(state.error)return <main className="auth-page"><div><Alert severity="error">{state.error}</Alert><Button onClick={()=>{setState(s=>({...s,loading:true}));setAttempt(a=>a+1);}}>Повторить</Button><Button onClick={props.onLogout}>Выйти</Button></div></main>;
 return children({...props,initial:state.data,onPersist:persist});
}
