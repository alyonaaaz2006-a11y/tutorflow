import React,{useEffect,useState} from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {cloudConfigured,supabase} from './backend.js';
import LocalDemoAuth from './LocalDemoAuth.jsx';

function CloudLogin({onLogin,initialError=''}){
 const [email,setEmail]=useState(''),[password,setPassword]=useState('');
 const [error,setError]=useState(initialError),[busy,setBusy]=useState(false);
 async function submit(event){
  event.preventDefault();if(busy)return;setBusy(true);setError('');
  try{
   const {error}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password});
   if(error){setError('Не удалось войти. Проверьте email и пароль или повторите попытку позже.');return;}
   setPassword('');onLogin();
  }catch{setError('Нет соединения с сервером. Попробуйте ещё раз.');}
  finally{setBusy(false);}
 }
 return <main className="auth-page"><Card variant="outlined" className="auth-card"><CardContent className="auth-content">
  <Typography component="p" className="eyebrow">TutorFlow</Typography><Typography component="h1" className="auth-title">Вход в TutorFlow</Typography>
  <Typography component="p" className="muted">Управляйте учениками, занятиями и оплатами.</Typography>
  <form className="auth-form" onSubmit={submit}>
   <TextField label="Email" type="email" name="email" autoComplete="username" autoFocus required value={email} onChange={event=>{setEmail(event.target.value);setError('');}}/>
   <TextField label="Пароль" type="password" name="password" autoComplete="current-password" required value={password} onChange={event=>{setPassword(event.target.value);setError('');}}/>
   {error&&<Alert severity="error">{error}</Alert>}
   <Button variant="contained" type="submit" disabled={busy} fullWidth>{busy?'Вход…':'Войти'}</Button>
  </form>
  <Typography component="p" className="auth-note">Учебная публичная версия: используйте только вымышленные данные. Тестовые аккаунты указаны автором в форме сдачи. Записи каждого аккаунта хранятся отдельно на сервере.</Typography>
 </CardContent></Card></main>;
}
export default function AuthGate({children}){
 if(!cloudConfigured){
  if(import.meta.env.DEV)return <LocalDemoAuth>{props=>children({...props,cloud:false})}</LocalDemoAuth>;
  return <main className="auth-page"><Alert severity="error">Сервер авторизации не настроен. Обратитесь к автору приложения.</Alert></main>;
 }
 return <CloudAuth>{children}</CloudAuth>;
}
function CloudAuth({children}){
 const [session,setSession]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  supabase.auth.getSession().then(({data,error})=>{if(active){setSession(data.session);setLoading(false);if(error)setError('Не удалось восстановить вход. Войдите заново.');}}).catch(()=>{if(active){setLoading(false);setError('Не удалось восстановить вход. Войдите заново.');}});
  const {data}=supabase.auth.onAuthStateChange((_event,next)=>{if(active){setSession(next);setLoading(false);}});
  return()=>{active=false;data.subscription.unsubscribe();};
 },[]);
 async function logout(){
  setError('');try{const {error}=await supabase.auth.signOut({scope:'local'});if(error)setError('Не удалось выйти. Проверьте соединение и попробуйте снова.');}catch{setError('Не удалось выйти. Попробуйте снова.');}
 }
 if(loading)return <main className="auth-page"><Typography role="status">Проверяем вход…</Typography></main>;
 if(!session)return <CloudLogin initialError={error} onLogin={()=>setError('')}/>;
 return children({user:{id:session.user.id,email:session.user.email},onLogout:logout,authError:error,cloud:true});
}
