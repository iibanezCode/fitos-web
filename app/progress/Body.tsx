'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {todayIn} from '../nutrition/date';
import {Button,Card,DataTable,LineChart,Stat, Skeleton} from '../ui';
import {BodyError,bodyApi,bodyMessage} from './body-api';
import {BodyHistory} from './BodyHistory';
import {ConfirmMeasurementDelete} from './ConfirmMeasurementDelete';
import {formatDay,formatShort,formatWaist,formatWaistChange} from './body-format';
import type {BodySummary,Measurement} from './body-types';
import {GoalSheet,type GoalOutcome} from './GoalSheet';
import {LoadError} from './LoadError';
import {MeasurementSheet} from './MeasurementSheet';
import {WeightCard} from './WeightCard';
import './body.css';

type Data={items:Measurement[];summary:BodySummary};
type Sheet={mode:'add'}|{mode:'edit';item:Measurement}|{mode:'goal';opener:HTMLElement|null}|null;
type Focus='add'|'set'|'edit'|null;
const asc=(items:Measurement[])=>[...items].sort((a,b)=>a.date<b.date?-1:1);
const one=(value:number)=>value.toFixed(1).replace('.',',');
/** Where the focus goes once the summary has reloaded after the goal sheet (its opener may be gone). */
const AFTER:Record<GoalOutcome,Focus>={saved:'edit',removed:'set',missing:'add'};

export function Body(){
 const profile=useProfile(),unit=useUnits()||'kg',timeZone=profile.profile?.timezone||'Europe/Madrid';
 const ready=profile.status==='ready'||profile.status==='error';
 const [data,setData]=useState<Data|null>(null),[error,setError]=useState<unknown>(null),[loading,setLoading]=useState(true);
 const [sheet,setSheet]=useState<Sheet>(null),[toDelete,setToDelete]=useState<Measurement|null>(null),[busy,setBusy]=useState(false),[deleteError,setDeleteError]=useState<unknown>(null);
 const [focus,setFocus]=useState<Focus>(null);
 const generation=useRef(0),addRef=useRef<HTMLButtonElement>(null),setRef=useRef<HTMLButtonElement>(null),editRef=useRef<HTMLButtonElement>(null);
 const load=useCallback(async(keep:boolean)=>{
  const id=++generation.current;if(!keep){setLoading(true);setError(null);}
  try{const [items,summary]=await Promise.all([bodyApi.list(),bodyApi.summary()]);if(id===generation.current){setData({items,summary});setError(null);setLoading(false);}}
  catch(cause){if(id===generation.current){setError(cause);setLoading(false);}}
 },[]);
 useEffect(()=>{load(false);return()=>{generation.current++;};},[load,timeZone]);
 useEffect(()=>{
  if(!focus)return;
  ({add:addRef,set:setRef,edit:editRef})[focus].current?.focus();
  setFocus(null);
 },[focus,data]);
 const today=todayIn(timeZone);
 async function confirmDelete(){
  if(!toDelete)return;setBusy(true);setDeleteError(null);
  try{await bodyApi.remove(toDelete.id);setToDelete(null);await load(true);}
  catch(cause){if(cause instanceof BodyError&&cause.status===404){setToDelete(null);await load(true);}else setDeleteError(cause);}
  finally{setBusy(false);}
 }
 async function goalDone(outcome:GoalOutcome){
  setSheet(null);
  await load(true);
  setFocus(AFTER[outcome]);
 }
 const unauthorized=error instanceof BodyError&&error.status===401;
 let content;
 if(!ready||loading)content=<Skeleton variant="card" label="Cargando tu progreso corporal…"/>;
 else if(!data)content=<LoadError title={bodyMessage(error)} expired={unauthorized} retryLabel="Reintentar" onRetry={()=>load(false)}/>;
 else if(data.summary.latest===null)content=<Card as="section" aria-labelledby="body-empty-title">
  <h3 id="body-empty-title">Registra tu primer peso</h3>
  <p className="body-muted">Anota tu peso para ver cómo evoluciona. La cintura y una nota son opcionales.</p>
  <div className="body-actions"><Button variant="primary" ref={addRef} disabled={!ready} onClick={()=>setSheet({mode:'add'})}>Añadir peso</Button></div>
 </Card>;
 else{
  const {summary,items}=data,points=asc(items),waistPoints=points.filter(p=>p.waist_cm!==null);
  const lastWaist=waistPoints[waistPoints.length-1];
  const waistSummary=waistPoints.length===0?'':`Cintura: ${waistPoints.length} registros del ${formatDay(waistPoints[0].date)} al ${formatDay(lastWaist.date)}; última ${formatWaist(lastWaist.waist_cm!)}.`;
  content=<div className="body-columns">
   <div className="body-column">
    <WeightCard summary={summary} points={points} unit={unit} ready={ready} addRef={addRef} setRef={setRef} editRef={editRef} onAdd={()=>setSheet({mode:'add'})} onGoal={opener=>setSheet({mode:'goal',opener})}/>
   </div>
   {items.length>0&&<div className="body-column">
    {summary.waist_chart&&waistPoints.length>0&&<Card as="section" aria-labelledby="body-waist-title">
     <h3 id="body-waist-title" className="body-eyebrow">Cintura</h3>
     <Stat label={formatDay(lastWaist.date)} value={formatWaist(lastWaist.waist_cm!)} change={waistPoints.length>1?formatWaistChange(lastWaist.waist_cm!-waistPoints[0].waist_cm!):undefined}/>
     <LineChart points={waistPoints.map(p=>({date:p.date,value:p.waist_cm!}))} connect label="Gráfica de cintura en cm" describedBy="body-waist-summary" format={one} unit="cm" height={160}/>
     <p id="body-waist-summary" className="body-muted body-small">{waistSummary}</p>
     <DataTable caption="Datos de la gráfica de cintura" head={['Fecha','Cintura']} rows={[...waistPoints].reverse().map(p=>[formatShort(p.date),formatWaist(p.waist_cm!)])}/>
    </Card>}
    <BodyHistory items={items} unit={unit} disabled={!ready} onEdit={item=>setSheet({mode:'edit',item})} onDelete={item=>{setDeleteError(null);setToDelete(item);}}/>
   </div>}
  </div>;
 }
 return <section className="body" aria-labelledby="body-title">
  <h2 id="body-title" className="sr-only">Cuerpo</h2>
  {content}
  {sheet&&sheet.mode!=='goal'&&<MeasurementSheet unit={unit} today={today} initial={sheet.mode==='edit'?sheet.item:undefined} onClose={()=>setSheet(null)} onSaved={()=>{setSheet(null);load(true);}} onMissing={()=>{setSheet(null);load(true);}}/>}
  {sheet?.mode==='goal'&&data?.summary.latest&&<GoalSheet unit={unit} latestKg={data.summary.latest.weight_kg} goal={data.summary.goal??null} opener={sheet.opener} onClose={()=>setSheet(null)} onDone={goalDone}/>}
  {toDelete&&<ConfirmMeasurementDelete date={toDelete.date} busy={busy} error={deleteError} onCancel={()=>{setToDelete(null);setDeleteError(null);}} onConfirm={confirmDelete}/>}
 </section>;
}
