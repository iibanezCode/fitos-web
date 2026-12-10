'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {formatVolume} from '../history/format';
import {progress,ProgressError,progressMessage} from './api';
import {formatRange} from './format';
import {hasHistory} from './history';
import {TargetReadout} from './TargetReadout';
import {TargetSheet} from './TargetSheet';
import type {Target,TrainingProgress} from './types';
import './progress.css';

type State={data:TrainingProgress|null;history:boolean;error:unknown;loading:boolean};
export function WeekSummary(){
 const profile=useProfile(),units=useUnits()||'kg',timeZone=profile.profile?.timezone||'Europe/Madrid';
 const [state,setState]=useState<State>({data:null,history:false,error:null,loading:true}),[attempt,setAttempt]=useState(0),[open,setOpen]=useState(false);
 const generation=useRef(0),trigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  if(profile.status!=='ready'&&profile.status!=='error')return;
  const id=++generation.current;setState({data:null,history:false,error:null,loading:true});
  (async()=>{
   try{const data=await progress.training();const history=data.sessions>0?true:await hasHistory();if(id===generation.current)setState({data,history,error:null,loading:false});}
   catch(error){if(id===generation.current)setState({data:null,history:false,error,loading:false});}
  })();
  return()=>{generation.current++;};
 },[profile.status,timeZone,attempt]);
 async function save(value:number){
  const target:Target=await progress.setTarget(value);
  setState(current=>current.data?{...current,data:{...current.data,target}}:current);
  setOpen(false);
 }
 const {data}=state,unauthorized=state.error instanceof ProgressError&&state.error.status===401;
 return <section className="week-summary" aria-labelledby="week-summary-title"><h2 id="week-summary-title">Resumen semanal</h2>
 {profile.status!=='ready'&&profile.status!=='error'||state.loading?<p role="status">Cargando resumen…</p>:state.error?<div role="alert"><p>{progressMessage(state.error)}</p>{unauthorized?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>setAttempt(n=>n+1)}>Actualizar resumen</button>}</div>:data&&(!state.history?<p>Aún no hay sesiones esta semana</p>:<>
  <p>Semana del {formatRange(data.week_start,data.week_end)}</p>
  <dl><div><dt>Sesiones</dt><dd>{data.sessions}</dd></div><div><dt>Volumen</dt><dd>{formatVolume(data.volume_kg,units)}</dd></div><div><dt>Días activos</dt><dd>{data.active_days}</dd></div></dl>
  <TargetReadout target={data.target}/>
  <button ref={trigger} type="button" onClick={()=>setOpen(true)}>Editar objetivo</button>
  {open&&<TargetSheet current={data.target.sessions_per_week} restoreFocusTo={trigger.current} onSave={save} onClose={()=>setOpen(false)}/>}
 </>)}
 </section>;
}
