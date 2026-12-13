'use client';
import {useEffect,useState,type FormEvent} from 'react';
import {Button,ButtonLink,Field,Skeleton} from '../ui';
import {auth,AuthError,message} from './api';
import {AuthFrame} from './AuthFrame';
export function ResetPassword(){const[token,setToken]=useState<string|null|undefined>(undefined),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[expired,setExpired]=useState(false),[error,setError]=useState('');
 useEffect(()=>{const url=new URL(window.location.href);const value=url.searchParams.get('token');if(value){setToken(value);url.searchParams.delete('token');window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);}else setToken(t=>t===undefined?null:t);},[]);
 async function submit(e:FormEvent){e.preventDefault();if(busy||!token)return;setBusy(true);setError('');try{await auth.reset(token,password);setDone(true);setPassword('');}catch(e){if(e instanceof AuthError&&e.code==='token_expired_or_used')setExpired(true);else setError(message(e));}finally{setBusy(false);}}
 if(token===undefined)return <AuthFrame title="Preparando el enlace" description="Un momento, por favor."><Skeleton variant="lines" label="Cargando…"/></AuthFrame>;
 if(!token||expired)return <AuthFrame title="Este enlace ya no sirve" description="El enlace ha caducado o ya se ha utilizado. Solicita uno nuevo para recuperar el acceso."><ButtonLink href="/forgot-password" variant="primary" wide>Solicitar otro enlace</ButtonLink></AuthFrame>;
 if(done)return <AuthFrame title="Contraseña actualizada" description="Ya puedes iniciar sesión con tu nueva contraseña. Las sesiones anteriores se han cerrado."><ButtonLink href="/login" variant="primary" wide>Ir a iniciar sesión</ButtonLink></AuthFrame>;
 return <AuthFrame title="Crea una contraseña nueva" description="Elige una contraseña de al menos 12 caracteres."><form className="auth-form" onSubmit={submit}>
  <Field label="Nueva contraseña" type="password" required autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} hint="Usa al menos 12 caracteres." error={error||undefined}/>
  <Button type="submit" variant="primary" wide disabled={busy}>{busy?'Guardando…':'Guardar contraseña'}</Button>
 </form></AuthFrame>;
}
