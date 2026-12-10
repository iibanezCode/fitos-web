"use client";
import Link from 'next/link';
import {useEffect,useReducer,useRef,useState} from 'react';
import {routines,resolveNames,routineMessage,RoutineError,ARCHIVED_MESSAGE} from './api';
import {assistant,actionMessage} from '../assistant/api';
import type {RoutineAction} from '../assistant/types';
import {editorReducer,initialState,payload,signature,validTargets} from './editor-state';
import {ExercisePicker} from './ExercisePicker';
import './routines.css';
export function RoutineEditor({id,actionId}:{id?:string;actionId?:string}){
 const [state,dispatch]=useReducer(editorReducer,initialState),[baseline,setBaseline]=useState(signature(initialState));
 const [loaded,setLoaded]=useState(!id&&!actionId),[loadError,setLoadError]=useState<unknown>(null),[attempt,setAttempt]=useState(0);
 const [action,setAction]=useState<RoutineAction|null>(null),[notificationError,setNotificationError]=useState(''),[notifying,setNotifying]=useState(false);
 const [archivedRoutine,setArchivedRoutine]=useState(false),[savedId,setSavedId]=useState(id),[saved,setSaved]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState<unknown>(null),[picker,setPicker]=useState(false),[pending,setPending]=useState<HTMLElement|null>(null);
 const savingRef=useRef(false),bypass=useRef(false),addButton=useRef<HTMLButtonElement>(null),discard=useRef<HTMLDialogElement>(null),stay=useRef<HTMLButtonElement>(null),pendingRef=useRef<HTMLElement|null>(null);
 const dirty=signature(state)!==baseline;
 useEffect(()=>{if(!id)return;let active=true;setLoaded(false);setLoadError(null);setArchivedRoutine(false);routines.get(id).then(resolveNames).then(r=>{if(active){setArchivedRoutine(!!r.archived);dispatch({type:'load',value:r});setBaseline(signature(r));setSavedId(id);setLoaded(true);}},e=>{if(active)setLoadError(e);});return()=>{active=false;};},[id,attempt]);
 useEffect(()=>{if(!actionId||id)return;let active=true;setLoaded(false);setLoadError(null);assistant.getAction(actionId).then(value=>{if(!active)return;if(value.type!=='create_routine'){setLoadError(new Error('Esta acción no es una propuesta de rutina válida.'));return;}setAction(value);if(value.status==='pending'){const prefill={name:value.payload.name,notes:'',exercises:value.payload.exercises.map(item=>({exercise_id:item.exercise_id,name:item.name,target_sets:item.sets,target_reps:item.reps,notes:''}))};dispatch({type:'load',value:prefill});setBaseline(signature(prefill));}setLoaded(true);},e=>{if(active)setLoadError(e);});return()=>{active=false;};},[actionId,id,attempt]);
 async function notifyAccepted(resourceId:string){if(!action)return;setNotifying(true);setNotificationError('');try{await assistant.acceptAction(action.id,resourceId);setAction({...action,status:'accepted'});}catch{try{const current=await assistant.getAction(action.id);if(current.type==='create_routine')setAction(current);if(current.status==='pending')setNotificationError('La rutina está guardada. Reintenta solo la notificación.');}catch{setNotificationError('La rutina está guardada. No se pudo comprobar la acción.');}}finally{setNotifying(false);}}
 useEffect(()=>{if(!dirty)return;
  const unload=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};
  const click=(e:MouseEvent)=>{if(bypass.current||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!(e.target instanceof Element))return;
   const element=e.target.closest<HTMLElement>('a,button');if(!element)return;
   let shouldGuard=false;
   if(element instanceof HTMLAnchorElement){const url=new URL(element.href,location.href);shouldGuard=url.origin===location.origin&&/^https?:$/.test(url.protocol)&&element.target!=='_blank'&&!element.hasAttribute('download');}
   else shouldGuard=(element.getAttribute('aria-label')||element.textContent||'').trim()==='Cerrar sesión';
   if(shouldGuard){e.preventDefault();e.stopPropagation();pendingRef.current=element;setPending(element);}
  };
  window.addEventListener('beforeunload',unload);document.addEventListener('click',click,true);
  return()=>{window.removeEventListener('beforeunload',unload);document.removeEventListener('click',click,true);};
 },[dirty]);
 useEffect(()=>{if(!pending)return;const modal=discard.current;if(modal?.showModal)modal.showModal();else modal?.setAttribute('open','');stay.current?.focus();return()=>{modal?.close?.();pending.focus();};},[pending]);
 function cancelDiscard(){setPending(null);pendingRef.current=null;}
 function confirmDiscard(){const element=pendingRef.current;setPending(null);pendingRef.current=null;bypass.current=true;try{element?.click();}finally{bypass.current=false;}}
 async function save(){
  if(state.step!==3||savingRef.current||!state.name.trim()||!state.exercises.length||!validTargets(state))return;
  savingRef.current=true;setSaving(true);setError(null);
  try{const result=savedId?await routines.update(savedId,payload(state)):await routines.create(payload(state));if(action&&!result.id){setError(new RoutineError('missing_id'));return;}setSavedId(result.id||savedId);setBaseline(signature(state));setSaved(true);if(action&&result.id)void notifyAccepted(result.id);}
  catch(e){setError(e);}finally{savingRef.current=false;setSaving(false);}
 }
 const home='/app/entreno?segmento=rutinas',detail=savedId?'/app/entreno/rutinas/'+encodeURIComponent(savedId):home;
 if(loadError)return <section className="routines" role="alert"><h1>{actionId ? loadError instanceof Error && loadError.message.startsWith('Esta acción') ? loadError.message : actionMessage(loadError) : routineMessage(loadError)}</h1>{loadError instanceof RoutineError&&loadError.status===404?<Link href={home}>Volver a rutinas</Link>:loadError instanceof RoutineError&&loadError.status===401?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</button>}</section>;
 if(!loaded)return <p role="status">Cargando rutina…</p>;
 if(archivedRoutine)return <section className="routines" role="alert"><h1>{ARCHIVED_MESSAGE}</h1><Link href={detail}>Ver rutina</Link></section>;
 return <section className="routines routine-editor"><header><div><h1>{id?'Editar rutina':'Nueva rutina'}</h1><p>Paso {state.step} de 3 · {['Ejercicios','Objetivos','Revisar'][state.step-1]}</p></div><Link href={id?detail:home}>Volver</Link></header>
 {action?.status!=='pending'&&action&&<p role="status">{action.status==='accepted'?'Esta propuesta ya está guardada.':'Esta propuesta está descartada.'}</p>}
 {action?.status==='pending'&&action.payload.rejected.length>0&&<p>Sin identificar: {action.payload.rejected.join(', ')}. No se añadirán automáticamente.</p>}
 {notificationError&&savedId&&<div role="alert"><p>{notificationError}</p><button disabled={notifying} onClick={()=>void notifyAccepted(savedId)}>Reintentar notificación</button></div>}
 {actionId&&action?.status!=='pending'&&!saved ? null : saved?<div className="routine-card" role="status"><h2>Rutina guardada · {state.exercises.length} ejercicios</h2><Link href={detail}>{savedId?'Ver rutina':'Volver a rutinas'}</Link>{savedId&&<button onClick={()=>{setSaved(false);dispatch({type:'step',value:1});}}>Seguir editando</button>}</div>:<form onSubmit={e=>{e.preventDefault();void save();}}>
 {state.step===1&&<><label>Nombre de la rutina<input required value={state.name} onChange={e=>dispatch({type:'name',value:e.target.value})}/></label><label>Notas de la rutina<textarea value={state.notes||''} onChange={e=>dispatch({type:'notes',value:e.target.value})}/></label>
 <ol className="routine-list">{state.exercises.map((item,i)=><li className="routine-card" key={i}><h2>{item.name}</h2>{state.exercises.filter(other=>other.exercise_id===item.exercise_id).length>1&&<span>Repetido</span>}<div className="routine-actions"><button type="button" aria-label={'Subir ejercicio '+item.name} disabled={i===0} onClick={()=>dispatch({type:'move',index:i,direction:-1})}>Subir</button><button type="button" aria-label={'Bajar ejercicio '+item.name} disabled={i===state.exercises.length-1} onClick={()=>dispatch({type:'move',index:i,direction:1})}>Bajar</button><button type="button" aria-label={'Quitar ejercicio '+item.name} onClick={()=>dispatch({type:'remove',index:i})}>Quitar</button></div></li>)}</ol>
 <button ref={addButton} type="button" onClick={()=>setPicker(true)}>Añadir ejercicio</button><p id="routine-validation">{!state.name.trim()?'Escribe un nombre para la rutina.':!state.exercises.length?'Añade al menos un ejercicio.':''}</p><button type="button" className="routine-primary" aria-describedby="routine-validation" disabled={!state.name.trim()||!state.exercises.length} onClick={()=>dispatch({type:'step',value:2})}>Continuar a objetivos</button></>}
 {state.step===2&&<><h2>Objetivos</h2>{state.exercises.map((item,i)=><fieldset className="routine-card" key={i}><legend>{item.name}</legend><label>Series de {item.name}<input type="number" min="1" step="1" required value={Number.isNaN(item.target_sets)?'':item.target_sets} onChange={e=>dispatch({type:'item',index:i,patch:{target_sets:e.target.valueAsNumber}})}/></label><label>Repeticiones de {item.name}<input type="number" min="1" step="1" required value={Number.isNaN(item.target_reps)?'':item.target_reps} onChange={e=>dispatch({type:'item',index:i,patch:{target_reps:e.target.valueAsNumber}})}/></label><label>Notas de {item.name}<textarea value={item.notes||''} onChange={e=>dispatch({type:'item',index:i,patch:{notes:e.target.value}})}/></label></fieldset>)}<p id="target-validation">{!validTargets(state)&&'Indica series y repeticiones enteras de al menos 1.'}</p><button type="button" onClick={()=>dispatch({type:'step',value:1})}>Volver a ejercicios</button><button type="button" aria-describedby="target-validation" disabled={!validTargets(state)} onClick={()=>dispatch({type:'step',value:3})}>Continuar a revisar</button></>}
 {state.step===3&&<><h2>{state.name}</h2><p>{state.notes}</p><ol className="routine-list">{state.exercises.map((item,i)=><li className="routine-card" key={i}><h3>{item.name}</h3><p>{item.target_sets} series · {item.target_reps} repeticiones</p><p>{item.notes}</p></li>)}</ol><p>Los cambios se aplican solo a las sesiones que empieces después.</p><button type="button" disabled={saving} onClick={()=>dispatch({type:'step',value:2})}>Volver a objetivos</button><button className="routine-primary" type="submit" disabled={saving}>{saving?'Guardando…':error?'Volver a guardar':'Guardar rutina'}</button></>}
 {!!error&&<div role="alert"><p>{routineMessage(error)}</p>{!savedId&&<p>Comprueba la lista de rutinas antes de volver a guardar: si se perdió la respuesta, la rutina podría haberse creado.</p>}{error instanceof RoutineError&&error.status===401&&<Link href="/login">Iniciar sesión</Link>}</div>}<p role="status" aria-live="polite">{saving?'Guardando rutina…':''}</p></form>}
 {picker&&<ExercisePicker onClose={()=>{setPicker(false);addButton.current?.focus();}} onSelect={exercise=>{dispatch({type:'add',item:{exercise_id:exercise.id,name:exercise.name,target_sets:3,target_reps:10,notes:''}});setPicker(false);addButton.current?.focus();}}/>}
 {pending&&<dialog ref={discard} className="routine-discard" aria-modal="true" aria-labelledby="discard-title" onCancel={e=>{e.preventDefault();cancelDiscard();}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();cancelDiscard();}if(e.key==='Tab'){const buttons=discard.current?.querySelectorAll('button');if(!buttons)return;const index=document.activeElement===buttons[0]?0:1;const next=buttons[(index+1)%2];e.preventDefault();next.focus();}}}><h2 id="discard-title">¿Descartar los cambios?</h2><button onClick={confirmDiscard}>Descartar</button><button ref={stay} onClick={cancelDiscard}>Seguir editando</button></dialog>}
 </section>;
}
