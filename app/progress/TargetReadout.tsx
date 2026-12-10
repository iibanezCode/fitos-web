import {formatMonday,sessionsLabel} from './format';
import type {Target} from './types';
import './progress.css';
export function TargetReadout({target}:{target:Target}){
 return <p className="target-readout">Objetivo: {target.sessions_per_week} {target.sessions_per_week===1?'sesión':'sesiones'} por semana{target.next&&<span> · Desde el {formatMonday(target.next.effective_from)}: {sessionsLabel(target.next.sessions_per_week)} por semana</span>}</p>;
}
