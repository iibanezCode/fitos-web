'use client';
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {Button,ButtonLink,Field} from '../ui';
import {auth,message} from './api';
import {AuthFrame,AuthFeedback} from './AuthFrame';
export function safeReturn(value:string|null){return value&&value.startsWith('/app/')&&!value.startsWith('//')&&!value.includes('\\')?value:'/app/hoy';}
export function LoginForm(){const[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');const router=useRouter();async function submit(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');try{await auth.login(email,password);router.replace(safeReturn(new URLSearchParams(window.location.search).get('next')));router.refresh();}catch(e){setError(message(e));}finally{setBusy(false);}}
return <AuthFrame title="Tu entrenamiento, a tu ritmo" description="Inicia sesión para volver a tu espacio personal." feedback={<AuthFeedback id="login-error" error={error}/>}>
 <form className="auth-form" onSubmit={submit}>
  <Field label="Correo electrónico" type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/>
  <Field label="Contraseña" type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} aria-describedby="login-error"/>
  <Button type="submit" variant="primary" wide disabled={busy}>{busy?'Iniciando sesión…':'Iniciar sesión'}</Button>
 </form>
 <p className="auth-links"><ButtonLink href="/forgot-password" variant="tertiary">¿Has olvidado tu contraseña?</ButtonLink></p>
 <p className="auth-links">¿Todavía no tienes cuenta? <ButtonLink href="/registro" variant="tertiary">Crear cuenta</ButtonLink></p>
</AuthFrame>;}
