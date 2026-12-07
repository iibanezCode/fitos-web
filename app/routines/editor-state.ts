import type {RoutineInput,RoutineItem} from './types';
export type EditorState=RoutineInput & {step:number};
export const initialState:EditorState={name:'',notes:'',exercises:[],step:1};
export type Action={type:'load';value:RoutineInput}|{type:'name'|'notes';value:string}|{type:'step';value:number}|{type:'add';item:RoutineItem}|{type:'remove';index:number}|{type:'move';index:number;direction:-1|1}|{type:'item';index:number;patch:Partial<RoutineItem>};
export function editorReducer(state:EditorState,action:Action):EditorState {
 switch(action.type){
 case 'load':return {...action.value,notes:action.value.notes||'',step:1};
 case 'name':case 'notes':return {...state,[action.type]:action.value};
 case 'step':return {...state,step:action.value};
 case 'add':return {...state,exercises:[...state.exercises,action.item]};
 case 'remove':return {...state,exercises:state.exercises.filter((_,i)=>i!==action.index)};
 case 'item':return {...state,exercises:state.exercises.map((item,i)=>i===action.index?{...item,...action.patch}:item)};
 case 'move':{const items=[...state.exercises],to=action.index+action.direction;if(to<0||to>=items.length)return state;[items[action.index],items[to]]=[items[to],items[action.index]];return {...state,exercises:items};}
 }
}
export function payload(state:RoutineInput):RoutineInput {return {name:state.name.trim(),notes:state.notes||'',exercises:state.exercises.map(({exercise_id,target_sets,target_reps,notes})=>({exercise_id,target_sets,target_reps,notes:notes||''}))};}
export function signature(state:RoutineInput){return JSON.stringify({...state,name:state.name,notes:state.notes||'',exercises:state.exercises.map(item=>({...item,notes:item.notes||''})),step:undefined});}
export function validTargets(state:RoutineInput){return state.exercises.every(item=>[item.target_sets,item.target_reps].every(n=>Number.isInteger(n)&&n>=1));}
