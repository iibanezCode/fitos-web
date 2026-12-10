'use client';
import Link from 'next/link';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {formatWeight,fromKg} from '../account/units';
import {formatShort} from './body-format';
import {progress,ProgressError,progressMessage} from './api';
import {BarChart} from './BarChart';
import {DataTable} from './DataTable';
import {formatCount,useRemote,volumeSummary,weeksWithSessions} from './training-format';
import './body.css';
import './training.css';

export function WeeklyVolume(){
 const profile=useProfile(),unit=useUnits()||'kg',ready=profile.status==='ready'||profile.status==='error';
 const {data,error,loading,retry}=useRemote(()=>progress.volume(),ready,'volume');
 const unauthorized=error instanceof ProgressError&&error.status===401;
 return <section className="training-card" aria-labelledby="training-volume-title"><h3 id="training-volume-title">Volumen semanal</h3>
  {loading?<p role="status">Cargando volumen…</p>:error||!data?<div role="alert"><p>{progressMessage(error)}</p>{unauthorized?<Link href="/login">Iniciar sesión</Link>:<button onClick={retry}>Reintentar</button>}</div>:<>
   <p id="training-volume-summary">{volumeSummary(data,unit)}</p>
   {weeksWithSessions(data).length>=2&&data.length>0?<BarChart points={data.map(w=>({date:w.week_start,value:fromKg(w.volume_kg,unit)}))} label={`Gráfica del volumen semanal en ${unit}`} describedBy="training-volume-summary" format={v=>formatCount(v)}/>
    :<p className="training-explain">Aún no hay datos suficientes para dibujar la gráfica. Se necesitan sesiones en al menos 2 semanas de las últimas 12; la tabla muestra lo registrado.</p>}
   {data.length>0&&<DataTable caption="Datos del volumen semanal" head={['Semana','Sesiones','Volumen']} rows={[...data].reverse().map(w=>[`Semana del ${formatShort(w.week_start)}`,String(w.sessions),formatWeight(w.volume_kg,unit)])}/>}
  </>}
 </section>;
}
