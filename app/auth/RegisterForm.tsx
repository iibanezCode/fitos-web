'use client';
import { useState, type FormEvent } from 'react';
import { auth, message } from './api';
import { AuthFrame } from './AuthFrame';
export function RegisterForm() {
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
 async function submit(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');try{await auth.register(email,password);setDone(true);}catch(e){setError(message(e));}finally{setBusy(false);}}
 if(done)return <AuthFrame title="Revisa tu correo" description="Si podemos procesar la solicitud, recibirás un enlace para confirmar tu dirección."><p>Revisa también la carpeta de correo no deseado.</p><a href="/login">Volver a iniciar sesión</a></AuthFrame>;
 return <AuthFrame title="Crea tu espacio" description="Guarda tus rutinas y sesiones en tu espacio personal."><form onSubmit={submit}><label>Correo electrónico<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Contraseña<input type="password" required autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} aria-describedby="password-help password-error" aria-invalid={!!error}/></label><p id="password-help">Usa al menos 12 caracteres.</p><p id="password-error" className="auth-error" role="alert">{error}</p><button disabled={busy}>{busy?'Creando cuenta…':'Crear cuenta'}</button></form><p>¿Ya tienes cuenta? <a href="/login">Iniciar sesión</a></p></AuthFrame>;
}
