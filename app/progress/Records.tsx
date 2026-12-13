'use client';
import { ChartNoAxesColumn } from 'lucide-react';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {formatWeight} from '../account/units';
import {Card,ListRow, Skeleton, EmptyState} from '../ui';
import {formatDay} from './body-format';
import {progress,ProgressError,progressMessage} from './api';
import {LoadError} from './LoadError';
import {formatSet,weeksLabel,useRemote} from './training-format';
import './training.css';

/** Récords as a carved list: each exercise's heaviest set, the best session and the longest streak. */
export function Records(){
 const profile=useProfile(),unit=useUnits()||'kg',ready=profile.status==='ready'||profile.status==='error';
 const {data,error,loading,retry}=useRemote(()=>progress.records(),ready,'records');
 const unauthorized=error instanceof ProgressError&&error.status===401;
 return <Card as="section" aria-labelledby="training-records-title"><h3 id="training-records-title" className="training-eyebrow">Récords</h3>
  {loading?<Skeleton variant="lines" label="Cargando récords…"/>:error||!data?<LoadError title={progressMessage(error)} expired={unauthorized} retryLabel="Reintentar" onRetry={retry}/>:
   data.exercises.length===0&&!data.best_session?<EmptyState icon={ChartNoAxesColumn} title="Aún no hay récords. Aparecerán cuando completes series con carga." />:
   <ul className="training-records">
    {data.exercises.map(item=><ListRow key={item.exercise_id} title={item.name} detail={`${formatSet(item.weight_kg,item.reps,unit)} · ${formatDay(item.date)}`}/>)}
    {data.best_session&&<ListRow title="Mejor sesión" detail={`${data.best_session.routine_name||'Sesión de fuerza'} · ${formatDay(data.best_session.date)}`} value={formatWeight(data.best_session.volume_kg,unit)}/>}
    <ListRow title="Racha más larga" value={weeksLabel(data.longest_streak_weeks)}/>
   </ul>}
 </Card>;
}
