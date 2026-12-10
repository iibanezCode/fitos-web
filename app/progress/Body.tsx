'use client';
import Link from 'next/link';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {todayIn} from '../nutrition/date';
import {BodyError,bodyApi,bodyMessage} from './body-api';
import {BodyHistory} from './BodyHistory';
import {ConfirmMeasurementDelete} from './ConfirmMeasurementDelete';
import {formatChange,formatDay,formatShort,formatWaist,formatWeight,fromKg} from './body-format';
import type {BodySummary,Measurement} from './body-types';
import {LineChart} from './LineChart';
import {MeasurementSheet} from './MeasurementSheet';
import './body.css';

type Data={items:Measurement[];summary:BodySummary};
type Sheet={mode:'add'}|{mode:'edit';item:Measurement}|null;
const asc=(items:Measurement[])=>[...items].sort((a,b)=>a.date<b.date?-1:1);
function DataTable({caption,head,rows}:{caption:string;head:string[];rows:string[][]}){
 return <details className="body-data"><summary>Ver datos</summary><table><caption>{caption}</caption><thead><tr>{head.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j} data-label={head[j]}>{cell}</td>)}</tr>)}</tbody></table></details>;
}
export function Body(){
 const profile=useProfile(),unit=useUnits()||'kg',timeZone=profile.profile?.timezone||'Europe/Madrid';
 const ready=profile.status==='ready'||profile.status==='error';
 const [data,setData]=useState<Data|null>(null),[error,setError]=useState<unknown>(null),[loading,setLoading]=useState(true);
 const [sheet,setSheet]=useState<Sheet>(null),[toDelete,setToDelete]=useState<Measurement|null>(null),[busy,setBusy]=useState(false),[deleteError,setDeleteError]=useState<unknown>(null);
 const generation=useRef(0);
 const load=useCallback(async(keep:boolean)=>{
  const id=++generation.current;if(!keep){setLoading(true);setError(null);}
  try{const [items,summary]=await Promise.all([bodyApi.list(),bodyApi.summary()]);if(id===generation.current){setData({items,summary});setError(null);setLoading(false);}}
  catch(cause){if(id===generation.current){setError(cause);setLoading(false);}}
 },[]);
 useEffect(()=>{load(false);return()=>{generation.current++;};},[load,timeZone]);
 const today=todayIn(timeZone);
 async function confirmDelete(){
  if(!toDelete)return;setBusy(true);setDeleteError(null);
  try{await bodyApi.remove(toDelete.id);setToDelete(null);await load(true);}
  catch(cause){if(cause instanceof BodyError&&cause.status===404){setToDelete(null);await load(true);}else setDeleteError(cause);}
  finally{setBusy(false);}
 }
 const unauthorized=error instanceof BodyError&&error.status===401;
 const add=<button className="body-primary" disabled={!ready} onClick={()=>setSheet({mode:'add'})}>Añadir peso</button>;
 let content;
 if(!ready||loading)content=<p role="status">Cargando tu progreso corporal…</p>;
 else if(!data)content=<div role="alert" className="body-card"><p>{bodyMessage(error)}</p>{unauthorized?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>load(false)}>Reintentar</button>}</div>;
 else if(data.summary.latest===null)content=<div className="body-card body-empty"><h3>Registra tu primer peso</h3><p>Anota tu peso para ver cómo evoluciona. La cintura y una nota son opcionales.</p>{add}</div>;
 else{
  const {summary,items}=data,latest=summary.latest!,points=asc(items),waistPoints=points.filter(p=>p.waist_cm!==null);
  const trend=summary.trend,first=points[0],last=points[points.length-1];
  const weightSummary=items.length===0?'':`Peso: ${items.length} ${items.length===1?'registro':'registros'} del ${formatDay(first.date)} al ${formatDay(last.date)}; último ${formatWeight(last.weight_kg,unit)}. ${trend?`Tendencia: media de ${summary.trend_window_days} días, de ${formatWeight(trend[0].weight_kg,unit)} a ${formatWeight(trend[trend.length-1].weight_kg,unit)}.`:'Sin tendencia todavía. Se necesitan al menos 3 registros para mostrar una tendencia.'}`;
  const waistSummary=waistPoints.length===0?'':`Cintura: ${waistPoints.length} registros del ${formatDay(waistPoints[0].date)} al ${formatDay(waistPoints[waistPoints.length-1].date)}; última ${formatWaist(waistPoints[waistPoints.length-1].waist_cm!)}.`;
  const trendByDate=new Map((trend||[]).map(p=>[p.date,p.weight_kg]));
  content=<>
   <section className="body-card body-hero" aria-labelledby="body-hero-title"><h3 id="body-hero-title">Último peso</h3>
    <p className="body-hero-value">{formatWeight(latest.weight_kg,unit)}</p><p className="body-muted">{formatDay(latest.date)}{latest.waist_cm!==null&&` · Cintura ${formatWaist(latest.waist_cm)}`}</p>
    <p className="body-change"><span className="body-muted">Cambio de la tendencia </span><strong>{summary.change_kg===null?'Sin cambio todavía':formatChange(summary.change_kg,unit)}</strong></p>
   </section>
   {items.length===0?<p className="body-card">Sin registros en los últimos 90 días.</p>:<>
    <section className="body-card" aria-labelledby="body-weight-title"><h3 id="body-weight-title">Peso</h3>
     <p id="body-weight-summary">{weightSummary}</p>
     <LineChart points={points.map(p=>({date:p.date,value:fromKg(p.weight_kg,unit)}))} trend={trend&&trend.map(p=>({date:p.date,value:fromKg(p.weight_kg,unit)}))} label={`Gráfica de peso en ${unit}`} describedBy="body-weight-summary" format={v=>v.toFixed(1).replace('.',',')}/>
     <DataTable caption="Datos de la gráfica de peso" head={['Fecha','Peso',...(trend?['Tendencia']:[])]} rows={[...points].reverse().map(p=>[formatShort(p.date),formatWeight(p.weight_kg,unit),...(trend?[trendByDate.has(p.date)?formatWeight(trendByDate.get(p.date)!,unit):'—']:[])])}/>
    </section>
    {summary.waist_chart&&<section className="body-card" aria-labelledby="body-waist-title"><h3 id="body-waist-title">Cintura</h3>
     <p id="body-waist-summary">{waistSummary}</p>
     <LineChart points={waistPoints.map(p=>({date:p.date,value:p.waist_cm!}))} label="Gráfica de cintura en cm" describedBy="body-waist-summary" format={v=>v.toFixed(1).replace('.',',')}/>
     <DataTable caption="Datos de la gráfica de cintura" head={['Fecha','Cintura']} rows={[...waistPoints].reverse().map(p=>[formatShort(p.date),formatWaist(p.waist_cm!)])}/>
    </section>}
    <BodyHistory items={items} unit={unit} disabled={!ready} onEdit={item=>setSheet({mode:'edit',item})} onDelete={item=>{setDeleteError(null);setToDelete(item);}}/>
   </>}
  </>;
 }
 return <section className="body" aria-labelledby="body-title">
  <div className="body-header"><h2 id="body-title">Cuerpo</h2>{data&&data.summary.latest!==null&&add}</div>
  {content}
  {sheet&&<MeasurementSheet unit={unit} today={today} initial={sheet.mode==='edit'?sheet.item:undefined} onClose={()=>setSheet(null)} onSaved={()=>{setSheet(null);load(true);}} onMissing={()=>{setSheet(null);load(true);}}/>}
  {toDelete&&<ConfirmMeasurementDelete date={toDelete.date} busy={busy} error={deleteError} onCancel={()=>{setToDelete(null);setDeleteError(null);}} onConfirm={confirmDelete}/>}
 </section>;
}
