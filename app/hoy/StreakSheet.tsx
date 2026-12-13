'use client';
import {Button,Dialog} from '../ui';
import type {TrainingProgress} from '../progress/types';
import './hoy.css';
export const weeksLabel=(n:number)=>`${n} ${n===1?'semana':'semanas'}`;
export function StreakSheet({training,restoreFocusTo,onClose}:{training:TrainingProgress;restoreFocusTo:HTMLElement|null;onClose:()=>void}){
 return <Dialog title="Racha semanal" opener={restoreFocusTo} onClose={onClose} actions={<Button data-autofocus onClick={onClose}>Cerrar</Button>}>
  <dl className="streak-figures">
   <div><dt>Racha actual</dt><dd>{weeksLabel(training.streak.current_weeks)}</dd></div>
   <div><dt>Mejor racha</dt><dd>{weeksLabel(training.streak.best_weeks)}</dd></div>
   <div><dt>Esta semana</dt><dd>{training.sessions} de {training.target.sessions_per_week}</dd></div>
  </dl>
  <p>La racha cuenta las semanas completas seguidas en las que has alcanzado tu objetivo de sesiones. La semana en curso no cuenta hasta que termina, y no hay semana de gracia: si una semana completa queda por debajo del objetivo, la racha vuelve a cero.</p>
 </Dialog>;
}
