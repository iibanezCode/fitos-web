'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {HistoryError,historyMessage} from '../history/api';
import {formatDuration,formatVolume,routineName} from '../history/format';
import {cardioFigures,isCardio,sessionName} from '../history/format';
import {formatChange,formatWaist,formatWeight} from '../progress/body-format';
import {bodyApi} from '../progress/body-api';
import type {BodySummary} from '../progress/body-types';
import {progress,ProgressError,progressMessage} from '../progress/api';
import {formatTime,formatToday,localHour} from '../progress/format';
import {hasHistory} from '../progress/history';
import type {TodaySession,TrainingProgress,WeekProgress} from '../progress/types';
import {TargetReadout} from '../progress/TargetReadout';
import {StreakSheet,weeksLabel} from './StreakSheet';
import './hoy.css';

type Result<T>={value:T|null;error:unknown};
type State={week:Result<WeekProgress>;today:Result<TodaySession[]>;training:TrainingProgress|null;body:BodySummary|null;history:boolean|null;historyError:unknown;loading:boolean};
const empty=<T,>():Result<T>=>({value:null,error:null});
function greeting(now:Date,timeZone:string){const hour=localHour(now,timeZone);return hour<12?'Buenos días':hour<20?'Buenas tardes':'Buenas noches';}
export function Hoy(){
 const profile=useProfile(),units=useUnits()||'kg',timeZone=profile.profile?.timezone||'Europe/Madrid';
 const [state,setState]=useState<State>({week:empty(),today:empty(),training:null,body:null,history:null,historyError:null,loading:true}),[attempt,setAttempt]=useState(0),[streakOpen,setStreakOpen]=useState(false);
 const generation=useRef(0),badge=useRef<HTMLButtonElement>(null),now=new Date();
 useEffect(()=>{
  if(profile.status!=='ready'&&profile.status!=='error')return;
  const id=++generation.current;setState({week:empty(),today:empty(),training:null,body:null,history:null,historyError:null,loading:true});
  (async()=>{
   const [w,t,tr,b]=await Promise.allSettled([progress.week(),progress.today(),progress.training(),bodyApi.summary()]);
   const training=tr.status==='fulfilled'?tr.value:null,body=b.status==='fulfilled'?b.value:null;
   const week:Result<WeekProgress>=w.status==='fulfilled'?{value:w.value,error:null}:{value:null,error:w.reason};
   const today:Result<TodaySession[]>=t.status==='fulfilled'?{value:t.value,error:null}:{value:null,error:t.reason};
   let history:boolean|null=Boolean((week.value?.sessions||0)>0||(today.value?.length||0)>0),historyError:unknown=null;
   if(!history)try{history=await hasHistory();}catch(error){history=null;historyError=error;}
   if(id===generation.current)setState({week,today,training,body,history,historyError,loading:false});
  })();
  return()=>{generation.current++;};
 },[profile.status,timeZone,attempt]);
 const ready=profile.status==='ready'||profile.status==='error',loading=!ready||state.loading;
 const unauthorized=(error:unknown)=>(error instanceof ProgressError||error instanceof HistoryError)&&error.status===401;
 const retry=()=>setAttempt(n=>n+1);
 return <div className="hoy">
  <header className="hoy-header"><p>{formatToday(now,timeZone)}</p><p>{greeting(now,timeZone)}{profile.profile?.display_name?`, ${profile.profile.display_name}`:''}</p>{!loading&&state.today.value&&state.today.value.length>0&&<p>{state.today.value.length} {state.today.value.length===1?'sesión':'sesiones'} hoy</p>}</header>
  <section className="hoy-domains" aria-label="Resumen"><div className="hoy-tile"><Link href="/app/entreno?segmento=sesiones" className="hoy-tile-link"><h2>Entreno</h2>{loading?<p>Cargando…</p>:state.week.error?<p>No disponible</p>:<><strong>{state.week.value?.sessions??0} {state.week.value?.sessions===1?'sesión':'sesiones'} esta semana</strong><p>{formatVolume(state.week.value?.volume_kg??0,units)}</p></>}</Link>{!loading&&state.training&&<><TargetReadout target={state.training.target}/>{state.training.streak.current_weeks>0&&<button ref={badge} type="button" className="hoy-streak-badge" aria-haspopup="dialog" onClick={()=>setStreakOpen(true)}>{weeksLabel(state.training.streak.current_weeks)}</button>}</>}</div><Link href="/app/progreso" className="hoy-tile"><h2>Progreso</h2>{loading?<p>Cargando…</p>:!state.body?<p>No disponible</p>:!state.body.latest?<p>Sin mediciones</p>:<><strong>{formatWeight(state.body.latest.weight_kg,units)}</strong><p>{state.body.delta_14d_kg===null?'Sin tendencia todavía':`Cambio en 14 días: ${formatChange(state.body.delta_14d_kg,units)}`}</p>{state.body.latest.waist_cm!==null&&<p>Cintura {formatWaist(state.body.latest.waist_cm)}</p>}</>}</Link></section>
  {Boolean(state.week.error)&&<div role="alert" className="hoy-week-error"><p>{progressMessage(state.week.error)}</p>{unauthorized(state.week.error)?<Link href="/login">Iniciar sesión</Link>:<button onClick={retry}>Actualizar resumen</button>}</div>}
  {streakOpen&&state.training&&<StreakSheet training={state.training} restoreFocusTo={badge.current} onClose={()=>setStreakOpen(false)}/>}
  <section className="hoy-timeline" aria-label="Sesiones de hoy"><h2>Sesiones de hoy</h2>
   {loading?<p role="status">Cargando resumen…</p>:state.today.error?<div role="alert"><p>{progressMessage(state.today.error)}</p>{unauthorized(state.today.error)?<Link href="/login">Iniciar sesión</Link>:<button onClick={retry}>Actualizar resumen</button>}</div>:state.today.value?.length?<ul>{state.today.value.map(item=><li key={item.id}><time dateTime={item.started_at}>{formatTime(item.started_at,timeZone)}</time>{isCardio(item)?<><strong>{sessionName(item)}</strong><span>Cardio</span>{cardioFigures(item).map(figure=><span key={figure}>{figure}</span>)}</>:<><strong>{routineName(item.routine_name)}</strong><span>{formatDuration(item.duration_s)}</span></>}<Link href={'/app/entreno/sesiones/'+encodeURIComponent(item.id)}>Ver sesión</Link></li>)}</ul>:state.history===true?<p>sin sesiones hoy</p>:null}
  </section>
  {!loading&&Boolean(state.historyError)&&<div role="alert" className="hoy-history-error"><p>{historyMessage(state.historyError)}</p>{unauthorized(state.historyError)?<Link href="/login">Iniciar sesión</Link>:<button onClick={retry}>Actualizar resumen</button>}</div>}
  {!loading&&state.history===false&&<section className="hoy-empty"><h2>Empieza a entrenar</h2><p>Tu resumen aparecerá aquí cuando registres tu primera sesión</p><Link href="/app/entreno?segmento=rutinas">Crear tu primera rutina</Link></section>}
 </div>;
}
