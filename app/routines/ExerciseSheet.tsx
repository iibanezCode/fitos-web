"use client";
import {useEffect,useRef,useState} from 'react';
import {routines,RoutineError} from './api';
import type {Exercise,ExerciseKind,LibraryExercise} from './types';
import {Button,Callout,Field,RadioGroup,Select,Sheet} from '../ui';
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
 const input=useRef<HTMLInputElement>(null),closed=useRef(false);
 useEffect(()=>()=>{closed.current=true;},[]);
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
 const dup=problem?.kind==='duplicate'?problem.existing:undefined,archivedDup=dup?.archived,otherKind=!!dup&&!!context&&problem?.kind==='duplicate'&&problem.existingKind!==context;
 const nameError=problem?.kind==='empty'?'Escribe un nombre':problem?.kind==='long'?'El nombre admite hasta 80 caracteres.':problem?.kind==='invalid'&&problem.fields?.some(f=>f.startsWith('name:'))?'Revisa el nombre.':'';
 return <Sheet title={editing?'Editar ejercicio':'Crear ejercicio'} description={editing?undefined:'Se guarda en tu biblioteca y solo lo ves tú.'} onClose={onClose}
  actions={<><Button onClick={onClose}>Cancelar</Button><Button variant="primary" disabled={busy} onClick={submit}>{editing?'Guardar cambios':submitLabel}</Button></>}>
  {busy&&<p role="status">{editing?'Guardando…':'Creando…'}</p>}
  <Field ref={input} label="Nombre" data-autofocus hint="Hasta 80 caracteres." error={nameError||undefined} aria-invalid={dup?true:undefined} value={name} onChange={e=>{setName(e.target.value);if(problem&&problem.kind!=='failed')setProblem(null);}} disabled={busy}/>
  {dup&&editing&&<Callout tone="error" alert title="Nombre ya usado">Ya tienes «{dup.name}» en tu biblioteca. Elige otro nombre.</Callout>}
  {dup&&!editing&&!archivedDup&&otherKind&&<Callout tone="error" alert title={<>Ya existe {dup.name}</>}>{problem?.kind==='duplicate'&&problem.existingKind&&problem.existingKind!=='unknown'?'Ya existe como ejercicio de '+(problem.existingKind==='cardio'?'cardio':'fuerza')+' y no se puede usar aquí. ':''}Elige otro nombre. Las mayúsculas y las tildes no cuentan.</Callout>}
  {dup&&!editing&&!archivedDup&&!otherKind&&<Callout tone="error" alert title={<>Ya existe {dup.name}</>} actions={<Button onClick={()=>onUseExisting?.({id:dup.id,name:dup.name,custom:dup.custom,archived:false})}>Usar este ejercicio</Button>}>Usa ese ejercicio o elige otro nombre. Las mayúsculas y las tildes no cuentan.</Callout>}
  {dup&&!editing&&archivedDup&&<Callout tone="error" alert title={<>«{dup.name}» está archivado</>}>Restáuralo desde la biblioteca para volver a usarlo o elige otro nombre. Las mayúsculas y las tildes no cuentan.</Callout>}
  {problem?.kind==='archived'&&<Callout tone="error" alert title="Este ejercicio está archivado. Restáuralo para editarlo."/>}
  {problem?.kind==='catalog'&&<Callout tone="error" alert title="Los ejercicios del catálogo no se pueden editar ni eliminar."/>}
  {problem?.kind==='invalid'&&!nameError&&<Callout tone="error" alert title="Elige un valor de la lista."/>}
  {problem?.kind==='failed'&&<Callout tone="error" alert title={editing?'No se han guardado los cambios':'No se ha creado el ejercicio'} actions={<Button onClick={submit}>Reintentar</Button>}>Hubo un problema de conexión. Lo que has escrito sigue aquí.</Callout>}
  {editing&&<p className="routine-notice">Si cambias el nombre, se verá el nuevo en tus rutinas, en el historial y en las sesiones pasadas. Las series y los récords siguen siendo de este ejercicio.</p>}
  {editing||fixedKind?<p>Tipo: {cardio?'Cardio':'Fuerza'}. El tipo no se puede cambiar después.</p>:<RadioGroup label="Tipo" name="exercise-kind" value={kind} disabled={busy} onChange={setKind} hint="El tipo no se puede cambiar después." options={[{value:'strength',label:'Fuerza'},{value:'cardio',label:'Cardio'}]}/>}
  {!cardio&&<><Select label="Grupo muscular (opcional)" value={group} onChange={e=>setGroup(e.target.value)} disabled={busy}><option value="">Sin especificar</option>{MUSCLE_GROUPS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</Select>
  <Select label="Equipamiento (opcional)" value={equipment} onChange={e=>setEquipment(e.target.value)} disabled={busy}><option value="">Sin especificar</option>{EQUIPMENT.map(([v,l])=><option key={v} value={v}>{l}</option>)}</Select></>}
 </Sheet>;
}
