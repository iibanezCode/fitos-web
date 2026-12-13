'use client';
import { ChartNoAxesColumn } from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {HistoryError} from '../history/api';
import {formatVolume} from '../history/format';
import {ButtonLink,Card,Ring, Skeleton, EmptyState} from '../ui';
import {progress,ProgressError,progressMessage} from './api';
import {formatRange,sessionsLabel} from './format';
import {hasHistory} from './history';
import {LoadError} from './LoadError';
import {TargetReadout} from './TargetReadout';
import type {Target,WeekProgress as WeekData} from './types';
import './progress.css';

type State={week:WeekData|null;target:Target|null;history:boolean|null;error:unknown;loading:boolean};
/** The week in Progreso › Entreno (08ab): sessions against the target as a ring, sessions and volume, the target; no actions here. */
export function WeekProgress(){
 const profile=useProfile(),units=useUnits()||'kg',timeZone=profile.profile?.timezone||'Europe/Madrid';
 const [state,setState]=useState<State>({week:null,target:null,history:null,error:null,loading:true}),[attempt,setAttempt]=useState(0);
 const generation=useRef(0);
 useEffect(()=>{
  if(profile.status!=='ready'&&profile.status!=='error')return;
  const id=++generation.current;setState({week:null,target:null,history:null,error:null,loading:true});
  (async()=>{
   try{const [w,t]=await Promise.allSettled([progress.week(),progress.target()]);if(w.status==='rejected')throw w.reason;const week=w.value,target=t.status==='fulfilled'?t.value:null;const history=week.sessions>0?true:await hasHistory();if(id===generation.current)setState({week,target,history,error:null,loading:false});}
   catch(error){if(id===generation.current)setState({week:null,target:null,history:null,error,loading:false});}
  })();
  return()=>{generation.current++;};
 },[profile.status,timeZone,attempt]);
 const unauthorized=(state.error instanceof ProgressError||state.error instanceof HistoryError)&&state.error.status===401;
 const {week,target}=state;
 return <Card as="section" aria-labelledby="week-progress-title"><h2 id="week-progress-title" className="progress-eyebrow">Entreno</h2>
 {profile.status!=='ready'&&profile.status!=='error'||state.loading?<Skeleton variant="lines" label="Cargando progreso…"/>:state.error?<LoadError title={progressMessage(state.error)} expired={unauthorized} retryLabel="Actualizar progreso" onRetry={()=>setAttempt(n=>n+1)}/>:week&&<>
  <p className="progress-muted">Semana del {formatRange(week.week_start,week.week_end)}</p>
  <div className="progress-week">
   {target&&<Ring goal label="Sesiones esta semana" value={week.sessions} max={target.sessions_per_week} valueText={`${week.sessions} de ${sessionsLabel(target.sessions_per_week)}`} figure={`${week.sessions}/${target.sessions_per_week}`}/>}
   <dl className="progress-facts"><div><dt>Sesiones</dt><dd>{week.sessions}</dd></div><div><dt>Volumen</dt><dd>{formatVolume(week.volume_kg,units)}</dd></div></dl>
  </div>
  {target&&<TargetReadout target={target}/>}
  {week.sessions===0&&<EmptyState icon={ChartNoAxesColumn} title={state.history?'Sin sesiones esta semana':'Aún no hay progreso'} action={<ButtonLink variant="primary" href="/app/entreno?segmento=sesiones">Ver entrenos</ButtonLink>} />}
 </>}
 </Card>;
}
