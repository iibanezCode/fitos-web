'use client';
import {useRef,useState} from 'react';
import {Button,Card,RadioGroup} from '../ui';
import {account,type Profile} from './api';
import {useProfile} from './ProfileProvider';
import {SettingsFrame,ProfileGate,AccountFeedback} from './SettingsFrame';
function Form({profile}:{profile:Profile}){const {update}=useProfile();const [theme,setTheme]=useState(profile.theme),[pending,setPending]=useState(false),[saved,setSaved]=useState(''),[error,setError]=useState<unknown>(null);const busy=useRef(false);
 return <SettingsFrame title="Preferencias" saved={saved}><AccountFeedback error={error}/><Card><form className="account-form" onSubmit={async e=>{e.preventDefault();if(busy.current)return;busy.current=true;setPending(true);setSaved('');setError(null);try{update(await account.preferences(theme));setSaved('Preferencias guardadas');}catch(e){setError(e);}finally{busy.current=false;setPending(false);}}}>
  <RadioGroup label="Tema" name="theme" value={theme} onChange={setTheme} disabled={pending} options={[{value:'light',label:'Claro'},{value:'dark',label:'Oscuro'}]}/>
  <p>Idioma: Español</p><p>Más idiomas están previstos.</p>
  <Button type="submit" variant="primary" disabled={pending}>{pending?'Guardando…':'Guardar preferencias'}</Button></form></Card></SettingsFrame>;
}
export function Preferences(){const {profile}=useProfile();return <ProfileGate>{profile&&<Form profile={profile}/>}</ProfileGate>;}
