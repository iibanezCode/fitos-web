'use client';
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {Button,ButtonLink,Callout,Field, Skeleton} from '../ui';
import {auth} from '../auth/api';
import {AuthFrame} from '../auth/AuthFrame';
import {account,AccountError,accountMessage} from './api';
import {browserZone} from './timezone';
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
 const feedback=state==='error'?<div className="auth-feedback" role="alert"><Callout tone="error" title="No se ha podido comprobar tu sesión." actions={<Button onClick={()=>void check()}>Volver a intentar</Button>}/></div>
  :state==='saved'?<div className="auth-feedback" role="status"><Callout tone="info" title="Todo listo" actions={<ButtonLink href="/app/hoy" variant="primary">Ir a Hoy</ButtonLink>}>Tu nombre se ha guardado.</Callout></div>
  :error!=null?<div className="auth-feedback" role="alert"><Callout tone="error" title={accountMessage(error)} actions={error instanceof AccountError&&error.status===401?<ButtonLink href="/login?next=/onboarding">Iniciar sesión</ButtonLink>:undefined}/></div>:null;
 return <AuthFrame title="Bienvenida" description="Un último paso antes de empezar." feedback={feedback}>
 {state==='loading'?<Skeleton variant="lines" label="Comprobando tu sesión…"/>:state==='ready'?<form className="auth-form" onSubmit={save}>
 <h2>¿Cómo quieres que te llamemos?</h2><p>Podrás cambiarlo más adelante en Ajustes.</p>
 <Field label="Nombre visible" autoComplete="name" value={name} onChange={e=>setName(e.target.value)} error={fieldError||undefined} disabled={pending}/>
 <Button type="submit" variant="primary" wide disabled={pending}>{pending?'Guardando…':'Continuar a Hoy'}</Button><p role="status">{pending?'Preparando tu espacio…':''}</p></form>:undefined}
 </AuthFrame>;
}
