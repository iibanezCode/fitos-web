'use client';
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {auth,message} from './api';
import {AuthFrame} from './AuthFrame';
export function safeReturn(value:string|null){return value&&value.startsWith('/app/')&&!value.startsWith('//')&&!value.includes('\\')?value:'/app/hoy';}
export function LoginForm(){const[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');const router=useRouter();async function submit(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');try{await auth.login(email,password);router.replace(safeReturn(new URLSearchParams(window.location.search).get('next')));router.refresh();}catch(e){setError(message(e));}finally{setBusy(false);}}
return <AuthFrame title="Tu entrenamiento, a tu ritmo" description="Inicia sesión para volver a tu espacio personal."><form onSubmit={submit}><label>Correo electrónico<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Contraseña<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} aria-describedby="login-error"/></label><p id="login-error" className="auth-error" role="alert">{error}</p><button disabled={busy}>{busy?'Iniciando sesión…':'Iniciar sesión'}</button></form><p><a href="/forgot-password">¿Has olvidado tu contraseña?</a></p><p>¿Todavía no tienes cuenta? <a href="/registro">Crear cuenta</a></p></AuthFrame>;}
