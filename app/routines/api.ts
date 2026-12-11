import type {Exercise, ExerciseDetailData, ExerciseInput, ExerciseKind, LibraryExercise, LibraryKind, LibrarySource, Routine, RoutineInput, RoutineSummary} from './types';
export const ARCHIVED_MESSAGE='Esta rutina está archivada. Restáurala para editarla o empezarla.';
export class RoutineError extends Error {constructor(public code:string, public status=0, public details:Record<string,unknown>={}){super(code);}}
async function call<T>(path:string,method='GET',data?:unknown):Promise<T> {
 const headers:Record<string,string>={};
 if(data) headers['Content-Type']='application/json';
 if(method!=='GET') {
  const cookie=document.cookie.split(';').map(s=>s.trim()).find(s=>s.startsWith('fitos_csrf='));
  if(cookie) try {headers['X-CSRF-Token']=decodeURIComponent(cookie.slice(11));}catch{/* malformed cookie */}
 }
 let response:Response;
 try {response=await fetch('/api/'+path,{method,headers,credentials:'same-origin',cache:'no-store',...(data?{body:JSON.stringify(data)}:{})});}
 catch {throw new RoutineError('network_error');}
 if(!response.ok){let code='unexpected_error',details:Record<string,unknown>={};try{const error=(await response.json()).error;code=error?.code||code;if(error&&typeof error==='object')details=error;}catch{/* non-JSON */}throw new RoutineError(code,response.status,details);}
 if(response.status===204)return undefined as T;
 const text=await response.text();
 if(!text.trim())return undefined as T;
 try{return JSON.parse(text) as T;}catch{throw new RoutineError('unexpected_error',response.status);}
}
function unwrap(body:Routine|{routine:Routine}|undefined):Routine {return body && 'routine' in body?body.routine:body as Routine || {name:'',exercises:[]};}
export const routines={
 exercises:(q='',kind:ExerciseKind='strength')=>call<Exercise[]>('exercises?q='+encodeURIComponent(q)+(kind==='cardio'?'&kind=cardio':'')),
 createExercise:(input:ExerciseInput)=>call<Exercise>('exercises','POST',{kind:'strength',...input}),
 library:async(o:{q?:string;source?:LibrarySource;archived?:boolean;kind?:LibraryKind}={})=>{
  const p=new URLSearchParams();if(o.q)p.set('q',o.q);if(o.source==='mine')p.set('source','mine');if(o.archived)p.set('archived','true');if(o.kind==='strength'||o.kind==='cardio')p.set('kind',o.kind);
  const qs=p.toString();return (await call<{items:LibraryExercise[]}>('exercises/library'+(qs?'?'+qs:''))).items;
 },
 exerciseDetail:(id:string)=>call<ExerciseDetailData>('exercises/'+encodeURIComponent(id)),
 updateExercise:(id:string,input:ExerciseInput)=>call<LibraryExercise>('exercises/'+encodeURIComponent(id),'PUT',{kind:'strength',...input}),
 deleteExercise:(id:string)=>call<{outcome:'deleted'|'archived';exercise:LibraryExercise|null}>('exercises/'+encodeURIComponent(id),'DELETE'),
 restoreExercise:(id:string)=>call<LibraryExercise>('exercises/'+encodeURIComponent(id)+'/restore','POST'),
 list:(archived=false)=>call<RoutineSummary[]>(archived?'routines?archived=true':'routines'),
 get:async(id:string)=>unwrap(await call<Routine|{routine:Routine}>('routines/'+encodeURIComponent(id))),
 create:async(data:RoutineInput)=>unwrap(await call<Routine|{routine:Routine}>('routines','POST',data)),
 update:async(id:string,data:RoutineInput)=>unwrap(await call<Routine|{routine:Routine}>('routines/'+encodeURIComponent(id),'PUT',data)),

 duplicate:async(id:string)=>unwrap(await call<Routine|{routine:Routine}>('routines/'+encodeURIComponent(id)+'/duplicate','POST')),
 archive:async(id:string)=>unwrap(await call<Routine|{routine:Routine}>('routines/'+encodeURIComponent(id)+'/archive','POST')),
 restore:async(id:string)=>unwrap(await call<Routine|{routine:Routine}>('routines/'+encodeURIComponent(id)+'/restore','POST')),
 remove:(id:string)=>call<void>('routines/'+encodeURIComponent(id),'DELETE'),
 fromSession:async(sessionId:string,name?:string)=>unwrap(await call<Routine|{routine:Routine}>('sessions/'+encodeURIComponent(sessionId)+'/routine','POST',name===undefined?undefined:{name})),
};
export async function resolveNames(routine:Routine):Promise<Routine>{
 if(routine.exercises.every(item=>item.name))return routine;
 let catalog:Exercise[]=[];try{catalog=await routines.exercises();}catch{/* editing stays available without catalog */}
 return {...routine,exercises:routine.exercises.map(item=>({...item,name:item.name||catalog.find(e=>e.id===item.exercise_id)?.name||'Ejercicio desconocido'}))};
}
export function routineMessage(error:unknown):string {
 if(error instanceof RoutineError){
  if(error.status===401)return 'Tu sesión ha caducado';
  if(error.code==='invalid_name')return 'El nombre debe tener de 1 a 255 caracteres.';
  if(error.status===404)return 'Rutina no encontrada';
  if(error.code==='routine_archived')return ARCHIVED_MESSAGE;
  if(error.code==='csrf_failed')return 'No se ha podido validar la solicitud. Recarga la página e inténtalo de nuevo.';
  if(error.code==='wrong_kind')return 'Esta rutina solo admite ejercicios de su tipo.';
  if(error.code==='kind_not_editable')return 'El tipo de una rutina no se puede cambiar.';
  if(error.status===422)return 'Revisa el nombre, los ejercicios y sus objetivos.';
  if(error.code==='network_error')return 'Comprueba tu conexión e inténtalo de nuevo.';
 }
 return 'No se ha podido completar la solicitud. Inténtalo de nuevo.';
}
