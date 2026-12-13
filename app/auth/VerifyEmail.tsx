'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Button,ButtonLink,Callout,Field} from '../ui';
import {auth,AuthError,message} from './api';
import {AuthFrame,AuthFeedback} from './AuthFrame';
const pending=new Map<string,Promise<unknown>>();
function verifyOnce(token:string){let p=pending.get(token);if(!p){p=auth.verify(token);pending.set(token,p);p.finally(()=>pending.delete(token)).catch(()=>{});}return p;}
export function VerifyEmail(){
 const [state,setState]=useState<'loading'|'verified'|'expired'|'error'>('loading'),[email,setEmail]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[seconds,setSeconds]=useState(0);
 const tokenRef=useRef<string|null|undefined>(undefined);
 useEffect(()=>{if(tokenRef.current===undefined){const url=new URL(window.location.href);tokenRef.current=url.searchParams.get('token');url.searchParams.delete('token');window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);}const token=tokenRef.current;if(!token){setState('expired');return;}let active=true;verifyOnce(token).then(()=>{if(active)setState('verified');}).catch(e=>{if(active){setState(e instanceof AuthError&&e.code==='token_expired_or_used'?'expired':'error');setError(message(e));}});return()=>{active=false;};},[]);
 useEffect(()=>{if(!seconds)return;const id=setTimeout(()=>setSeconds(s=>Math.max(0,s-1)),1000);return()=>clearTimeout(id);},[seconds]);
 async function resend(e:FormEvent){e.preventDefault();if(busy||seconds)return;setBusy(true);setError('');try{await auth.resend(email);setSent(true);}catch(e){if(e instanceof AuthError&&e.code==='resend_cooldown'){setSeconds(e.retryAfter);setError('Espera antes de solicitar otro enlace.');}else setError(message(e));}finally{setBusy(false);}}
 if(state==='loading')return <AuthFrame title="Confirmando tu correo" description="Estamos comprobando tu enlace de confirmación."><p role="status">Confirmando…</p></AuthFrame>;
 if(state==='verified')return <AuthFrame title="Correo confirmado" description="Tu cuenta está verificada. Ya puedes iniciar sesión."><ButtonLink href="/login" variant="primary" wide>Ir a iniciar sesión</ButtonLink></AuthFrame>;
 return <AuthFrame title={state==='expired'?'Este enlace ya no sirve':'No hemos podido confirmar tu correo'} description="Puedes solicitar un nuevo enlace de confirmación." feedback={<><AuthFeedback error={error}/>{sent&&<div role="status"><Callout tone="info" title="Si podemos procesar la solicitud, recibirás un nuevo enlace."/></div>}</>}>
  <form className="auth-form" onSubmit={resend}>
   <Field label="Correo electrónico" type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/>
   <Button type="submit" variant="primary" wide disabled={busy||seconds>0}>{seconds?`Reenviar en ${seconds} s`:busy?'Enviando…':'Reenviar enlace'}</Button>
  </form>
  <p className="auth-links"><ButtonLink href="/login" variant="tertiary">Volver a iniciar sesión</ButtonLink></p>
 </AuthFrame>;
}
