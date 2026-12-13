'use client';
import {useRef,useState,type FormEvent} from 'react';
import {ConfirmDialog} from '../ui';
import {account,AccountError,type Profile,type ProfileInput} from './api';
import {useProfile} from './ProfileProvider';
import {SettingsFrame,ProfileGate,AccountFeedback} from './SettingsFrame';
import {zones} from './timezone';
function Form({profile}:{profile:Profile}){
 const {update}=useProfile();const [data,setData]=useState<ProfileInput>({display_name:profile.display_name,timezone:profile.timezone,units:profile.units});
 const [dialog,setDialog]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState<unknown>(null),[fieldError,setFieldError]=useState(''),[saved,setSaved]=useState('');
 const busy=useRef(false);
 async function save(){if(busy.current)return;busy.current=true;setPending(true);setError(null);setFieldError('');setSaved('');try{update(await account.saveProfile({...data,display_name:data.display_name.trim()}));setSaved('Perfil guardado');}catch(e){if(e instanceof AccountError&&e.status===422)setFieldError('Revisa el nombre y la zona horaria.');else setError(e);}finally{busy.current=false;setPending(false);}}
 function submit(e:FormEvent){e.preventDefault();setSaved('');if(!data.display_name.trim()){setFieldError('Escribe tu nombre visible.');return;}if(data.timezone!==profile.timezone)setDialog(true);else void save();}
 return <SettingsFrame title="Perfil" saved={saved}><form onSubmit={submit}>
 <label>Nombre visible<input autoComplete="name" value={data.display_name} disabled={pending} onChange={e=>setData({...data,display_name:e.target.value})} aria-invalid={!!fieldError} aria-describedby={fieldError?'profile-error':undefined}/></label>
 <label>Zona horaria<select value={data.timezone} disabled={pending} onChange={e=>setData({...data,timezone:e.target.value})} aria-describedby={fieldError?'profile-error':undefined}>{Array.from(new Set([profile.timezone,'UTC',...zones()])).map(zone=><option key={zone}>{zone}</option>)}</select></label>
 <label>Unidades<select value={data.units} disabled={pending} onChange={e=>setData({...data,units:e.target.value as Profile['units']})}><option value="kg">Kilogramos (kg)</option><option value="lb">Libras (lb)</option></select></label>
 <label>Idioma<input readOnly value="es-ES"/></label>{fieldError&&<p id="profile-error" role="alert">{fieldError}</p>}<AccountFeedback error={error}/><button disabled={pending}>{pending?'Guardando…':'Guardar perfil'}</button></form>
 {dialog&&<ConfirmDialog title="Cambiar zona horaria" tone="primary" focus="confirm" confirmLabel="Confirmar y guardar" onConfirm={()=>{setDialog(false);void save();}} onCancel={()=>setDialog(false)}>Las semanas y fechas se recalcularán con la nueva zona horaria.</ConfirmDialog>}
 </SettingsFrame>;
}
export function ProfileForm(){const {profile}=useProfile();return <ProfileGate>{profile&&<Form profile={profile}/>}</ProfileGate>;}
