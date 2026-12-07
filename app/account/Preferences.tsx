'use client';
import {useRef,useState} from 'react';
import {account,type Profile} from './api';
import {useProfile} from './ProfileProvider';
import {SettingsFrame,ProfileGate,AccountFeedback} from './SettingsFrame';
function Form({profile}:{profile:Profile}){const {update}=useProfile();const [theme,setTheme]=useState(profile.theme),[pending,setPending]=useState(false),[saved,setSaved]=useState(''),[error,setError]=useState<unknown>(null);const busy=useRef(false);
 return <SettingsFrame title="Preferencias" saved={saved}><form onSubmit={async e=>{e.preventDefault();if(busy.current)return;busy.current=true;setPending(true);setSaved('');setError(null);try{update(await account.preferences(theme));setSaved('Preferencias guardadas');}catch(e){setError(e);}finally{busy.current=false;setPending(false);}}}><fieldset disabled={pending}><legend>Tema</legend>{(['light','dark'] as const).map(value=><label className="account-choice" key={value}><input type="radio" name="theme" value={value} checked={theme===value} onChange={()=>setTheme(value)}/>{value==='light'?'Claro':'Oscuro'}</label>)}</fieldset><p>Idioma: Español</p><p>Más idiomas están previstos.</p><AccountFeedback error={error}/><button disabled={pending}>{pending?'Guardando…':'Guardar preferencias'}</button></form></SettingsFrame>;
}
export function Preferences(){const {profile}=useProfile();return <ProfileGate>{profile&&<Form profile={profile}/>}</ProfileGate>;}
