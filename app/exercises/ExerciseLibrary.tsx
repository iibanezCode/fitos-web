"use client";
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {routines,routineMessage,RoutineError} from '../routines/api';
import {Badge,Button,ButtonLink,Callout,Card,Chip,Field} from '../ui';
import {ExerciseSheet} from '../routines/ExerciseSheet';
import type {LibraryExercise,LibraryKind} from '../routines/types';
import {LIBRARY_PATH,formatDate,traits,kindLabel} from './format';
import '../routines/routines.css';
import './exercises.css';
type View='all'|'mine'|'archived';
const KINDS:[LibraryKind,string][]=[['all','Todos'],['strength','Fuerza'],['cardio','Cardio']];
const VIEWS:[View,string][]=[['all','Todos'],['mine','Mis ejercicios'],['archived','Archivados']];
export function ExerciseLibrary(){
 const router=useRouter();
 const [view,setView]=useState<View>('all'),[kind,setKind]=useState<LibraryKind>('all'),[query,setQuery]=useState(''),[items,setItems]=useState<LibraryExercise[]|null>(null),[error,setError]=useState<unknown>(null),[attempt,setAttempt]=useState(0);
 const [sheet,setSheet]=useState(false),[notice,setNotice]=useState(''),[restoreError,setRestoreError]=useState<{exercise:LibraryExercise}|null>(null);
 const trigger=useRef<HTMLElement|null>(null);
 const trimmed=query.trim().replace(/\s+/g,' ');
 useEffect(()=>{
  let active=true;setItems(null);setError(null);
  const timer=setTimeout(()=>{routines.library({q:trimmed,source:view==='mine'?'mine':'all',archived:view==='archived',...(kind==='all'?{}:{kind})}).then(data=>{if(active)setItems(data);},e=>{if(active)setError(e);});},trimmed?200:0);
  return()=>{active=false;clearTimeout(timer);};
 },[view,kind,trimmed,attempt]);
 async function restore(exercise:LibraryExercise){
  setRestoreError(null);setNotice('');
  try{await routines.restoreExercise(exercise.id);setItems(list=>list&&list.filter(item=>item.id!==exercise.id));setNotice('«'+exercise.name+'» restaurado. Ya puedes añadirlo a rutinas y sesiones.');}
  catch{setRestoreError({exercise});}
 }
 function openSheet(e:React.MouseEvent<HTMLElement>){trigger.current=e.currentTarget;setSheet(true);}
 const empty=items&&items.length===0;
 return <section className="routines exercise-library" aria-labelledby="library-title">
  <div className="exercise-body" inert={sheet}>
  <header><h1 id="library-title">Biblioteca de ejercicios</h1>{!!items?.length&&view!=='archived'&&<Button variant="primary" onClick={openSheet}>Crear ejercicio</Button>}</header>
  <Field label="Buscar en la biblioteca" type="search" value={query} onChange={e=>setQuery(e.target.value)}/>
  <div className="exercise-filter" role="group" aria-label="Origen">{VIEWS.map(([id,label])=><Chip key={id} selected={view===id} onClick={()=>{setView(id);setNotice('');setRestoreError(null);}}>{label}</Chip>)}</div>
  <div className="exercise-filter" role="group" aria-label="Tipo">{KINDS.map(([id,label])=><Chip key={id} selected={kind===id} onClick={()=>{setKind(id);setNotice('');setRestoreError(null);}}>{label}</Chip>)}</div>
  {notice&&<div role="status"><Callout tone="info" title={notice}/></div>}
  {restoreError&&<Callout tone="error" alert level={2} title="Restaurar ha fallado" actions={<Button onClick={()=>void restore(restoreError.exercise)}>Reintentar</Button>}>No se ha restaurado «{restoreError.exercise.name}». Sigue archivado. Inténtalo de nuevo.</Callout>}
  {error?<Callout tone="error" alert level={2} title="No se ha podido cargar la biblioteca" actions={error instanceof RoutineError&&error.status===401?<ButtonLink href="/login">Iniciar sesión</ButtonLink>:<Button onClick={()=>setAttempt(n=>n+1)}>Reintentar</Button>}>{routineMessage(error)}</Callout>
  :items===null?<p role="status">Cargando la biblioteca de ejercicios…</p>
  :empty?(view==='archived'&&!trimmed?<Card><h2>Archivados</h2><p>No has archivado ningún ejercicio.</p></Card>
   :trimmed?<Card><h2>Sin resultados</h2><p>Ningún ejercicio coincide con «{trimmed}». Prueba otro nombre; la búsqueda distingue las tildes.</p>{view!=='archived'&&<div className="exercise-actions"><Button variant="primary" onClick={openSheet}>Crear «{trimmed}»</Button></div>}</Card>
   :view==='mine'?<Card><h2>Aún no tienes ejercicios propios</h2><p>Crea uno y aparecerá aquí; solo lo verás tú.</p><div className="exercise-actions"><Button variant="primary" onClick={openSheet}>Crear ejercicio</Button></div></Card>
   :<Card><h2>No hay ejercicios</h2><p>La biblioteca está vacía.</p></Card>)
  :<Card as="ul" aria-labelledby="library-title">{items.map(item=><li className="exercise-row" key={item.id}>
    <div className="exercise-row-text"><h2><Link href={LIBRARY_PATH+'/'+encodeURIComponent(item.id)}>{item.name}</Link></h2>
    <p>{[kindLabel(item.kind),traits(item),item.archived?'Archivado · el nombre sigue reservado':'Última vez '+formatDate(item.last_performed_at)].filter(Boolean).join(' · ')}</p></div>
    <span className="exercise-badge"><Badge>{item.archived?'Archivado':item.custom?'Propio':'Catálogo'}</Badge></span>
    {item.archived&&<div className="exercise-row-actions"><Button onClick={()=>void restore(item)}>Restaurar</Button></div>}
   </li>)}</Card>}
  </div>
  {sheet&&<ExerciseSheet initialName={trimmed} submitLabel="Crear ejercicio" onClose={()=>{setSheet(false);trigger.current?.focus();}}
   onCreated={created=>{setSheet(false);router.push(LIBRARY_PATH+'/'+encodeURIComponent(created.id));}}
   onUseExisting={existing=>{setSheet(false);router.push(LIBRARY_PATH+'/'+encodeURIComponent(existing.id));}}/>}
 </section>;
}
