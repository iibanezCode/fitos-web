'use client';
import {useState,type FormEvent} from 'react';
import {Button,ButtonLink,Field} from '../ui';
import {auth,message} from './api';
import {AuthFrame,AuthFeedback} from './AuthFrame';
export function ForgotPassword(){const[email,setEmail]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState('');async function submit(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');try{await auth.forgot(email);setDone(true);}catch(e){setError(message(e));}finally{setBusy(false);}}
return done?<AuthFrame title="Revisa tu correo" description="Si existe una cuenta con ese correo, recibirás un enlace para crear una contraseña nueva."><p>Revisa también la carpeta de correo no deseado.</p><ButtonLink href="/login" variant="tertiary">Volver a iniciar sesión</ButtonLink></AuthFrame>:<AuthFrame title="Recupera tu acceso" description="Introduce tu correo y te enviaremos instrucciones para crear una nueva contraseña." feedback={<AuthFeedback error={error}/>}>
 <form className="auth-form" onSubmit={submit}>
  <Field label="Correo electrónico" type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/>
  <Button type="submit" variant="primary" wide disabled={busy}>{busy?'Enviando…':'Enviar instrucciones'}</Button>
 </form>
 <p className="auth-links"><ButtonLink href="/login" variant="tertiary">Volver a iniciar sesión</ButtonLink></p>
</AuthFrame>;}
