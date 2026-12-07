'use client';
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {auth} from '../auth/api';
import {AuthFrame} from '../auth/AuthFrame';
import {account,AccountError,accountMessage} from './api';
import {browserZone} from './timezone';
import './onboarding.css';
export function Onboarding(){
 const router=useRouter(),generation=useRef(0),busy=useRef(false);
 const [state,setState]=useState<'loading'|'ready'|'error'|'saved'>('loading');
 const [name,setName]=useState(''),[pending,setPending]=useState(false),[error,setError]=useState<unknown>(null),[fieldError,setFieldError]=useState('');
 const check=useCallback(async()=>{const id=++generation.current;setState('loading');try{const member=await auth.me();if(id!==generation.current)return;if(member.onboarded===true)router.replace('/app/hoy');else setState('ready');}catch(e){if(id!==generation.current)return;if((e as {status?:number})?.status===401)router.replace('/login?next=/onboarding');else setState('error');}},[router]);
 useEffect(()=>{void check();return()=>{generation.current++;};},[check]);
 async function save(e:FormEvent){e.preventDefault();if(busy.current)return;setError(null);setFieldError('');if(!name.trim()){setFieldError('Escribe tu nombre visible.');return;}
  busy.current=true;setPending(true);let timezone=browserZone();
  try{const data={display_name:name.trim(),timezone,units:'kg' as const};try{await account.saveProfile(data);}catch(e){if(e instanceof AccountError&&e.status===422&&timezone!=='Europe/Madrid'){timezone='Europe/Madrid';await account.saveProfile({...data,timezone});}else throw e;}
   try{await auth.me();}catch{/* the save already succeeded; the guard checks again */}
   setState('saved');router.replace('/app/hoy');
  }catch(e){if(e instanceof AccountError&&e.status===422)setFieldError('Revisa tu nombre visible.');else setError(e);}finally{busy.current=false;setPending(false);}
 }
 return <AuthFrame title="Bienvenida" description="Un último paso antes de empezar."><div className="onboarding">
 {state==='loading'?<p role="status">Comprobando tu sesión…</p>:state==='error'?<div role="alert"><p>No se ha podido comprobar tu sesión.</p><button onClick={()=>void check()}>Volver a intentar</button></div>:state==='saved'?<div role="status"><h2>Todo listo</h2><p>Tu nombre se ha guardado.</p><a href="/app/hoy">Ir a Hoy</a></div>:<form onSubmit={save}>
 <h2>¿Cómo quieres que te llamemos?</h2><p>Podrás cambiarlo más adelante en Ajustes.</p>
 <label htmlFor="onboarding-name">Nombre visible</label><input id="onboarding-name" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} aria-invalid={!!fieldError} aria-describedby={fieldError?'onboarding-error':undefined} disabled={pending}/>
 {fieldError&&<p id="onboarding-error" role="alert">{fieldError}</p>}
 {error!=null&&<div role="alert">{accountMessage(error)}{error instanceof AccountError&&error.status===401&&<a href="/login?next=/onboarding">Iniciar sesión</a>}</div>}
 <button disabled={pending}>{pending?'Guardando…':'Continuar a Hoy'}</button><p role="status">{pending?'Preparando tu espacio…':''}</p></form>}
 </div></AuthFrame>;
}
