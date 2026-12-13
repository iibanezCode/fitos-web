'use client';
import {useRef,useState,type FormEvent} from 'react';
import {Button,Card,ConfirmDialog,Field,Select} from '../ui';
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
 return <SettingsFrame title="Perfil" saved={saved}><AccountFeedback error={error}/><Card><form className="account-form" onSubmit={submit}>
 <Field label="Nombre visible" autoComplete="name" value={data.display_name} disabled={pending} onChange={e=>setData({...data,display_name:e.target.value})} error={fieldError||undefined} errorId="profile-error"/>
 <Select label="Zona horaria" value={data.timezone} disabled={pending} onChange={e=>setData({...data,timezone:e.target.value})} aria-describedby={fieldError?'profile-error':undefined}>{Array.from(new Set([profile.timezone,'UTC',...zones()])).map(zone=><option key={zone}>{zone}</option>)}</Select>
 <Select label="Unidades" value={data.units} disabled={pending} onChange={e=>setData({...data,units:e.target.value as Profile['units']})}><option value="kg">Kilogramos (kg)</option><option value="lb">Libras (lb)</option></Select>
 <Field label="Idioma" readOnly value="es-ES"/>
 <Button type="submit" variant="primary" disabled={pending}>{pending?'Guardando…':'Guardar perfil'}</Button></form></Card>
 {dialog&&<ConfirmDialog title="Cambiar zona horaria" tone="primary" focus="confirm" confirmLabel="Confirmar y guardar" onConfirm={()=>{setDialog(false);void save();}} onCancel={()=>setDialog(false)}>Las semanas y fechas se recalcularán con la nueva zona horaria.</ConfirmDialog>}
 </SettingsFrame>;
}
export function ProfileForm(){const {profile}=useProfile();return <ProfileGate>{profile&&<Form profile={profile}/>}</ProfileGate>;}
