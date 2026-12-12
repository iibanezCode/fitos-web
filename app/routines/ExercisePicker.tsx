"use client";
import {useEffect,useRef,useState} from 'react';
import {routines,routineMessage} from './api';
import type {Exercise,ExerciseKind} from './types';
import {ExerciseSheet} from './ExerciseSheet';
import './routines.css';
export function ExercisePicker({onSelect,onClose,kind='strength'}:{onSelect:(exercise:Exercise)=>void;onClose:()=>void;kind?:ExerciseKind}){
 const [query,setQuery]=useState(''),[results,setResults]=useState<Exercise[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0),[sheet,setSheet]=useState(false),[notice,setNotice]=useState('');
 const dialog=useRef<HTMLDialogElement>(null),search=useRef<HTMLInputElement>(null);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;const modal=dialog.current;if(modal?.showModal)modal.showModal();else modal?.setAttribute('open','');search.current?.focus();return()=>{modal?.close?.();previous?.focus();};},[]);
 useEffect(()=>{let active=true;setLoading(true);setError(null);const timer=setTimeout(()=>{(kind==='cardio'?routines.exercises(query,'cardio'):routines.exercises(query)).then(items=>{if(active){setResults(items.filter(item=>!item.archived));setLoading(false);}},e=>{if(active){setError(e);setLoading(false);}});},200);return()=>{active=false;clearTimeout(timer);};},[query,attempt,kind]);
 useEffect(()=>{if(!sheet)search.current?.focus();},[sheet]);
 const trimmed=query.trim().replace(/\s+/g,' '),canCreate=!!trimmed&&!loading&&!error&&!results.some(r=>r.name.toLocaleLowerCase()===trimmed.toLocaleLowerCase());
 return <dialog ref={dialog} className="exercise-picker routines" aria-modal="true" aria-labelledby="picker-title" onCancel={e=>{e.preventDefault();if(!sheet)onClose();}} onKeyDown={e=>{
  if(sheet)return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose();}
  if(e.key==='Tab'){const nodes=dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,a[href]');if(!nodes?.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
 }}><div inert={sheet}><header><h2 id="picker-title">{kind==='cardio'?'Elegir ejercicio de cardio':'Añadir ejercicio'}</h2><button onClick={onClose}>Cerrar</button></header>{kind==='cardio'&&<><p>Solo ejercicios de cardio. ¿No está? Crea uno propio.</p><button type="button" className="picker-create picker-create-cardio" onClick={()=>setSheet(true)}>Crear ejercicio de cardio</button></>}{notice&&<p role="status" className="routine-notice">{notice}</p>}<label>Buscar ejercicio<input ref={search} type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 {loading?<p role="status">Buscando ejercicios…</p>:error?<div role="alert"><p>{routineMessage(error)}</p><button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</button></div>:results.length?<ul className="routine-list">{results.map(exercise=><li key={exercise.id} className="picker-row"><button onClick={()=>onSelect(exercise)}>{exercise.name}</button><span className="routine-badge">{exercise.custom?'Propio':'Catálogo'}</span></li>)}</ul>:<p role="status">{canCreate?`Ningún ejercicio coincide con «${trimmed}». Puedes crearlo y se añadirá.`:'No se han encontrado ejercicios'}</p>}
 {canCreate&&<button type="button" className="picker-create" onClick={()=>setSheet(true)}>Crear «{trimmed}»</button>}</div>
 {sheet&&<ExerciseSheet kind={kind} fixedKind={kind==='cardio'} initialName={trimmed} onClose={()=>setSheet(false)} onCreated={exercise=>{setSheet(false);if((exercise.kind||'strength')===kind)onSelect(exercise);else setNotice('«'+exercise.name+'» se ha creado en tu biblioteca. '+(kind==='cardio'?'Una rutina de cardio solo admite ejercicios de cardio.':'Una rutina de fuerza solo admite ejercicios de fuerza.'));}} onUseExisting={exercise=>{setSheet(false);onSelect(exercise);}}/>}</dialog>;
}
