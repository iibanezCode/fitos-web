"use client";
import {useEffect,useRef,useState} from 'react';
import {routines,routineMessage} from './api';
import type {Exercise} from './types';
export function ExercisePicker({onSelect,onClose}:{onSelect:(exercise:Exercise)=>void;onClose:()=>void}){
 const [query,setQuery]=useState(''),[results,setResults]=useState<Exercise[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null),search=useRef<HTMLInputElement>(null);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;const modal=dialog.current;if(modal?.showModal)modal.showModal();else modal?.setAttribute('open','');search.current?.focus();return()=>{modal?.close?.();previous?.focus();};},[]);
 useEffect(()=>{let active=true;setLoading(true);setError(null);const timer=setTimeout(()=>{routines.exercises(query).then(items=>{if(active){setResults(items);setLoading(false);}},e=>{if(active){setError(e);setLoading(false);}});},200);return()=>{active=false;clearTimeout(timer);};},[query,attempt]);
 return <dialog ref={dialog} className="exercise-picker routines" aria-modal="true" aria-labelledby="picker-title" onCancel={e=>{e.preventDefault();onClose();}} onKeyDown={e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose();}
  if(e.key==='Tab'){const nodes=dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,a[href]');if(!nodes?.length)return;const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
 }}><header><h2 id="picker-title">Añadir ejercicio</h2><button onClick={onClose}>Cerrar</button></header><label>Buscar ejercicio<input ref={search} type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 {loading?<p role="status">Buscando ejercicios…</p>:error?<div role="alert"><p>{routineMessage(error)}</p><button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</button></div>:results.length?<ul className="routine-list">{results.map(exercise=><li key={exercise.id}><button onClick={()=>onSelect(exercise)}>{exercise.name}</button></li>)}</ul>:<p role="status">No se han encontrado ejercicios</p>}</dialog>;
}
