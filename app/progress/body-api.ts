import type {BodySummary,FieldIssue,GoalSet,Measurement,MeasurementInput} from './body-types';
export class BodyError extends Error{constructor(public code:string,public status=0,public fields:FieldIssue[]=[],public existingId?:string){super(code);}}
const record=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
const num=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value);
const date=(value:unknown):value is string=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value);
const orNull=(value:unknown,test:(v:unknown)=>boolean)=>value===null||test(value);
const measurement=(value:unknown):value is Measurement=>record(value)&&typeof value.id==='string'&&date(value.date)&&num(value.weight_kg)&&orNull(value.waist_cm,num)&&orNull(value.note,v=>typeof v==='string');
const list=(value:unknown):value is {items:Measurement[]}=>record(value)&&Array.isArray(value.items)&&value.items.every(measurement);
const point=(value:unknown)=>record(value)&&date(value.date)&&num(value.weight_kg);
const latest=(value:unknown)=>record(value)&&date(value.date)&&num(value.weight_kg)&&orNull(value.waist_cm,num);
const goal=(value:unknown)=>record(value)&&num(value.weight_kg)&&num(value.start_kg)&&date(value.set_on)&&orNull(value.remaining_kg,num)&&orNull(value.progress,num)&&typeof value.reached==='boolean';
const summary=(value:unknown):value is BodySummary=>record(value)&&date(value.from)&&date(value.to)&&Number.isInteger(value.count)&&orNull(value.latest,latest)&&orNull(value.change_kg,num)&&orNull(value.trend,v=>Array.isArray(v)&&v.every(point))&&(value.trend_window_days===null||value.trend_window_days===7||value.trend_window_days===14)&&typeof value.waist_chart==='boolean'&&orNull(value.delta_14d_kg,num)&&(value.goal===undefined||orNull(value.goal,goal));
const empty=(value:unknown):value is void=>value===undefined;
const goalSet=(value:unknown):value is GoalSet=>record(value)&&num(value.weight_kg)&&num(value.start_kg)&&date(value.set_on);
const CODES=['required','range','decimals','too_long','future_date'];
async function call<T>(path:string,method:string,validate:(value:unknown)=>value is T,data?:unknown):Promise<T>{
 const csrf=typeof document==='undefined'?'':decodeURIComponent(document.cookie.split(';').map(part=>part.trim()).find(part=>part.startsWith('fitos_csrf='))?.slice(11)||'');
 let response:Response;
 try{response=await fetch('/api'+path,{method,credentials:'same-origin',cache:'no-store',...(method==='GET'?{}:{headers:{'Content-Type':'application/json','X-CSRF-Token':csrf}}),...(data===undefined?{}:{body:JSON.stringify(data)})});}catch{throw new BodyError('network_error');}
 if(response.ok&&response.status===204){if(!validate(undefined))throw new BodyError('unexpected_error',204);return undefined as T;}
 let body:unknown;try{body=await response.json();}catch{throw new BodyError('unexpected_error',response.status);}
 if(!response.ok){
  const outer=record(body)?body:{},inner=record(outer.error)?outer.error:outer;
  const code=typeof inner.code==='string'?inner.code:typeof outer.error==='string'?outer.error:'unexpected_error';
  const raw=Array.isArray(inner.fields)?inner.fields:[];
  const fields=raw.filter((item):item is FieldIssue=>record(item)&&typeof item.field==='string'&&typeof item.code==='string'&&CODES.includes(item.code));
  throw new BodyError(code,response.status,fields,typeof inner.id==='string'?inner.id:undefined);
 }
 if(!validate(body))throw new BodyError('unexpected_error',response.status);
 return body;
}
export const bodyApi={
 list:async():Promise<Measurement[]>=>(await call('/measurements','GET',list)).items,
 summary:()=>call('/progress/body','GET',summary),
 create:(data:MeasurementInput)=>call('/measurements','POST',measurement,data),
 update:(id:string,data:MeasurementInput)=>call('/measurements/'+encodeURIComponent(id),'PUT',measurement,data),
 remove:(id:string)=>call('/measurements/'+encodeURIComponent(id),'DELETE',empty),
 /** Sets or changes the weight goal (progress-api «Weight goal»): the start is the latest weight when there was no goal, and kept on a change. */
 setGoal:(weightKg:number)=>call('/body/goal','PUT',goalSet,{weight_kg:weightKg}),
 /** Removes the goal; 204 also when there is none. */
 removeGoal:()=>call('/body/goal','DELETE',empty),
};
export function bodyMessage(error:unknown){
 if(error instanceof BodyError){if(error.status===401)return 'Tu sesión ha caducado';if(error.code==='network_error')return 'Comprueba tu conexión e inténtalo de nuevo.';}
 return 'No se ha podido completar la solicitud. Inténtalo de nuevo.';
}
