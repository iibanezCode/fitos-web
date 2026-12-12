import {decimalPlaces,parseDecimal} from '../shared/decimal';
import type {RoutineInput,RoutineItem,RoutineKind} from './types';
export type EditorItem=RoutineItem&{duration_text?:string;distance_text?:string;duration_dirty?:boolean;distance_dirty?:boolean};
export type EditorState=Omit<RoutineInput,'exercises'|'kind'> & {kind:RoutineKind;exercises:EditorItem[];step:number};
export const initialState:EditorState={name:'',notes:'',kind:'strength',exercises:[],step:1};
export type Action={type:'load';value:RoutineInput}|{type:'name'|'notes';value:string}|{type:'kind';value:RoutineKind}|{type:'step';value:number}|{type:'add';item:EditorItem}|{type:'remove';index:number}|{type:'move';index:number;direction:-1|1}|{type:'item';index:number;patch:Partial<EditorItem>};
export const minutesText=(seconds:number)=>String(+(seconds/60).toFixed(4)).replace('.',',');
export const kmText=(km:number)=>km.toFixed(2).replace('.',',');
function withText(item:RoutineItem):EditorItem{
 return {...item,duration_text:typeof item.target_duration_s==='number'?minutesText(item.target_duration_s):'',distance_text:typeof item.target_distance_km==='number'?kmText(item.target_distance_km):''};
}
export function editorReducer(state:EditorState,action:Action):EditorState {
 switch(action.type){
 case 'load':{const kind=action.value.kind==='cardio'?'cardio':'strength';return {...action.value,kind,notes:action.value.notes||'',exercises:kind==='cardio'?action.value.exercises.map(withText):action.value.exercises,step:1};}
 case 'name':case 'notes':return {...state,[action.type]:action.value};
 case 'kind':return state.exercises.length?state:{...state,kind:action.value};
 case 'step':return {...state,step:action.value};
 case 'add':return {...state,exercises:[...state.exercises,action.item]};
 case 'remove':return {...state,exercises:state.exercises.filter((_,i)=>i!==action.index)};
 case 'item':return {...state,exercises:state.exercises.map((item,i)=>i===action.index?{...item,...action.patch}:item)};
 case 'move':{const items=[...state.exercises],to=action.index+action.direction;if(to<0||to>=items.length)return state;[items[action.index],items[to]]=[items[to],items[action.index]];return {...state,exercises:items};}
 }
}
export const DURATION_MESSAGE='La duración debe ser de entre 1 minuto y 24 horas.';
export const DISTANCE_MESSAGE='La distancia debe estar entre 0,01 y 1000 km, con dos decimales como máximo.';
export const TARGET_MESSAGE='Indica una duración o una distancia objetivo.';
const parse=(text:string|undefined,decimals:number):number|null=>{
 const value=(text||'').trim();
 if(!value)return null;
 const parsed=parseDecimal(value);
 return parsed!==null&&decimalPlaces(value)<=decimals?parsed:NaN;
};
/** Seconds of a cardio item: the loaded value until the member edits the field. null = none, NaN = invalid. */
export function itemSeconds(item:EditorItem):number|null{
 if(!item.duration_dirty)return typeof item.target_duration_s==='number'?item.target_duration_s:null;
 const minutes=parse(item.duration_text,4);return minutes===null?null:Math.round(minutes*60);
}
export function itemKm(item:EditorItem):number|null{
 if(!item.distance_dirty)return typeof item.target_distance_km==='number'?item.target_distance_km:null;
 return parse(item.distance_text,2);
}
export type CardioProblem={target?:string;duration?:string;distance?:string};
export function cardioProblem(item:EditorItem):CardioProblem{
 const s=itemSeconds(item),km=itemKm(item),problem:CardioProblem={};
 if(s===null&&km===null)problem.target=TARGET_MESSAGE;
 if(s!==null&&(Number.isNaN(s)||s<60||s>86400))problem.duration=DURATION_MESSAGE;
 if(km!==null&&(Number.isNaN(km)||km<0.01||km>1000))problem.distance=DISTANCE_MESSAGE;
 return problem;
}
/** Messages for an `invalid_target {item_index, fields}` answer of the server on item `index`. */
export function serverProblem(error:unknown,index:number):CardioProblem{
 const details=(error as {code?:string;details?:Record<string,unknown>}|null)?.details;
 if(!error||(error as {code?:string}).code!=='invalid_target'||!details||details.item_index!==index)return {};
 const fields=Array.isArray(details.fields)?details.fields as {field?:string;code?:string}[]:[];
 const problem:CardioProblem={};
 for(const {field,code} of fields){
  if(code==='required')problem.target=TARGET_MESSAGE;
  else if(field==='target_duration_s')problem.duration=DURATION_MESSAGE;
  else if(field==='target_distance_km')problem.distance=DISTANCE_MESSAGE;
 }
 return problem;
}
export const hasProblem=(p:CardioProblem)=>!!(p.target||p.duration||p.distance);
export function payload(state:EditorState):RoutineInput {
 if(state.kind==='cardio')return {name:state.name.trim(),kind:'cardio',notes:state.notes||'',exercises:state.exercises.map(item=>{
  const s=itemSeconds(item),km=itemKm(item);
  return {exercise_id:item.exercise_id,...(s!==null?{target_duration_s:s}:{}),...(km!==null?{target_distance_km:km}:{}),notes:item.notes||''};
 })};
 return {name:state.name.trim(),notes:state.notes||'',exercises:state.exercises.map(({exercise_id,target_sets,target_reps,notes})=>({exercise_id,target_sets,target_reps,notes:notes||''}))};
}
export function signature(state:Omit<EditorState,'step'|'kind'|'exercises'>&{kind?:RoutineKind;exercises:EditorItem[];step?:number}){return JSON.stringify({...state,name:state.name,notes:state.notes||'',kind:state.kind||'strength',exercises:state.exercises.map(item=>({...item,notes:item.notes||''})),step:undefined});}
export function validTargets(state:EditorState){
 if(state.kind==='cardio')return state.exercises.length>0&&state.exercises.every(item=>!hasProblem(cardioProblem(item)));
 return state.exercises.every(item=>[item.target_sets,item.target_reps].every(n=>Number.isInteger(n)&&(n as number)>=1));
}
