'use client';
import {useId,useLayoutEffect,useRef,useState} from 'react';
import {progressMessage} from './api';
import './progress.css';
export function TargetSheet({current,restoreFocusTo,onSave,onClose}:{current:number;restoreFocusTo:HTMLElement|null;onSave:(value:number)=>Promise<void>;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null),title=useId(),note=useId();
 const [value,setValue]=useState(String(current)),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useLayoutEffect(()=>{
  const modal=dialog.current;
  if(modal?.showModal)modal.showModal();else modal?.setAttribute('open','');
  input.current?.focus();
  return()=>{modal?.close?.();restoreFocusTo?.focus();};
 },[restoreFocusTo]);
 const number=Number(value),valid=value.trim()!==''&&Number.isInteger(number)&&number>=1&&number<=14;
 async function submit(event:React.FormEvent){
  event.preventDefault();if(!valid||busy)return;
  setBusy(true);setError('');
  try{await onSave(number);}catch(e){setError(progressMessage(e));setBusy(false);}
 }
 return <dialog ref={dialog} className="target-sheet" aria-modal="true" aria-labelledby={title} aria-describedby={note}
  onCancel={e=>{e.preventDefault();if(!busy)onClose();}} onKeyDown={e=>{
   if(e.key==='Escape'){e.preventDefault();if(!busy)onClose();}
   if(e.key==='Tab'){const nodes=dialog.current?.querySelectorAll<HTMLElement>('input:not(:disabled),button:not(:disabled)');if(!nodes?.length)return;const first=nodes[0],last=nodes[nodes.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
  }}>
  <form onSubmit={submit}>
   <h2 id={title}>Editar objetivo</h2>
   <p id={note}>El cambio se aplica desde el próximo lunes; esta semana mantiene tu objetivo actual de {current}.</p>
   <label>Sesiones por semana<input ref={input} type="number" inputMode="numeric" min={1} max={14} step={1} value={value} aria-invalid={!valid} onChange={e=>setValue(e.target.value)}/></label>
   {!valid&&<p role="alert">Introduce un número entero de 1 a 14.</p>}
   {error&&<p role="alert">{error}</p>}
   <div className="target-actions"><button type="button" disabled={busy} onClick={onClose}>Cancelar</button><button type="submit" disabled={!valid||busy}>{error?'Reintentar':'Guardar'}</button></div>
  </form>
 </dialog>;
}
