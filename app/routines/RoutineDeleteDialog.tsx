"use client";
import {useId,useLayoutEffect,useRef} from 'react';
import './routines.css';
export function RoutineDeleteDialog({name,restoreFocusTo,onConfirm,onCancel}:{name:string;restoreFocusTo:HTMLElement|null;onConfirm:()=>void;onCancel:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),cancel=useRef<HTMLButtonElement>(null),title=useId(),description=useId();
 useLayoutEffect(()=>{
  const modal=dialog.current;
  if(modal?.showModal)modal.showModal();else modal?.setAttribute('open','');
  cancel.current?.focus();
  return()=>{modal?.close?.();restoreFocusTo?.focus();};
 },[restoreFocusTo]);
 return <dialog ref={dialog} role="alertdialog" className="routine-discard routine-delete" aria-modal="true" aria-labelledby={title} aria-describedby={description}
  onCancel={e=>{e.preventDefault();onCancel();}} onKeyDown={e=>{
   if(e.key==='Escape'){e.preventDefault();onCancel();}
   if(e.key==='Tab'){const buttons=dialog.current?.querySelectorAll('button');if(!buttons?.length)return;const first=buttons[0],last=buttons[buttons.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
  }}>
  <h2 id={title}>¿Eliminar «{name}»?</h2>
  <p id={description}>La rutina se eliminará definitivamente y no podrás recuperarla. Las sesiones pasadas hechas con ella se conservan en tu historial.</p>
  <div className="routine-actions"><button ref={cancel} onClick={onCancel}>Cancelar</button><button className="routine-danger" onClick={onConfirm}>Eliminar rutina</button></div>
 </dialog>;
}
