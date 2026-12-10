'use client';
import Link from 'next/link';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {formatWeight} from '../account/units';
import {formatDay} from './body-format';
import {progress,ProgressError,progressMessage} from './api';
import {formatSet,weeksLabel,useRemote} from './training-format';
import './training.css';

export function Records(){
 const profile=useProfile(),unit=useUnits()||'kg',ready=profile.status==='ready'||profile.status==='error';
 const {data,error,loading,retry}=useRemote(()=>progress.records(),ready,'records');
 const unauthorized=error instanceof ProgressError&&error.status===401;
 return <section className="training-card" aria-labelledby="training-records-title"><h3 id="training-records-title">Récords</h3>
  {loading?<p role="status">Cargando récords…</p>:error||!data?<div role="alert"><p>{progressMessage(error)}</p>{unauthorized?<Link href="/login">Iniciar sesión</Link>:<button onClick={retry}>Reintentar</button>}</div>:<>
   {data.exercises.length===0&&!data.best_session?<p>Aún no hay récords. Aparecerán cuando completes series con carga.</p>:<>
    {data.exercises.length>0&&<ul className="training-records">{data.exercises.map(item=><li key={item.exercise_id}><strong>{item.name}</strong><span>{formatSet(item.weight_kg,item.reps,unit)}</span><span className="body-muted">{formatDay(item.date)}</span></li>)}</ul>}
    <dl className="training-facts">
     {data.best_session&&<div><dt>Mejor sesión</dt><dd>{formatWeight(data.best_session.volume_kg,unit)}<span className="body-muted"> · {data.best_session.routine_name||'Sesión de fuerza'} · {formatDay(data.best_session.date)}</span></dd></div>}
     <div><dt>Racha más larga</dt><dd>{weeksLabel(data.longest_streak_weeks)}</dd></div>
    </dl>
   </>}
  </>}
 </section>;
}
