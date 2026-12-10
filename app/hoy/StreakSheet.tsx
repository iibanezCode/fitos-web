'use client';
import {useId,useLayoutEffect,useRef} from 'react';
import type {TrainingProgress} from '../progress/types';
import './hoy.css';
export const weeksLabel=(n:number)=>`${n} ${n===1?'semana':'semanas'}`;
export function StreakSheet({training,restoreFocusTo,onClose}:{training:TrainingProgress;restoreFocusTo:HTMLElement|null;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),close=useRef<HTMLButtonElement>(null),title=useId();
 useLayoutEffect(()=>{
  const modal=dialog.current;
  if(modal?.showModal)modal.showModal();else modal?.setAttribute('open','');
  close.current?.focus();
  return()=>{modal?.close?.();restoreFocusTo?.focus();};
 },[restoreFocusTo]);
 return <dialog ref={dialog} className="streak-sheet" aria-modal="true" aria-labelledby={title}
  onCancel={e=>{e.preventDefault();onClose();}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();onClose();}if(e.key==='Tab'){e.preventDefault();close.current?.focus();}}}>
  <h2 id={title}>Racha semanal</h2>
  <dl>
   <div><dt>Racha actual</dt><dd>{weeksLabel(training.streak.current_weeks)}</dd></div>
   <div><dt>Mejor racha</dt><dd>{weeksLabel(training.streak.best_weeks)}</dd></div>
   <div><dt>Esta semana</dt><dd>{training.sessions} de {training.target.sessions_per_week}</dd></div>
  </dl>
  <p>La racha cuenta las semanas completas seguidas en las que has alcanzado tu objetivo de sesiones. La semana en curso no cuenta hasta que termina, y no hay semana de gracia: si una semana completa queda por debajo del objetivo, la racha vuelve a cero.</p>
  <button ref={close} type="button" onClick={onClose}>Cerrar</button>
 </dialog>;
}
