'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {HistoryError} from '../history/api';
import {formatVolume} from '../history/format';
import {progress,ProgressError,progressMessage} from './api';
import {formatRange} from './format';
import {hasHistory} from './history';
import {TargetReadout} from './TargetReadout';
import type {Target,WeekProgress as WeekData} from './types';
import './progress.css';

type State={week:WeekData|null;target:Target|null;history:boolean|null;error:unknown;loading:boolean};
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
 return <section className="week-progress" aria-labelledby="week-progress-title"><h2 id="week-progress-title">Entreno</h2>
 {profile.status!=='ready'&&profile.status!=='error'||state.loading?<p role="status">Cargando progreso…</p>:state.error?<div role="alert"><p>{progressMessage(state.error)}</p>{unauthorized?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>setAttempt(n=>n+1)}>Actualizar progreso</button>}</div>:state.week&&<>
  <p>Semana del {formatRange(state.week.week_start,state.week.week_end)}</p>
  <dl><div><dt>Sesiones</dt><dd>{state.week.sessions}</dd></div><div><dt>Volumen</dt><dd>{formatVolume(state.week.volume_kg,units)}</dd></div></dl>
  {state.target&&<TargetReadout target={state.target}/>}
  {state.week.sessions===0&&<div className="week-progress-empty"><p>{state.history?'Sin sesiones esta semana':'Aún no hay progreso'}</p><Link href="/app/entreno?segmento=sesiones">Ver entrenos</Link></div>}
 </>}
 </section>;
}
