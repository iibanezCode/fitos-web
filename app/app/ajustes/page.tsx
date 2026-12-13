'use client';
import Link from 'next/link';
import {useProfile} from '../../account/ProfileProvider';
import {AccountFeedback} from '../../account/SettingsFrame';
import {SignOut} from '../../account/SignOut';
import {Button} from '../../ui';
export default function Page(){const {profile,status,error,reload}=useProfile();return <section><h1>Ajustes</h1>{profile&&<p>{profile.display_name}</p>}{status==='loading'&&<p role="status">Cargando tu cuenta…</p>}{status==='error'&&<><AccountFeedback error={error}/><Button onClick={()=>void reload()}>Volver a cargar ajustes</Button></>}<nav aria-label="Secciones de ajustes"><ul className="account-menu">{[['perfil','Perfil'],['preferencias','Preferencias'],['seguridad','Seguridad y sesiones'],['datos','Datos y privacidad']].map(([path,label])=><li key={path}><Link href={'/app/ajustes/'+path}>{label}<span aria-hidden="true">→</span></Link></li>)}</ul></nav><SignOut/></section>;}
