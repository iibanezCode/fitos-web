"use client";
import {useId,useLayoutEffect,useRef} from 'react';
import '../routines/routines.css';
export function ExerciseDeleteDialog({name,used,routines,sessions,failed,busy,restoreFocusTo,onConfirm,onCancel}:{name:string;used:boolean;routines:number;sessions:number;failed:boolean;busy:boolean;restoreFocusTo:HTMLElement|null;onConfirm:()=>void;onCancel:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),cancel=useRef<HTMLButtonElement>(null),title=useId(),description=useId();
 useLayoutEffect(()=>{
  const modal=dialog.current;
  if(modal?.showModal)modal.showModal();else modal?.setAttribute('open','');
  cancel.current?.focus();
  return()=>{modal?.close?.();restoreFocusTo?.focus();};
 },[restoreFocusTo]);
 const where=[routines>0&&(routines===1?'1 rutina':routines+' rutinas'),sessions>0&&(sessions===1?'1 sesión':sessions+' sesiones')].filter(Boolean).join(' y en ');
 return <dialog ref={dialog} role="alertdialog" className="routine-discard routine-delete" aria-modal="true" aria-labelledby={title} aria-describedby={description}
  onCancel={e=>{e.preventDefault();if(!busy)onCancel();}} onKeyDown={e=>{
   if(e.key==='Escape'){e.preventDefault();if(!busy)onCancel();}
   if(e.key==='Tab'){const buttons=dialog.current?.querySelectorAll('button:not(:disabled)');if(!buttons?.length)return;const first=buttons[0],last=buttons[buttons.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();(last as HTMLElement).focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();(first as HTMLElement).focus();}}
  }}>
  <h2 id={title}>¿Eliminar «{name}»?</h2>
  <p id={description}>{used
   ?(where?'Está en '+where+', así que no se borra: se archiva. ':'Se usa en tus rutinas, sesiones o en un borrador, así que no se borra: se archiva. ')+'Dejará de salir en el selector y en la biblioteca, seguirá en tus rutinas y sesiones, su nombre quedará reservado y podrás restaurarlo.'
   :'No está en ninguna rutina ni sesión, así que se elimina para siempre y su nombre quedará libre. No se puede deshacer.'}</p>
  {failed&&<p role="alert">No se ha podido completar la acción. No se ha cambiado nada. Inténtalo de nuevo.</p>}
  <div className="routine-actions"><button ref={cancel} type="button" onClick={onCancel} disabled={busy}>Cancelar</button><button type="button" className="routine-danger" disabled={busy} onClick={onConfirm}>{failed?'Reintentar':used?'Archivar ejercicio':'Eliminar para siempre'}</button></div>
 </dialog>;
}
