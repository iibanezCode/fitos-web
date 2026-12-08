import type {TodaySession,WeekProgress} from './types';

export class ProgressError extends Error {constructor(public code:string,public status=0){super(code);}}

async function get(path:string):Promise<unknown>{
 let response:Response;
 try{response=await fetch('/api'+path,{credentials:'same-origin',cache:'no-store'});}catch{throw new ProgressError('network_error');}
 let body:unknown;
 try{body=await response.json();}catch{throw new ProgressError('unexpected_error',response.status);}
 if(!response.ok){
  const value=body as {error?:{code?:string}|string;code?:string}|null;
  throw new ProgressError(typeof value?.error==='object'?value.error?.code||'unexpected_error':value?.code||value?.error||'unexpected_error',response.status);
 }
 return body;
}
const record=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
export const progress={
 week:async():Promise<WeekProgress>=>{
  const body=await get('/progress/week');
  if(!record(body)||typeof body.week_start!=='string'||typeof body.week_end!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(body.week_start)||!/^\d{4}-\d{2}-\d{2}$/.test(body.week_end)||typeof body.sessions!=='number'||!Number.isFinite(body.sessions)||typeof body.volume_kg!=='number'||!Number.isFinite(body.volume_kg))throw new ProgressError('unexpected_error');
  return body as WeekProgress;
 },
 today:async():Promise<TodaySession[]>=>{
  const body=await get('/sessions/today');
  if(!Array.isArray(body)||!body.every(item=>record(item)&&typeof item.id==='string'&&typeof item.started_at==='string'&&(typeof item.routine_name==='string'||item.routine_name===null)&&typeof item.duration_s==='number'&&Number.isFinite(item.duration_s)))throw new ProgressError('unexpected_error');
  return body as TodaySession[];
 }
};
export function progressMessage(error:unknown):string{
 if(error instanceof ProgressError){if(error.status===401)return 'Tu sesión ha caducado';if(error.code==='network_error')return 'Comprueba tu conexión e inténtalo de nuevo.';}
 return 'No se ha podido completar la solicitud. Inténtalo de nuevo.';
}
