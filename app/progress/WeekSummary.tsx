'use client';
import { ChartNoAxesColumn } from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {formatVolume} from '../history/format';
import {Button,Card, Skeleton, EmptyState} from '../ui';
import {progress,ProgressError,progressMessage} from './api';
import {formatRange} from './format';
import {hasHistory} from './history';
import {LoadError} from './LoadError';
import {TargetReadout} from './TargetReadout';
import {TargetSheet} from './TargetSheet';
import type {Target,TrainingProgress} from './types';
import './progress.css';

type State={data:TrainingProgress|null;history:boolean;error:unknown;loading:boolean};
/** The week summary of Entreno with the weekly target and its sheet (08b). Its place on Entreno is T10's. */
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
 return <div className="week-summary"><Card as="section" aria-labelledby="week-summary-title"><h2 id="week-summary-title" className="progress-eyebrow">Resumen semanal</h2>
 {profile.status!=='ready'&&profile.status!=='error'||state.loading?<Skeleton variant="lines" label="Cargando resumen…"/>:state.error?<LoadError title={progressMessage(state.error)} expired={unauthorized} retryLabel="Actualizar resumen" onRetry={()=>setAttempt(n=>n+1)}/>:data&&(!state.history?<EmptyState icon={ChartNoAxesColumn} title="Aún no hay sesiones esta semana" />:<>
  <p className="progress-muted">Semana del {formatRange(data.week_start,data.week_end)}</p>
  <dl className="progress-facts"><div><dt>Sesiones</dt><dd>{data.sessions}</dd></div><div><dt>Volumen</dt><dd>{formatVolume(data.volume_kg,units)}</dd></div><div><dt>Días activos</dt><dd>{data.active_days}</dd></div></dl>
  <div className="progress-target"><TargetReadout target={data.target}/><Button variant="tertiary" ref={trigger} onClick={()=>setOpen(true)}>Editar objetivo</Button></div>
  {open&&<TargetSheet current={data.target.sessions_per_week} restoreFocusTo={trigger.current} onSave={save} onClose={()=>setOpen(false)}/>}
 </>)}
 </Card></div>;
}
