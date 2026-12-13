'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Badge,Button,Card,Field,ListRow, Skeleton} from '../ui';
import {account,AccountError,type Session} from './api';
import {SettingsFrame,AccountFeedback} from './SettingsFrame';
export function Security(){
 const [sessions,setSessions]=useState<Session[]>([]),[loading,setLoading]=useState(true),[listError,setListError]=useState<unknown>(null);
 const [current,setCurrent]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState<unknown>(null),[currentError,setCurrentError]=useState(''),[newError,setNewError]=useState(''),[pending,setPending]=useState(false),[saved,setSaved]=useState(''),[revoking,setRevoking]=useState<string|null>(null);
 const busy=useRef(false),revokeBusy=useRef(false),generation=useRef(0);
 const load=useCallback(async()=>{const id=++generation.current;setLoading(true);setListError(null);try{const list=await account.sessions();if(id===generation.current)setSessions(list);}catch(e){if(id===generation.current)setListError(e);}finally{if(id===generation.current)setLoading(false);}},[]);
 useEffect(()=>{void load();return()=>{generation.current++;};},[load]);
 return <SettingsFrame title="Seguridad y sesiones" saved={saved}><AccountFeedback error={error}/><Card><form className="account-form" onSubmit={async e=>{e.preventDefault();if(busy.current)return;busy.current=true;setPending(true);setError(null);setCurrentError('');setNewError('');setSaved('');try{await account.password(current,password);setCurrent('');setPassword('');setSaved('Contraseña cambiada. Las otras sesiones se han cerrado.');await load();}catch(e){if(e instanceof AccountError&&e.code==='wrong_current_password')setCurrentError('La contraseña actual no coincide.');else if(e instanceof AccountError&&e.status===422)setNewError('La nueva contraseña debe tener al menos 12 caracteres.');else setError(e);}finally{busy.current=false;setPending(false);}}}>
 <h2>Cambiar contraseña</h2>
 <Field label="Contraseña actual" type="password" autoComplete="current-password" value={current} required disabled={pending} onChange={e=>setCurrent(e.target.value)} error={currentError||undefined}/>
 <Field label="Nueva contraseña" type="password" autoComplete="new-password" value={password} required disabled={pending} onChange={e=>setPassword(e.target.value)} error={newError||undefined}/>
 <Button type="submit" variant="primary" disabled={pending}>{pending?'Cambiando…':'Cambiar contraseña'}</Button></form></Card>
 <section className="account-section" aria-labelledby="account-sessions"><h2 id="account-sessions">Sesiones abiertas</h2>{loading&&<Skeleton variant="card" label="Cargando sesiones…"/>}<AccountFeedback error={listError} retryLabel="Volver a cargar sesiones" onRetry={()=>void load()}/>
 {sessions.length>0&&<Card as="ul">{sessions.map(session=><ListRow key={session.id} title={session.device} detail={new Date(session.created_at).toLocaleString('es-ES')} action={session.current?<Badge tone="positive">Esta sesión</Badge>:<Button disabled={revoking!==null||pending} onClick={async()=>{if(revokeBusy.current)return;revokeBusy.current=true;setRevoking(session.id);setListError(null);try{await account.revoke(session.id);setSaved('Sesión cerrada');await load();}catch(e){if(e instanceof AccountError&&e.status===404){setSaved('La sesión ya había terminado.');await load();}else setListError(e);}finally{revokeBusy.current=false;setRevoking(null);}}}>{revoking===session.id?'Cerrando…':'Cerrar sesión'}</Button>}/>)}</Card>}</section></SettingsFrame>;
}
