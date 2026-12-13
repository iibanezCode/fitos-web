'use client';
import {useProfile} from '../../account/ProfileProvider';
import {AccountFeedback} from '../../account/SettingsFrame';
import {SignOut} from '../../account/SignOut';
import {Card,ListRow} from '../../ui';
export default function Page(){const {profile,status,error,reload}=useProfile();return <section className="account-section"><h1>Ajustes</h1>{profile&&<p>{profile.display_name}</p>}{status==='loading'&&<p role="status">Cargando tu cuenta…</p>}{status==='error'&&<AccountFeedback error={error} retryLabel="Volver a cargar ajustes" onRetry={()=>void reload()}/>}<nav aria-label="Secciones de ajustes"><Card as="ul">{[['perfil','Perfil'],['preferencias','Preferencias'],['seguridad','Seguridad y sesiones'],['datos','Datos y privacidad']].map(([path,label])=><ListRow key={path} title={label} href={'/app/ajustes/'+path}/>)}</Card></nav><SignOut/></section>;}
