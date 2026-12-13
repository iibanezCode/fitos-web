'use client';
import {useProfile} from '../account/ProfileProvider';
import {formatDuration} from '../exercises/format';
import {cardioRoute} from '../sessions/cardio-form';
import {BarChart,ButtonLink,Card,DataTable,Stat, Skeleton, EmptyState} from '../ui';
import {formatShort} from './body-format';
import {progress,ProgressError,progressMessage} from './api';
import {cardioDistance,cardioDuration,cardioSummary,cardioWeeksWithSessions,hasCardio} from './cardio-format';
import {LoadError} from './LoadError';
import {useRemote} from './training-format';
import './training.css';

/** Cardio in its own block: the 12-week totals first, then the duration per week, the summary and «Ver datos». */
export function CardioProgress(){
 const profile=useProfile(),ready=profile.status==='ready'||profile.status==='error';
 const {data,error,loading,retry}=useRemote(()=>progress.cardio(),ready,'cardio');
 const unauthorized=error instanceof ProgressError&&error.status===401;
 return <Card as="section" aria-labelledby="training-cardio-title"><h3 id="training-cardio-title" className="training-eyebrow">Cardio</h3>
  {loading?<Skeleton variant="lines" label="Cargando el cardio de las últimas 12 semanas…"/>:error||!data?<LoadError title="No se ha podido cargar el cardio" detail={`${progressMessage(error)} El resto de Progreso sigue disponible.`} expired={unauthorized} retryLabel="Reintentar" onRetry={retry}/>:!hasCardio(data)?<EmptyState title="Aún no has registrado cardio" action={<ButtonLink variant="primary" href={cardioRoute}>Registrar cardio</ButtonLink>}>Cuando registres una sesión, verás aquí las sesiones, la duración y la distancia por semana.</EmptyState>:<>
   <div className="training-figures">
    <Stat label="Sesiones" value={String(data.sessions)}/>
    <Stat label="Duración" value={data.duration_s===null?null:cardioDuration(data.duration_s)}/>
    <Stat label="Distancia" value={data.distance_km===null?null:cardioDistance(data.distance_km)}/>
   </div>
   <p className="training-muted">Duración por semana. El volumen de fuerza no cambia y el cardio no suma récords.</p>
   <BarChart points={data.weeks.map(w=>({date:w.week_start,value:(w.duration_s??0)/60,text:w.duration_s===null?'Sin registro':undefined}))} label="Duración de cardio por semana, últimas 12 semanas" describedBy="training-cardio-summary" format={v=>v===0?'0':formatDuration(Math.round(v)*60)} formatDate={date=>`Semana del ${formatShort(date)}`}/>
   <p id="training-cardio-summary" className="training-muted">{cardioSummary(data)}</p>
   <DataTable caption="Cardio por semana" head={['Semana','Sesiones','Duración','Distancia']} rows={[...cardioWeeksWithSessions(data.weeks)].reverse().map(w=>[`Semana del ${formatShort(w.week_start)}`,String(w.sessions),cardioDuration(w.duration_s),cardioDistance(w.distance_km)])}/>
  </>}
 </Card>;
}
