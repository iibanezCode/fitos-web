'use client';
import {useProfile} from '../../account/ProfileProvider';
import {AccountFeedback} from '../../account/SettingsFrame';
import {SignOut} from '../../account/SignOut';
import {useCollaborationEnabled} from '../../collaboration/enabled';
import {Card,ListRow, PageHeader, Skeleton} from '../../ui';
export default function Page(){const {profile,status,error,reload}=useProfile();const collaboration=useCollaborationEnabled();const sections=[['perfil','Perfil'],['preferencias','Preferencias'],['seguridad','Seguridad y sesiones'],['datos','Datos y privacidad'],...(collaboration?[['colaboracion','Colaboración profesional']]:[])];return <section className="account-section"><PageHeader title="Ajustes" />{profile&&<p>{profile.display_name}</p>}{status==='loading'&&<Skeleton variant="lines" label="Cargando tu cuenta…"/>}{status==='error'&&<AccountFeedback error={error} retryLabel="Volver a cargar ajustes" onRetry={()=>void reload()}/>}<nav aria-label="Secciones de ajustes"><Card as="ul">{sections.map(([path,label])=><ListRow key={path} title={label} href={'/app/ajustes/'+path}/>)}</Card></nav><SignOut/></section>;}
