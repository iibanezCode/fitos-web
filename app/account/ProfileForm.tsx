'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {account,AccountError,type Profile,type ProfileInput} from './api';
import {useProfile} from './ProfileProvider';
import {SettingsFrame,ProfileGate,AccountFeedback} from './SettingsFrame';
import {zones} from './timezone';
function Form({profile}:{profile:Profile}){
 const {update}=useProfile();const [data,setData]=useState<ProfileInput>({display_name:profile.display_name,timezone:profile.timezone,units:profile.units});
 const [dialog,setDialog]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState<unknown>(null),[fieldError,setFieldError]=useState(''),[saved,setSaved]=useState('');
 const busy=useRef(false),confirm=useRef<HTMLButtonElement>(null),cancel=useRef<HTMLButtonElement>(null),previous=useRef<HTMLElement|null>(null);
 useEffect(()=>{if(!dialog)return;previous.current=document.activeElement as HTMLElement;confirm.current?.focus();return()=>previous.current?.focus();},[dialog]);
 async function save(){if(busy.current)return;busy.current=true;setPending(true);setError(null);setFieldError('');setSaved('');try{update(await account.saveProfile({...data,display_name:data.display_name.trim()}));setSaved('Perfil guardado');}catch(e){if(e instanceof AccountError&&e.status===422)setFieldError('Revisa el nombre y la zona horaria.');else setError(e);}finally{busy.current=false;setPending(false);}}
 function submit(e:FormEvent){e.preventDefault();setSaved('');if(!data.display_name.trim()){setFieldError('Escribe tu nombre visible.');return;}if(data.timezone!==profile.timezone)setDialog(true);else void save();}
 return <SettingsFrame title="Perfil" saved={saved}><form onSubmit={submit}>
 <label>Nombre visible<input autoComplete="name" value={data.display_name} disabled={pending} onChange={e=>setData({...data,display_name:e.target.value})} aria-invalid={!!fieldError} aria-describedby={fieldError?'profile-error':undefined}/></label>
 <label>Zona horaria<select value={data.timezone} disabled={pending} onChange={e=>setData({...data,timezone:e.target.value})} aria-describedby={fieldError?'profile-error':undefined}>{Array.from(new Set([profile.timezone,'UTC',...zones()])).map(zone=><option key={zone}>{zone}</option>)}</select></label>
 <label>Unidades<select value={data.units} disabled={pending} onChange={e=>setData({...data,units:e.target.value as Profile['units']})}><option value="kg">Kilogramos (kg)</option><option value="lb">Libras (lb)</option></select></label>
 <label>Idioma<input readOnly value="es-ES"/></label>{fieldError&&<p id="profile-error" role="alert">{fieldError}</p>}<AccountFeedback error={error}/><button disabled={pending}>{pending?'Guardando…':'Guardar perfil'}</button></form>
 {dialog&&<div className="account-overlay"><div role="dialog" aria-modal="true" aria-labelledby="zone-title" aria-describedby="zone-warning" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();setDialog(false);}if(e.key==='Tab'){e.preventDefault();(document.activeElement===confirm.current?cancel.current:confirm.current)?.focus();}}}><h2 id="zone-title">Cambiar zona horaria</h2><p id="zone-warning">Las semanas y fechas se recalcularán con la nueva zona horaria.</p><div className="account-actions"><button ref={confirm} onClick={()=>{setDialog(false);void save();}}>Confirmar y guardar</button><button ref={cancel} onClick={()=>setDialog(false)}>Cancelar</button></div></div></div>}
 </SettingsFrame>;
}
export function ProfileForm(){const {profile}=useProfile();return <ProfileGate>{profile&&<Form profile={profile}/>}</ProfileGate>;}
