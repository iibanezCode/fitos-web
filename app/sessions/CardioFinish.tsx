"use client";
import {useId, useState} from 'react';
import {Button, ButtonLink, Card, Field, Figure} from '../ui';
import {formatDuration, formatKm, NO_RECORD} from '../exercises/format';
import {DURATION_MESSAGE, durationSeconds, formatPace, historyRoute} from './cardio-form';
import type {CardioEntry, CardioFinishResult} from './types';
const split = (seconds: number) => ({hours: String(Math.floor(seconds / 3600)), minutes: String(Math.floor((seconds % 3600) / 60))});
export function CardioReview({entries, busy, onBack, onSave}: {entries: CardioEntry[]; busy: boolean; onBack: () => void; onSave: (durations: (number | null)[]) => void}) {
 const id = useId();
 const [texts, setTexts] = useState(() => entries.map(e => e.duration_s === null ? {hours: '', minutes: ''} : split(e.duration_s)));
 const [attempted, setAttempted] = useState(false);
 const initial = entries.map(e => e.duration_s === null ? {hours: '', minutes: ''} : split(e.duration_s));
 const durations = entries.map((e, i) => e.duration_s === null ? null : texts[i].hours === initial[i].hours && texts[i].minutes === initial[i].minutes ? e.duration_s : durationSeconds(texts[i]));
 const invalid = entries.map((e, i) => e.duration_s !== null && (durations[i] === null || durations[i]! < 60));
 const nothing = entries.every(e => e.duration_s === null);
 return <section className="cardio-review" aria-labelledby="cardio-review-title">
  <h2 id="cardio-review-title">Revisa antes de guardar</h2>
  <p className="cardio-muted">Puedes ajustar la duración si olvidaste pausar.</p>
  {entries.map((entry, i) => {
   if (entry.duration_s === null) return <div key={i} className="cardio-review-entry"><h3>{entry.name}</h3><p className="cardio-muted">Sin tiempo registrado: no se guardará.</p></div>;
   const shown = attempted && invalid[i], message = `${id}-${i}-duration`;
   return <fieldset key={i} className="cardio-review-entry" disabled={busy}><legend>{entry.name}</legend>
    <div className="cardio-pair">
     <Field label="Horas" inputMode="numeric" autoComplete="off" value={texts[i].hours} error={shown ? DURATION_MESSAGE : undefined} errorId={message} onChange={e => setTexts(old => old.map((t, j) => j === i ? {...t, hours: e.target.value} : t))}/>
     <Field label="Minutos" inputMode="numeric" autoComplete="off" value={texts[i].minutes} aria-invalid={shown || undefined} aria-describedby={shown ? message : undefined} onChange={e => setTexts(old => old.map((t, j) => j === i ? {...t, minutes: e.target.value} : t))}/>
    </div>
    <dl className="cardio-stats"><Figure label="Distancia" value={entry.distance_km === null ? null : formatKm(entry.distance_km)} missing={NO_RECORD}/><Figure label="Pulsaciones medias" value={entry.avg_hr === null ? null : entry.avg_hr + ' ppm'} missing={NO_RECORD}/></dl>
   </fieldset>;
  })}
  <div className="cardio-actions">
   <Button variant="primary" disabled={busy || nothing} onClick={() => {setAttempted(true); if (!invalid.some(Boolean)) onSave(durations);}}>Guardar sesión</Button>
   <Button disabled={busy} onClick={onBack}>Volver al cronómetro</Button>
  </div>
 </section>;
}
export function CardioSaved({result}: {result: CardioFinishResult}) {
 const s = result.summary, name = result.session.name || result.session.routine_name || '';
 return <Card as="section" aria-label="Cardio guardado"><h2>Cardio guardado</h2>
  {name && <p>{name}</p>}
  <dl className="cardio-stats"><Figure label="Duración" value={formatDuration(s.duration_s)}/><Figure label="Distancia" value={s.distance_km === null ? null : formatKm(s.distance_km)} missing={NO_RECORD}/><Figure label="Ritmo medio" value={formatPace(s.pace_s_per_km)} missing={NO_RECORD}/><Figure label="Récords" value="Sin récords en cardio"/></dl>
  <div className="cardio-actions"><ButtonLink variant="primary" href={historyRoute}>Ver en Historial</ButtonLink><ButtonLink href="/app/entreno">Volver a Entreno</ButtonLink></div>
 </Card>;
}
