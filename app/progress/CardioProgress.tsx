'use client';
import Link from 'next/link';
import {useProfile} from '../account/ProfileProvider';
import {formatDuration} from '../exercises/format';
import {cardioRoute} from '../sessions/cardio-form';
import {formatShort} from './body-format';
import {progress,ProgressError,progressMessage} from './api';
import {BarChart} from './BarChart';
import {cardioDistance,cardioDuration,cardioSummary,cardioWeeksWithSessions,hasCardio} from './cardio-format';
import {DataTable} from './DataTable';
import {useRemote} from './training-format';
import './body.css';
import './training.css';

export function CardioProgress(){
 const profile=useProfile(),ready=profile.status==='ready'||profile.status==='error';
 const {data,error,loading,retry}=useRemote(()=>progress.cardio(),ready,'cardio');
 const unauthorized=error instanceof ProgressError&&error.status===401;
 return <section className="training-card" aria-labelledby="training-cardio-title"><h3 id="training-cardio-title">Cardio</h3>
  {loading?<p role="status">Cargando el cardio de las últimas 12 semanas…</p>:error||!data?<div role="alert"><p>No se ha podido cargar el cardio</p><p>{progressMessage(error)} El resto de Progreso sigue disponible.</p>{unauthorized?<Link href="/login">Iniciar sesión</Link>:<button onClick={retry}>Reintentar</button>}</div>:!hasCardio(data)?<div className="training-explain"><p>Aún no has registrado cardio</p><p>Cuando registres una sesión, verás aquí las sesiones, la duración y la distancia por semana.</p><Link href={cardioRoute}>Registrar cardio</Link></div>:<>
   <p id="training-cardio-summary">{cardioSummary(data)}</p>
   <BarChart points={data.weeks.map(w=>({date:w.week_start,value:(w.duration_s??0)/60}))} label="Duración de cardio por semana, últimas 12 semanas" describedBy="training-cardio-summary" format={v=>v===0?'0':formatDuration(Math.round(v*60))}/>
   <p className="training-explain">Duración por semana. El volumen de fuerza no cambia y el cardio no suma récords.</p>
   <DataTable caption="Cardio por semana" head={['Semana','Sesiones','Duración','Distancia']} rows={[...cardioWeeksWithSessions(data.weeks)].reverse().map(w=>[`Semana del ${formatShort(w.week_start)}`,String(w.sessions),cardioDuration(w.duration_s),cardioDistance(w.distance_km)])}/>
  </>}
 </section>;
}
