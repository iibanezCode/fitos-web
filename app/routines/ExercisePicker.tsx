"use client";
import {useEffect,useRef,useState} from 'react';
import {routines,routineMessage} from './api';
import type {Exercise,ExerciseKind} from './types';
import {ExerciseSheet} from './ExerciseSheet';
import {Badge,Button,Callout,Field,Sheet} from '../ui';
import './routines.css';
export function ExercisePicker({onSelect,onClose,kind='strength'}:{onSelect:(exercise:Exercise)=>void;onClose:()=>void;kind?:ExerciseKind}){
 const [query,setQuery]=useState(''),[results,setResults]=useState<Exercise[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0),[sheet,setSheet]=useState(false),[notice,setNotice]=useState('');
 const search=useRef<HTMLInputElement>(null);
 useEffect(()=>{let active=true;setLoading(true);setError(null);const timer=setTimeout(()=>{(kind==='cardio'?routines.exercises(query,'cardio'):routines.exercises(query)).then(items=>{if(active){setResults(items.filter(item=>!item.archived));setLoading(false);}},e=>{if(active){setError(e);setLoading(false);}});},200);return()=>{active=false;clearTimeout(timer);};},[query,attempt,kind]);
 useEffect(()=>{if(!sheet)search.current?.focus();},[sheet]);
 const trimmed=query.trim().replace(/\s+/g,' '),canCreate=!!trimmed&&!loading&&!error&&!results.some(r=>r.name.toLocaleLowerCase()===trimmed.toLocaleLowerCase());
 return <Sheet title={kind==='cardio'?'Elegir ejercicio de cardio':'Añadir ejercicio'} closeLabel="Cerrar" onClose={onClose}>
 <div className="picker-body" inert={sheet}>{kind==='cardio'&&<><p>Solo ejercicios de cardio. ¿No está? Crea uno propio.</p><Button onClick={()=>setSheet(true)}>Crear ejercicio de cardio</Button></>}{notice&&<div role="status"><Callout tone="info" title={notice}/></div>}<Field ref={search} label="Buscar ejercicio" type="search" data-autofocus value={query} onChange={e=>setQuery(e.target.value)}/>
 {loading?<p role="status">Buscando ejercicios…</p>:error?<Callout tone="error" alert title={routineMessage(error)} actions={<Button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</Button>}/>:results.length?<ul className="picker-list">{results.map(exercise=><li key={exercise.id} className="picker-row"><Button variant="tertiary" onClick={()=>onSelect(exercise)}>{exercise.name}</Button><Badge tone="neutral">{exercise.custom?'Propio':'Catálogo'}</Badge></li>)}</ul>:<p role="status">{canCreate?`Ningún ejercicio coincide con «${trimmed}». Puedes crearlo y se añadirá.`:'No se han encontrado ejercicios'}</p>}
 {canCreate&&<Button onClick={()=>setSheet(true)}>Crear «{trimmed}»</Button>}</div>
 {sheet&&<ExerciseSheet kind={kind} fixedKind={kind==='cardio'} initialName={trimmed} onClose={()=>setSheet(false)} onCreated={exercise=>{setSheet(false);if((exercise.kind||'strength')===kind)onSelect(exercise);else setNotice('«'+exercise.name+'» se ha creado en tu biblioteca. '+(kind==='cardio'?'Una rutina de cardio solo admite ejercicios de cardio.':'Una rutina de fuerza solo admite ejercicios de fuerza.'));}} onUseExisting={exercise=>{setSheet(false);onSelect(exercise);}}/>}</Sheet>;
}
