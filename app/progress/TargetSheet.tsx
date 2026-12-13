'use client';
import {useState} from 'react';
import {Button,Callout,Field,Sheet} from '../ui';
import {progressMessage} from './api';
import './progress.css';
export function TargetSheet({current,restoreFocusTo,onSave,onClose}:{current:number;restoreFocusTo:HTMLElement|null;onSave:(value:number)=>Promise<void>;onClose:()=>void}){
 const [value,setValue]=useState(String(current)),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const number=Number(value),valid=value.trim()!==''&&Number.isInteger(number)&&number>=1&&number<=14;
 async function submit(event:React.FormEvent){
  event.preventDefault();if(!valid||busy)return;
  setBusy(true);setError('');
  try{await onSave(number);}catch(e){setError(progressMessage(e));setBusy(false);}
 }
 return <Sheet title="Editar objetivo" description={`El cambio se aplica desde el próximo lunes; esta semana mantiene tu objetivo actual de ${current}.`} busy={busy} opener={restoreFocusTo} onClose={onClose} onSubmit={submit}
  actions={<><Button disabled={busy} onClick={onClose}>Cancelar</Button><Button type="submit" variant="primary" disabled={!valid||busy}>{error?'Reintentar':'Guardar'}</Button></>}>
  <Field label="Sesiones por semana" data-autofocus inputMode="numeric" value={value} error={valid?undefined:'Introduce un número entero de 1 a 14.'} onChange={e=>setValue(e.target.value)}/>
  {error&&<Callout tone="error" alert title={error}/>}
 </Sheet>;
}
