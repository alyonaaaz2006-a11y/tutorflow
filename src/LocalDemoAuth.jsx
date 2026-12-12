import React, {useEffect, useState} from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

// Public demonstration credentials; this client-side gate is not a security boundary.
const DEMO_ACCOUNT = {id:'demo-tutor',name:'Демо-репетитор',email:'demo@tutorflow.local',password:'TutorFlow2026'};
const DEMO_USER = {id:DEMO_ACCOUNT.id,name:DEMO_ACCOUNT.name,email:DEMO_ACCOUNT.email};
const SESSION_KEY = 'tutorflow-demo-session-v1';

function readSession(){
 try {
  const raw=localStorage.getItem(SESSION_KEY);
  if(!raw)return {user:null,error:''};
  const session=JSON.parse(raw);
  if(session?.version===1&&session?.userId===DEMO_ACCOUNT.id)return {user:DEMO_USER,error:''};
  return {user:null,error:'Сохранённый вход недействителен. Войдите заново.'};
 }catch{return {user:null,error:'Не удалось прочитать сохранённый вход. Попробуйте войти заново.'};}
}

function DemoLogin({onLogin,initialError}){
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [error,setError]=useState(initialError);
 useEffect(()=>{setError(initialError);},[initialError]);
 function submit(event){event.preventDefault();setError(onLogin(email,password));}
 return <main className="auth-page">
  <Card variant="outlined" className="auth-card">
   <CardContent className="auth-content">
    <Typography component="p" className="eyebrow">TutorFlow · демо</Typography>
    <Typography component="h1" className="auth-title">Вход в TutorFlow</Typography>
    <Typography component="p" className="muted">Управляйте учениками, занятиями и оплатами.</Typography>
    <form className="auth-form" onSubmit={submit}>
     <TextField label="Email" type="email" name="email" autoComplete="username" autoFocus required value={email} onChange={event=>{setEmail(event.target.value);setError('');}} slotProps={{inputLabel:{shrink:true}}}/>
     <TextField label="Пароль" type="password" name="password" autoComplete="current-password" required value={password} onChange={event=>{setPassword(event.target.value);setError('');}} slotProps={{inputLabel:{shrink:true}}}/>
     {error&&<Alert severity="error">{error}</Alert>}
     <Button variant="contained" type="submit" fullWidth>Войти</Button>
    </form>
    <div className="demo-credentials">
     <Typography component="strong">Данные для демо</Typography>
     <Typography component="p">Email: <strong>{DEMO_ACCOUNT.email}</strong></Typography>
     <Typography component="p">Пароль: <strong>{DEMO_ACCOUNT.password}</strong></Typography>
    </div>
    <Typography component="p" className="auth-note">Это демонстрационный вход без защиты данных. Записи хранятся в этом браузере; выход их не удаляет.</Typography>
   </CardContent>
  </Card>
 </main>;
}

export default function AuthGate({children}){
 const [session,setSession]=useState(readSession);
 const [logoutError,setLogoutError]=useState('');
 useEffect(()=>{
  const sync=event=>{if(event.key===SESSION_KEY||event.key===null){setSession(readSession());setLogoutError('');}};
  window.addEventListener('storage',sync);
  return()=>window.removeEventListener('storage',sync);
 },[]);
 function login(email,password){
  if(email.trim().toLowerCase()!==DEMO_ACCOUNT.email||password!==DEMO_ACCOUNT.password)return 'Неверный email или пароль.';
  try {
   localStorage.setItem(SESSION_KEY,JSON.stringify({version:1,userId:DEMO_ACCOUNT.id}));
   setSession({user:DEMO_USER,error:''});setLogoutError('');return '';
  }catch{return 'Не удалось сохранить вход в браузере. Проверьте доступ к хранилищу и попробуйте снова.';}
 }
 function logout(){
  try {localStorage.removeItem(SESSION_KEY);setSession({user:null,error:''});setLogoutError('');}
  catch{setLogoutError('Не удалось выйти: браузер не разрешил удалить сохранённый вход. Попробуйте снова.');}
 }
 if(!session.user)return <DemoLogin onLogin={login} initialError={session.error}/>;
 return children({user:session.user,onLogout:logout,authError:logoutError});
}
