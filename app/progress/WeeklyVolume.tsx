'use client';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {formatWeight,fromKg} from '../account/units';
import {BarChart,Card,DataTable,Stat, Skeleton} from '../ui';
import {formatShort} from './body-format';
import {progress,ProgressError,progressMessage} from './api';
import {LoadError} from './LoadError';
import {formatCount,useRemote,volumeChange,volumeSummary,weeksWithSessions} from './training-format';
import './training.css';

/** Weekly strength volume over 12 weeks: this week first with its change, then the bars, the summary and «Ver datos». */
export function WeeklyVolume(){
 const profile=useProfile(),unit=useUnits()||'kg',ready=profile.status==='ready'||profile.status==='error';
 const {data,error,loading,retry}=useRemote(()=>progress.volume(),ready,'volume');
 const unauthorized=error instanceof ProgressError&&error.status===401;
 const current=data?.[data.length-1];
 const change=data?volumeChange(data):null;
 return <Card as="section" aria-labelledby="training-volume-title"><h3 id="training-volume-title" className="training-eyebrow">Volumen semanal</h3>
  {loading?<Skeleton variant="lines" label="Cargando volumen…"/>:error||!data?<LoadError title={progressMessage(error)} expired={unauthorized} retryLabel="Reintentar" onRetry={retry}/>:<>
   {current&&<Stat label="Esta semana" value={formatCount(fromKg(current.volume_kg,unit))} unit={unit} change={change??undefined} caption={change?'Esta semana frente a la anterior · fuerza':undefined}/>}
   {weeksWithSessions(data).length>=2&&data.length>0?<BarChart points={data.map(w=>({date:w.week_start,value:fromKg(w.volume_kg,unit)}))} label={`Gráfica del volumen semanal en ${unit}`} describedBy="training-volume-summary" format={v=>formatCount(v)} unit={unit} formatDate={date=>`Semana del ${formatShort(date)}`}/>
    :<p className="training-explain">Aún no hay datos suficientes para dibujar la gráfica. Se necesitan sesiones en al menos 2 semanas de las últimas 12; la tabla muestra lo registrado.</p>}
   <p id="training-volume-summary" className="training-muted">{volumeSummary(data,unit)}</p>
   {data.length>0&&<DataTable caption="Datos del volumen semanal" head={['Semana','Sesiones','Volumen']} rows={[...data].reverse().map(w=>[`Semana del ${formatShort(w.week_start)}`,String(w.sessions),formatWeight(w.volume_kg,unit)])}/>}
  </>}
 </Card>;
}
