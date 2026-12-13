"use client";
import {useEffect, useRef, useState} from 'react';
import {Button, Field, Textarea, Timer} from '../ui';
import {formatDuration, formatTarget} from '../exercises/format';
import {DISTANCE_MESSAGE, HEART_RATE_MESSAGE, NOTES_MESSAGE, parseDistance} from './cardio-form';
import {entrySeconds, formatClock} from './cardio-state';
import type {CardioEntry, TimerAction} from './types';
const kmText = (km: number | null) => km === null ? '' : String(km).replace('.', ',');
const hrText = (hr: number | null) => hr === null ? '' : String(hr);
export type EntryProps = {entry: CardioEntry; serverNow?: string; syncedAt: number; now: number; disabled: boolean; onTimer: (action: TimerAction) => void; onEdit: (patch: Partial<CardioEntry>) => void};
export const timerAction = (entry: CardioEntry): TimerAction => entry.running_since ? 'pause' : entry.duration_s === null ? 'start' : 'resume';
export const TIMER_LABEL: Record<TimerAction, string> = {start: 'Iniciar', pause: 'Pausar', resume: 'Reanudar'};
export function CardioEntryCard({entry, serverNow, syncedAt, now, disabled, onTimer, onEdit}: EntryProps) {
 const pushed = useRef({distance: entry.distance_km, hr: entry.avg_hr, notes: entry.notes});
 const [distance, setDistance] = useState(kmText(entry.distance_km)), [hr, setHr] = useState(hrText(entry.avg_hr)), [notes, setNotes] = useState(entry.notes ?? '');
 useEffect(() => {if (entry.distance_km !== pushed.current.distance) {pushed.current.distance = entry.distance_km; setDistance(kmText(entry.distance_km));}}, [entry.distance_km]);
 useEffect(() => {if (entry.avg_hr !== pushed.current.hr) {pushed.current.hr = entry.avg_hr; setHr(hrText(entry.avg_hr));}}, [entry.avg_hr]);
 useEffect(() => {if (entry.notes !== pushed.current.notes) {pushed.current.notes = entry.notes; setNotes(entry.notes ?? '');}}, [entry.notes]);
 const action = timerAction(entry), running = action === 'pause', paused = !running && entry.duration_s !== null, target = formatTarget(entry);
 const seconds = entrySeconds(entry, serverNow, syncedAt, now);
 const distanceBad = distance.trim() !== '' && parseDistance(distance) === null, hrValue = hr.trim(), hrBad = hrValue !== '' && (!/^\d+$/.test(hrValue) || Number(hrValue) < 30 || Number(hrValue) > 250), notesBad = notes.trim().length > 500;
 return <fieldset className="cardio-entry" disabled={disabled}>
  <legend>{entry.name || 'Ejercicio desconocido'}</legend>
  {target && <p className="cardio-target">Objetivo: {target}</p>}
  <Timer label={'Tiempo de ' + (entry.name || 'la actividad')} time={formatClock(seconds)} state={running ? 'running' : paused ? 'paused' : 'idle'}/>
  {paused && <p className="cardio-muted">En pausa: {formatDuration(entry.duration_s)} guardados</p>}
  <div className="cardio-timer-actions"><Button variant="primary" onClick={() => onTimer(action)}>{TIMER_LABEL[action]}</Button></div>
  <Field label="Distancia (km)" inputMode="decimal" autoComplete="off" value={distance} aria-invalid={distanceBad || undefined} error={distanceBad ? DISTANCE_MESSAGE : undefined} onChange={e => {
   const text = e.target.value; setDistance(text);
   const km = text.trim() === '' ? null : parseDistance(text);
   if (text.trim() === '' || km !== null) {pushed.current.distance = km; onEdit({distance_km: km});}
  }}/>
  <Field label="Pulsaciones medias (ppm)" inputMode="numeric" autoComplete="off" value={hr} aria-invalid={hrBad || undefined} error={hrBad ? HEART_RATE_MESSAGE : undefined} onChange={e => {
   const text = e.target.value; setHr(text);
   const value = text.trim();
   if (value === '' || (/^\d+$/.test(value) && Number(value) >= 30 && Number(value) <= 250)) {const next = value === '' ? null : Number(value); pushed.current.hr = next; onEdit({avg_hr: next});}
  }}/>
  <Textarea label="Notas" rows={3} value={notes} aria-invalid={notesBad || undefined} error={notesBad ? NOTES_MESSAGE : undefined} onChange={e => {
   const text = e.target.value; setNotes(text);
   if (text.trim().length <= 500) {const next = text.trim() === '' ? null : text.trim(); pushed.current.notes = next; onEdit({notes: next});}
  }}/>
 </fieldset>;
}
