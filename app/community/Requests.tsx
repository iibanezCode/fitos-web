'use client';
import { useState } from 'react';
import { community, type FriendRequest } from './api';
import { gone, requestMessage, shortDate } from './messages';

export function Requests({ incoming, outgoing, timeZone, onChanged }: { incoming: FriendRequest[]; outgoing: FriendRequest[]; timeZone?: string; onChanged: (acceptedHandle?: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  async function run(id: string, action: () => Promise<unknown>, accepted?: string) {
    if (busy) return;
    setBusy(id); setError(null);
    try { await action(); onChanged(accepted); }
    catch (e) { setError(requestMessage(e)); if (gone(e)) onChanged(); }
    setBusy(null);
  }
  return <>
    {error && <p className="community-field-error" role="alert">{error}</p>}
    <section className="community-card" aria-labelledby="incoming-title">
      <h2 id="incoming-title">Solicitudes recibidas</h2>
      {incoming.length === 0 ? <p className="community-muted">No tienes solicitudes recibidas.</p> : <ul className="community-list">{incoming.map(r => <li key={r.id} className="community-request">
        <div><strong className="community-handle" title={'@' + r.handle}>@{r.handle}</strong><span className="community-date">Recibida el {shortDate(r.created_at, timeZone)}</span></div>
        <button type="button" aria-label={`Aceptar solicitud de @${r.handle}`} disabled={busy === r.id} onClick={() => void run(r.id, () => community.accept(r.id), r.handle)}>Aceptar</button>
        <button type="button" className="secondary" aria-label={`Rechazar solicitud de @${r.handle}`} disabled={busy === r.id} onClick={() => void run(r.id, () => community.decline(r.id))}>Rechazar</button>
      </li>)}</ul>}
    </section>
    <section className="community-card" aria-labelledby="outgoing-title">
      <h2 id="outgoing-title">Solicitudes enviadas</h2>
      {outgoing.length === 0 ? <p className="community-muted">No tienes solicitudes enviadas.</p> : <ul className="community-list">{outgoing.map(r => <li key={r.id} className="community-request">
        <div><strong className="community-handle" title={'@' + r.handle}>@{r.handle}</strong><span className="community-date">Enviada el {shortDate(r.created_at, timeZone)}</span></div>
        <button type="button" className="secondary" aria-label={`Cancelar solicitud a @${r.handle}`} disabled={busy === r.id} onClick={() => void run(r.id, () => community.cancel(r.id))}>Cancelar solicitud</button>
      </li>)}</ul>}
    </section>
  </>;
}
