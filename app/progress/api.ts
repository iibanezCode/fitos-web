import type {CardioProgress,ExerciseProgress,ExerciseRef,Records,Target,TodaySession,TrainingProgress,VolumeWeek,WeekProgress} from './types';

export class ProgressError extends Error {constructor(public code:string,public status=0){super(code);}}

function csrfHeaders():Record<string,string>{
 const cookie=document.cookie.split(';').map(s=>s.trim()).find(s=>s.startsWith('fitos_csrf='));
 if(cookie)try{return {'X-CSRF-Token':decodeURIComponent(cookie.slice(11))};}catch{/* malformed cookie */}
 return {};
}
async function get(path:string,method='GET',data?:unknown):Promise<unknown>{
 let response:Response;
 const init:RequestInit=method==='GET'?{credentials:'same-origin',cache:'no-store'}:{method,headers:{'Content-Type':'application/json',...csrfHeaders()},body:JSON.stringify(data),credentials:'same-origin',cache:'no-store'};
 try{response=await fetch('/api'+path,init);}catch{throw new ProgressError('network_error');}
 let body:unknown;
 try{body=await response.json();}catch{throw new ProgressError('unexpected_error',response.status);}
 if(!response.ok){
  const value=body as {error?:{code?:string}|string;code?:string}|null;
  throw new ProgressError(typeof value?.error==='object'?value.error?.code||'unexpected_error':value?.code||value?.error||'unexpected_error',response.status);
 }
 return body;
}
const record=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const isDate=(value:unknown)=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value);
const isCount=(value:unknown)=>typeof value==='number'&&Number.isInteger(value)&&value>=0;
const isTarget=(value:unknown):value is Target=>record(value)&&typeof value.sessions_per_week==='number'&&Number.isInteger(value.sessions_per_week)&&value.sessions_per_week>=1&&value.sessions_per_week<=14&&(value.next===null||(record(value.next)&&typeof value.next.sessions_per_week==='number'&&Number.isInteger(value.next.sessions_per_week)&&value.next.sessions_per_week>=1&&value.next.sessions_per_week<=14&&isDate(value.next.effective_from)));
const isNumber=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=0;
const isText=(value:unknown):value is string=>typeof value==='string'&&value.length>0;
const isRecord=(item:unknown)=>record(item)&&isText(item.exercise_id)&&isText(item.name)&&isNumber(item.weight_kg)&&isCount(item.reps)&&isDate(item.date);
const isBest=(item:unknown)=>record(item)&&isText(item.session_id)&&(item.routine_name===null||typeof item.routine_name==='string')&&isNumber(item.volume_kg)&&isDate(item.date);
const isPoint=(item:unknown)=>record(item)&&isText(item.session_id)&&isDate(item.date)&&isNumber(item.top_weight_kg)&&isCount(item.top_reps)&&isNumber(item.volume_kg);
const isNullableNumber=(value:unknown)=>value===null||isNumber(value);
const isCardioWeek=(item:unknown)=>record(item)&&isDate(item.week_start)&&isCount(item.sessions)&&isNullableNumber(item.duration_s)&&isNullableNumber(item.distance_km);
const isWeek=(item:unknown)=>record(item)&&isDate(item.week_start)&&isCount(item.sessions)&&isNumber(item.volume_kg);
function target(body:unknown):Target{if(!isTarget(body))throw new ProgressError('unexpected_error');return body;}
export const progress={
 training:async():Promise<TrainingProgress>=>{
  const body=await get('/progress/training');
  if(!record(body)||!isDate(body.week_start)||!isDate(body.week_end)||typeof body.sessions!=='number'||!Number.isFinite(body.sessions)||typeof body.volume_kg!=='number'||!Number.isFinite(body.volume_kg)||!isCount(body.active_days)||!isTarget(body.target)||!record(body.streak)||!isCount(body.streak.current_weeks)||!isCount(body.streak.best_weeks))throw new ProgressError('unexpected_error');
  return body as TrainingProgress;
 },
 target:async():Promise<Target>=>target(await get('/training/target')),
 setTarget:async(sessionsPerWeek:number):Promise<Target>=>target(await get('/training/target','PUT',{sessions_per_week:sessionsPerWeek})),
 records:async():Promise<Records>=>{
  const body=await get('/progress/records');
  if(!record(body)||!Array.isArray(body.exercises)||!body.exercises.every(isRecord)||!(body.best_session===null||isBest(body.best_session))||!isCount(body.longest_streak_weeks))throw new ProgressError('unexpected_error');
  return body as Records;
 },
 exercises:async():Promise<ExerciseRef[]>=>{
  const body=await get('/progress/exercises');
  if(!Array.isArray(body)||!body.every(item=>record(item)&&isText(item.exercise_id)&&isText(item.name)))throw new ProgressError('unexpected_error');
  return body as ExerciseRef[];
 },
 exercise:async(id:string):Promise<ExerciseProgress>=>{
  const body=await get('/progress/exercises/'+encodeURIComponent(id));
  if(!record(body)||!isText(body.exercise_id)||!isText(body.name)||!Array.isArray(body.points)||!body.points.every(isPoint))throw new ProgressError('unexpected_error');
  return body as ExerciseProgress;
 },
 volume:async():Promise<VolumeWeek[]>=>{
  const body=await get('/progress/volume');
  if(!record(body)||!Array.isArray(body.weeks)||!body.weeks.every(isWeek))throw new ProgressError('unexpected_error');
  return body.weeks as VolumeWeek[];
 },
 cardio:async():Promise<CardioProgress>=>{
  const body=await get('/progress/cardio');
  if(!record(body)||!Array.isArray(body.weeks)||!body.weeks.every(isCardioWeek)||!isCount(body.sessions)||!isNullableNumber(body.duration_s)||!isNullableNumber(body.distance_km))throw new ProgressError('unexpected_error');
  return body as CardioProgress;
 },
 week:async():Promise<WeekProgress>=>{
  const body=await get('/progress/week');
  if(!record(body)||typeof body.week_start!=='string'||typeof body.week_end!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(body.week_start)||!/^\d{4}-\d{2}-\d{2}$/.test(body.week_end)||typeof body.sessions!=='number'||!Number.isFinite(body.sessions)||typeof body.volume_kg!=='number'||!Number.isFinite(body.volume_kg))throw new ProgressError('unexpected_error');
  return body as WeekProgress;
 },
 today:async():Promise<TodaySession[]>=>{
  const body=await get('/sessions/today');
  if(!Array.isArray(body)||!body.every(item=>record(item)&&typeof item.id==='string'&&typeof item.started_at==='string'&&(typeof item.routine_name==='string'||item.routine_name===null)&&(item.kind==='strength'||item.kind==='cardio')&&typeof item.duration_s==='number'&&Number.isFinite(item.duration_s)&&isNullableNumber(item.distance_km)))throw new ProgressError('unexpected_error');
  return body as TodaySession[];
 }
};
export function progressMessage(error:unknown):string{
 if(error instanceof ProgressError){if(error.status===401)return 'Tu sesión ha caducado';if(error.code==='network_error')return 'Comprueba tu conexión e inténtalo de nuevo.';if(error.code==='invalid_target')return 'El objetivo debe ser un número entero de 1 a 14.';if(error.code==='csrf_failed')return 'No se ha podido validar la solicitud. Recarga la página e inténtalo de nuevo.';}
 return 'No se ha podido completar la solicitud. Inténtalo de nuevo.';
}
