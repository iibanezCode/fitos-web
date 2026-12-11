'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useProfile,useUnits} from '../account/ProfileProvider';
import {history,HistoryError,historyMessage} from './api';
import {cardioFigures,formatDate,formatDuration,formatVolume,isCardio,routineName,sessionName} from './format';
import {groupByWeek} from './group';
import type {SessionSummaryItem} from './types';
import './history.css';
export function SessionHistory(){
 const profile=useProfile(),units=useUnits()||'kg',timeZone=profile.profile?.timezone||'Europe/Madrid';
 const [items,setItems]=useState<SessionSummaryItem[]|null>(null),[cursor,setCursor]=useState<string|null>(null),[error,setError]=useState<unknown>(null),[moreError,setMoreError]=useState<unknown>(null),[busy,setBusy]=useState(false),[attempt,setAttempt]=useState(0);
 const generation=useRef(0);
 useEffect(()=>{if(profile.status!=='ready'&&profile.status!=='error')return;const id=++generation.current;setItems(null);setError(null);setCursor(null);setMoreError(null);history.list().then(page=>{if(id===generation.current){setItems(page.items);setCursor(page.next_cursor);}},e=>{if(id===generation.current)setError(e);});return()=>{generation.current++;};},[profile.status,timeZone,attempt]);
 async function loadMore(){if(!cursor||busy)return;const id=generation.current;setBusy(true);setMoreError(null);try{const page=await history.list(cursor);if(id===generation.current){setItems(current=>[...(current||[]),...page.items]);setCursor(page.next_cursor);}}catch(e){if(id===generation.current)setMoreError(e);}finally{if(id===generation.current)setBusy(false);}}
 return <section className="history" aria-labelledby="history-title"><header><h2 id="history-title">Sesiones</h2></header>
 {error?<div role="alert"><h3>No se han podido cargar tus sesiones</h3><p>{historyMessage(error)}</p>{error instanceof HistoryError&&error.status===401?<Link href="/login">Iniciar sesión</Link>:<button onClick={()=>setAttempt(n=>n+1)}>Volver a cargar</button>}</div>:items===null?<p role="status">Cargando tus sesiones…</p>:items.length===0?<div className="history-card"><h3>Aún no hay sesiones terminadas</h3><p>Elige una rutina en Entreno para empezar.</p><Link href="/app/entreno?segmento=rutinas">Ver rutinas</Link></div>:<>{groupByWeek(items,timeZone).map(group=><section key={group.key} aria-label={group.label}><h3>{group.label}</h3><ul className="history-list">{group.items.map(item=><li className="history-card" key={item.id}><h4>{sessionName(item)}</h4>{isCardio(item)?<><p><span className="history-kind">Cardio</span> · {formatDate(item.started_at,timeZone)}</p><p className="history-figures">{cardioFigures(item).map((figure,index)=><span key={figure}>{index>0&&' · '}<span>{figure}</span></span>)}</p></>:<><p>{formatDate(item.started_at,timeZone)} · {formatDuration(item.duration_s)}</p><p>{item.sets??0} series · {formatVolume(item.volume_kg??0,units)}</p></>}<Link href={'/app/entreno/sesiones/'+encodeURIComponent(item.id)} aria-label={'Ver sesión '+sessionName(item)+' del '+formatDate(item.started_at,timeZone)}>Ver sesión</Link></li>)}</ul></section>)}{cursor&&<><button disabled={busy} onClick={loadMore}>{busy?'Cargando…':'Cargar más'}</button>{moreError&&<p role="alert">{historyMessage(moreError)} <button onClick={loadMore}>Reintentar</button></p>}</>}</>}
 </section>;
}
