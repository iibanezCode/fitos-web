'use client';
import Link from 'next/link';
import {useEffect,useId,useRef} from 'react';
import {BodyError,bodyMessage} from './body-api';
import {formatDay} from './body-format';
export function ConfirmMeasurementDelete({date,busy,error,onCancel,onConfirm}:{date:string;busy:boolean;error:unknown;onCancel:()=>void;onConfirm:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),first=useRef<HTMLButtonElement>(null),title=useId();
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null,modal=dialog.current;if(modal?.showModal)modal.showModal();else modal?.setAttribute('open','');first.current?.focus();return()=>{modal?.close?.();previous?.focus();};},[]);
 const expired=error instanceof BodyError&&error.status===401;
 return <dialog ref={dialog} className="body-dialog" aria-modal="true" aria-labelledby={title} onCancel={e=>{e.preventDefault();if(!busy)onCancel();}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();if(!busy)onCancel();}if(e.key==='Tab'){const nodes=dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');if(!nodes?.length){e.preventDefault();return;}const a=nodes[0],z=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}}}>
  <h2 id={title}>Eliminar registro</h2><p>¿Eliminar el registro del {formatDay(date)}? Dejará de aparecer en el historial, en las gráficas y en el resumen.</p>
  {error!=null&&<p role="alert">{bodyMessage(error)} {expired&&<Link href="/login">Iniciar sesión</Link>}</p>}
  <div className="body-dialog-actions"><button ref={first} disabled={busy} onClick={onCancel}>Cancelar</button>{!expired&&<button className="body-danger" disabled={busy} onClick={onConfirm}>{busy?'Eliminando…':error?'Reintentar eliminación':'Eliminar registro'}</button>}</div>
 </dialog>;
}
