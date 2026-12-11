import {formatKm,formatDuration,NO_RECORD} from '../exercises/format';
import {sessionsText} from './training-format';
import type {CardioProgress,CardioWeek} from './types';

export const hasCardio=(data:CardioProgress)=>data.sessions>0;
export const cardioWeeksWithSessions=(weeks:CardioWeek[])=>weeks.filter(w=>w.sessions>0);
export const cardioDuration=(seconds:number|null)=>seconds===null?NO_RECORD:formatDuration(seconds);
export const cardioDistance=(km:number|null)=>km===null?NO_RECORD:formatKm(km);
/** `Últimas 12 semanas: 3 sesiones, 1 h 45 min y 8,00 km`; a missing total distance is said, never written as zero. */
export function cardioSummary(data:CardioProgress):string{
 const head=`Últimas ${data.weeks.length} semanas: ${sessionsText(data.sessions)}`,duration=cardioDuration(data.duration_s);
 return data.distance_km===null?`${head} y ${duration}, sin distancia registrada`:`${head}, ${duration} y ${formatKm(data.distance_km)}`;
}
