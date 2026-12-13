'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { Button, ButtonLink, Callout, Field } from '../ui';
import { auth, AuthError, message } from './api';
import { AuthFrame, AuthFeedback } from './AuthFrame';
export function RegisterForm() {
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[seconds,setSeconds]=useState(0),[resent,setResent]=useState(false);
 useEffect(()=>{if(!seconds)return;const timer=setTimeout(()=>setSeconds(s=>Math.max(0,s-1)),1000);return()=>clearTimeout(timer);},[seconds]);
 async function resend(){if(busy||seconds)return;setBusy(true);setError('');try{await auth.resend(email);setResent(true);}catch(e){if(e instanceof AuthError&&e.code==='resend_cooldown'){setSeconds(e.retryAfter);setError('Espera antes de solicitar otro enlace.');}else setError(message(e));}finally{setBusy(false);}}
 async function submit(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');try{await auth.register(email,password);setDone(true);}catch(e){setError(message(e));}finally{setBusy(false);}}
 if(done)return <AuthFrame title="Revisa tu correo" description="Si podemos procesar la solicitud, recibirás un enlace para confirmar tu dirección." feedback={<><AuthFeedback error={error}/>{resent&&<div role="status"><Callout tone="info" title="Si podemos procesar la solicitud, recibirás un nuevo enlace."/></div>}</>}>
  <p>Revisa también la carpeta de correo no deseado.</p>
  <Button wide disabled={busy||seconds>0} onClick={()=>void resend()}>{seconds?`Reenviar en ${seconds} s`:busy?'Enviando…':'Reenviar enlace'}</Button>
  <p className="auth-links"><ButtonLink href="/login" variant="tertiary">Volver a iniciar sesión</ButtonLink></p>
 </AuthFrame>;
 return <AuthFrame title="Crea tu espacio" description="Guarda tus rutinas y sesiones en tu espacio personal.">
  <form className="auth-form" onSubmit={submit}>
   <Field label="Correo electrónico" type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/>
   <Field label="Contraseña" type="password" required autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} hint="Usa al menos 12 caracteres." error={error||undefined}/>
   <Button type="submit" variant="primary" wide disabled={busy}>{busy?'Creando cuenta…':'Crear cuenta'}</Button>
  </form>
  <p className="auth-links">¿Ya tienes cuenta? <ButtonLink href="/login" variant="tertiary">Iniciar sesión</ButtonLink></p>
 </AuthFrame>;
}
