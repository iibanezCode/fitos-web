"use client";
import {useEffect,useRef,useState} from 'react';
import {routines,RoutineError} from './api';
import type {Exercise,ExerciseKind,LibraryExercise} from './types';
import './routines.css';
export const MUSCLE_GROUPS:[string,string][]=[['chest','Pecho'],['back','Espalda'],['shoulders','Hombros'],['biceps','Bíceps'],['triceps','Tríceps'],['core','Core'],['quads','Cuádriceps'],['hamstrings','Isquiotibiales'],['glutes','Glúteos'],['calves','Gemelos'],['traps','Trapecios'],['other','Otro']];
export const EQUIPMENT:[string,string][]=[['barbell','Barra'],['dumbbell','Mancuerna'],['machine','Máquina'],['cable','Polea'],['bodyweight','Peso corporal'],['other','Otro']];
type Existing={id:string;name:string;custom?:boolean;archived?:boolean};
type Problem={kind:'empty'|'long'|'duplicate'|'invalid'|'failed'|'archived'|'catalog';existing?:Existing;existingKind?:ExerciseKind|'unknown';fields?:string[]};
function existingOf(error:RoutineError):Existing|undefined{const e=error.details.existing;return e&&typeof e==='object'&&'id' in e&&'name' in e?e as Existing:undefined;}
export function ExerciseSheet({initialName,onCreated,onUseExisting,onClose,exercise,onSaved,submitLabel='Crear y añadir',kind:context,fixedKind=false}:{initialName:string;onCreated?:(exercise:Exercise)=>void;onUseExisting?:(exercise:Exercise)=>void;onClose:()=>void;exercise?:LibraryExercise;onSaved?:(exercise:LibraryExercise)=>void;submitLabel?:string;kind?:ExerciseKind;fixedKind?:boolean}){
 const editing=!!exercise;
 const [kind,setKind]=useState<ExerciseKind>(exercise?.kind==='cardio'?'cardio':fixedKind&&context==='cardio'?'cardio':'strength'),cardio=kind==='cardio';
 const [name,setName]=useState(initialName),[group,setGroup]=useState(exercise?.muscle_group||''),[equipment,setEquipment]=useState(exercise?.equipment||''),[busy,setBusy]=useState(false),[problem,setProblem]=useState<Problem|null>(null);
 const root=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),closed=useRef(false);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;input.current?.focus();return()=>{closed.current=true;previous?.focus?.();};},[]);
 async function submit(){
  const trimmed=name.trim().replace(/\s+/g,' ');
  if(!trimmed){setProblem({kind:'empty'});input.current?.focus();return;}
  if(trimmed.length>80){setProblem({kind:'long'});return;}
  setBusy(true);setProblem(null);
  try{
   const input={name:trimmed,...(cardio?{kind:'cardio' as const}:{}),...(!cardio&&group?{muscle_group:group}:{}),...(!cardio&&equipment?{equipment}:{})};
   if(exercise){const saved=await routines.updateExercise(exercise.id,input);if(!closed.current)onSaved?.(saved);}
   else{const created=await routines.createExercise(input);if(!closed.current)onCreated?.(created);}
  }catch(error){
   if(closed.current)return;
   setBusy(false);
   if(error instanceof RoutineError&&error.code==='duplicate_name'&&existingOf(error)){
    const existing=existingOf(error)!;
    if(!context||editing)setProblem({kind:'duplicate',existing});
    else{let found:ExerciseKind|'unknown'='unknown';try{const detail=await routines.exerciseDetail(existing.id);found=detail.kind==='cardio'?'cardio':'strength';}catch{/* unknown kind: no shortcut */}if(!closed.current)setProblem({kind:'duplicate',existing,existingKind:found});}
   }
   else if(error instanceof RoutineError&&error.code==='exercise_archived')setProblem({kind:'archived'});
   else if(error instanceof RoutineError&&error.code==='catalog_exercise')setProblem({kind:'catalog'});
   else if(error instanceof RoutineError&&error.code==='invalid_exercise'){const fields=Array.isArray(error.details.fields)?(error.details.fields as {field:string;code:string}[]).map(f=>f.field+':'+f.code):[];setProblem({kind:'invalid',fields});}
   else setProblem({kind:'failed'});
  }
 }
 function keyDown(e:React.KeyboardEvent){
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose();return;}
  if(e.key==='Tab'){
   e.stopPropagation();
   const nodes=root.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,a[href]');if(!nodes?.length)return;
   const first=nodes[0],last=nodes[nodes.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
 }
 const dup=problem?.kind==='duplicate'?problem.existing:undefined,archivedDup=dup?.archived,otherKind=!!dup&&!!context&&problem?.kind==='duplicate'&&problem.existingKind!==context;
 const nameError=problem?.kind==='empty'?'Escribe un nombre':problem?.kind==='long'?'El nombre admite hasta 80 caracteres.':problem?.kind==='invalid'&&problem.fields?.some(f=>f.startsWith('name:'))?'Revisa el nombre.':'';
 return <div ref={root} role="dialog" aria-modal="true" aria-labelledby="sheet-title" className="exercise-sheet" onKeyDown={keyDown}>
  <h2 id="sheet-title">{editing?'Editar ejercicio':'Crear ejercicio'}</h2>{!editing&&<p>Se guarda en tu biblioteca y solo lo ves tú.</p>}
  {busy&&<p role="status">{editing?'Guardando…':'Creando…'}</p>}
  <label>Nombre<input ref={input} value={name} aria-invalid={!!nameError||!!dup} aria-describedby="sheet-name-hint" onChange={e=>{setName(e.target.value);if(problem&&problem.kind!=='failed')setProblem(null);}} disabled={busy}/></label>
  <p id="sheet-name-hint">Hasta 80 caracteres.</p>
  {nameError&&<p role="alert">{nameError}</p>}
  {dup&&editing&&<div role="alert"><p>Nombre ya usado</p><p>Ya tienes «{dup.name}» en tu biblioteca. Elige otro nombre.</p></div>}
  {dup&&!editing&&!archivedDup&&otherKind&&<div role="alert"><p>Ya existe {dup.name}</p><p>{problem?.kind==='duplicate'&&problem.existingKind&&problem.existingKind!=='unknown'?'Ya existe como ejercicio de '+(problem.existingKind==='cardio'?'cardio':'fuerza')+' y no se puede usar aquí. ':''}Elige otro nombre. Las mayúsculas y las tildes no cuentan.</p></div>}
  {dup&&!editing&&!archivedDup&&!otherKind&&<div role="alert"><p>Ya existe {dup.name}</p><p>Usa ese ejercicio o elige otro nombre. Las mayúsculas y las tildes no cuentan.</p><button type="button" onClick={()=>onUseExisting?.({id:dup.id,name:dup.name,custom:dup.custom,archived:false})}>Usar este ejercicio</button></div>}
  {dup&&!editing&&archivedDup&&<div role="alert"><p>«{dup.name}» está archivado</p><p>Restáuralo desde la biblioteca para volver a usarlo o elige otro nombre. Las mayúsculas y las tildes no cuentan.</p></div>}
  {problem?.kind==='archived'&&<p role="alert">Este ejercicio está archivado. Restáuralo para editarlo.</p>}
  {problem?.kind==='catalog'&&<p role="alert">Los ejercicios del catálogo no se pueden editar ni eliminar.</p>}
  {problem?.kind==='invalid'&&!nameError&&<p role="alert">Elige un valor de la lista.</p>}
  {problem?.kind==='failed'&&<div role="alert"><p>{editing?'No se han guardado los cambios':'No se ha creado el ejercicio'}</p><p>Hubo un problema de conexión. Lo que has escrito sigue aquí.</p><button type="button" onClick={submit}>Reintentar</button></div>}
  {editing&&<p className="routine-notice">Si cambias el nombre, se verá el nuevo en tus rutinas, en el historial y en las sesiones pasadas. Las series y los récords siguen siendo de este ejercicio.</p>}
  {editing||fixedKind?<p>Tipo: {cardio?'Cardio':'Fuerza'}. El tipo no se puede cambiar después.</p>:<fieldset><legend>Tipo</legend><label><input type="radio" name="exercise-kind" checked={!cardio} disabled={busy} onChange={()=>setKind('strength')}/>Fuerza</label><label><input type="radio" name="exercise-kind" checked={cardio} disabled={busy} onChange={()=>setKind('cardio')}/>Cardio</label><p>El tipo no se puede cambiar después.</p></fieldset>}
  {!cardio&&<><label>Grupo muscular (opcional)<select value={group} onChange={e=>setGroup(e.target.value)} disabled={busy}><option value="">Sin especificar</option>{MUSCLE_GROUPS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
  <label>Equipamiento (opcional)<select value={equipment} onChange={e=>setEquipment(e.target.value)} disabled={busy}><option value="">Sin especificar</option>{EQUIPMENT.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label></>}
  <div className="routine-actions"><button type="button" className="routine-primary" disabled={busy} onClick={submit}>{editing?'Guardar cambios':submitLabel}</button><button type="button" onClick={onClose}>Cancelar</button></div>
 </div>;
}
