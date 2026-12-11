"use client";
import Link from 'next/link';
import {useState} from 'react';
import {formatDuration, formatKm, NO_RECORD} from '../exercises/format';
import {DURATION_MESSAGE, durationSeconds, formatPace, historyRoute} from './cardio-form';
import type {CardioEntry, CardioFinishResult} from './types';
const split = (seconds: number) => ({hours: String(Math.floor(seconds / 3600)), minutes: String(Math.floor((seconds % 3600) / 60))});
export function CardioReview({entries, busy, onBack, onSave}: {entries: CardioEntry[]; busy: boolean; onBack: () => void; onSave: (durations: (number | null)[]) => void}) {
 const [texts, setTexts] = useState(() => entries.map(e => e.duration_s === null ? {hours: '', minutes: ''} : split(e.duration_s)));
 const [attempted, setAttempted] = useState(false);
 const initial = entries.map(e => e.duration_s === null ? {hours: '', minutes: ''} : split(e.duration_s));
 const durations = entries.map((e, i) => e.duration_s === null ? null : texts[i].hours === initial[i].hours && texts[i].minutes === initial[i].minutes ? e.duration_s : durationSeconds(texts[i]));
 const invalid = entries.map((e, i) => e.duration_s !== null && (durations[i] === null || durations[i]! < 60));
 const nothing = entries.every(e => e.duration_s === null);
 return <section className="session-card cardio-review" aria-labelledby="cardio-review-title">
  <h2 id="cardio-review-title">Revisa antes de guardar</h2>
  <p className="cardio-muted">Puedes ajustar la duración si olvidaste pausar.</p>
  {entries.map((entry, i) => entry.duration_s === null
   ? <div key={i} className="cardio-review-entry"><h3>{entry.name}</h3><p className="cardio-muted">Sin tiempo registrado: no se guardará.</p></div>
   : <fieldset key={i} className="cardio-review-entry" disabled={busy}><legend>{entry.name}</legend>
    <div className="cardio-pair">
     <label>Horas<input type="text" inputMode="numeric" autoComplete="off" value={texts[i].hours} aria-invalid={attempted && invalid[i] ? true : undefined} onChange={e => setTexts(old => old.map((t, j) => j === i ? {...t, hours: e.target.value} : t))}/></label>
     <label>Minutos<input type="text" inputMode="numeric" autoComplete="off" value={texts[i].minutes} aria-invalid={attempted && invalid[i] ? true : undefined} onChange={e => setTexts(old => old.map((t, j) => j === i ? {...t, minutes: e.target.value} : t))}/></label>
    </div>
    {attempted && invalid[i] && <p className="cardio-error" role="alert">{DURATION_MESSAGE}</p>}
    <dl className="cardio-stats"><div><dt>Distancia</dt><dd>{entry.distance_km === null ? NO_RECORD : formatKm(entry.distance_km)}</dd></div><div><dt>Pulsaciones medias</dt><dd>{entry.avg_hr === null ? NO_RECORD : entry.avg_hr + ' ppm'}</dd></div></dl>
   </fieldset>)}
  <div className="cardio-actions">
   <button type="button" className="cardio-save" disabled={busy || nothing} onClick={() => {setAttempted(true); if (!invalid.some(Boolean)) onSave(durations);}}>Guardar sesión</button>
   <button type="button" disabled={busy} onClick={onBack}>Volver al cronómetro</button>
  </div>
 </section>;
}
export function CardioSaved({result}: {result: CardioFinishResult}) {
 const s = result.summary, name = result.session.name || result.session.routine_name || '';
 return <section className="sessions cardio-saved" aria-label="Cardio guardado"><h2>Cardio guardado</h2>
  {name && <p>{name}</p>}
  <dl className="cardio-stats"><div><dt>Duración</dt><dd>{formatDuration(s.duration_s)}</dd></div><div><dt>Distancia</dt><dd>{s.distance_km === null ? NO_RECORD : formatKm(s.distance_km)}</dd></div><div><dt>Ritmo medio</dt><dd>{formatPace(s.pace_s_per_km) ?? NO_RECORD}</dd></div><div><dt>Récords</dt><dd>Sin récords en cardio</dd></div></dl>
  <div className="cardio-actions"><Link className="cardio-link" href={historyRoute}>Ver en Historial</Link><Link className="cardio-link" href="/app/entreno">Volver a Entreno</Link></div>
 </section>;
}
