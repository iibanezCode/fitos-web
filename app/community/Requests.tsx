'use client';
import { Users } from 'lucide-react';
import { useState } from 'react';
import { Button, Callout, Card, EmptyState } from '../ui';
import { community, type FriendRequest } from './api';
import { gone, requestMessage, shortDate } from './messages';

// The request rows stay community list items (li.community-request), read by the pinned COM tests;
// they are built from shared buttons (finding fitos-web-T12-F604da05b2a8d4bbdb31fdfa28eeef121, item c).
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
    {error && <Callout tone="error" alert title={error} />}
    <Card as="section" aria-labelledby="incoming-title">
      <h2 id="incoming-title">Solicitudes recibidas</h2>
      {incoming.length === 0 ? <EmptyState icon={Users} title="No tienes solicitudes recibidas." /> : <ul className="community-list">{incoming.map(r => <li key={r.id} className="community-request">
        <div><strong className="community-handle" title={'@' + r.handle}>@{r.handle}</strong><span className="community-date">Recibida el {shortDate(r.created_at, timeZone)}</span></div>
        <Button aria-label={`Aceptar solicitud de @${r.handle}`} disabled={busy === r.id} onClick={() => void run(r.id, () => community.accept(r.id), r.handle)}>Aceptar</Button>
        <Button variant="tertiary" aria-label={`Rechazar solicitud de @${r.handle}`} disabled={busy === r.id} onClick={() => void run(r.id, () => community.decline(r.id))}>Rechazar</Button>
      </li>)}</ul>}
    </Card>
    <Card as="section" aria-labelledby="outgoing-title">
      <h2 id="outgoing-title">Solicitudes enviadas</h2>
      {outgoing.length === 0 ? <EmptyState icon={Users} title="No tienes solicitudes enviadas." /> : <ul className="community-list">{outgoing.map(r => <li key={r.id} className="community-request">
        <div><strong className="community-handle" title={'@' + r.handle}>@{r.handle}</strong><span className="community-date">Enviada el {shortDate(r.created_at, timeZone)}</span></div>
        <Button aria-label={`Cancelar solicitud a @${r.handle}`} disabled={busy === r.id} onClick={() => void run(r.id, () => community.cancel(r.id))}>Cancelar solicitud</Button>
      </li>)}</ul>}
    </Card>
  </>;
}
