'use client';
import Link from 'next/link';
import {useEffect,useId,useRef} from 'react';
import {HistoryError,historyMessage} from './api';
export function ConfirmDelete({name,cardio=false,busy,error,onCancel,onConfirm}:{name:string;cardio?:boolean;busy:boolean;error:unknown;onCancel:()=>void;onConfirm:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),first=useRef<HTMLButtonElement>(null),title=useId();
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null,modal=dialog.current;if(modal?.showModal)modal.showModal();else modal?.setAttribute('open','');first.current?.focus();return()=>{modal?.close?.();previous?.focus();};},[]);
 return <dialog ref={dialog} className="history-confirm" aria-modal="true" aria-labelledby={title} onCancel={e=>{e.preventDefault();if(!busy)onCancel();}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();if(!busy)onCancel();}if(e.key==='Tab'){const nodes=dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');if(!nodes?.length){e.preventDefault();return;}const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}}>
  <h2 id={title}>Eliminar sesión</h2>{cardio?<p>¿Eliminar esta sesión? Desaparecerá del Historial y de las cifras de la semana. No se puede deshacer.</p>:<p>¿Eliminar {name}? Esta sesión dejará de aparecer en el historial, en «Última vez» y en las cifras semanales.</p>}
  {error!=null&&<p role="alert">{historyMessage(error)} {error instanceof HistoryError&&error.status===401&&<Link href="/login">Iniciar sesión</Link>}</p>}
  <button ref={first} disabled={busy} onClick={onCancel}>Cancelar</button>{!(error instanceof HistoryError&&error.status===401)&&<button className="history-danger" disabled={busy} onClick={onConfirm}>{busy?'Eliminando…':error?'Reintentar eliminación':'Eliminar sesión'}</button>}
 </dialog>;
}
