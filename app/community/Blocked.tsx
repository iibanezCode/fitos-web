'use client';
import { useState } from 'react';
import { Button, Callout, Card, ListRow } from '../ui';
import { community, CommunityError, type Blocked as Item } from './api';
import { blockMessage, shortDate } from './messages';

export function Blocked({ items, timeZone, onChanged }: { items: Item[]; timeZone?: string; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function unblock(handle: string) {
    if (busy) return;
    setBusy(handle); setError(null);
    try { await community.unblock(handle); onChanged(); }
    catch (e) { if (e instanceof CommunityError && e.status === 404) onChanged(); else setError(blockMessage(e)); }
    setBusy(null);
  }
  return <>
    {error && <Callout tone="error" alert title={error} />}
    <Card as="section" aria-labelledby="blocked-title">
      <h2 id="blocked-title">Miembros bloqueados</h2>
      {items.length === 0 ? <p className="community-muted">No has bloqueado a nadie.</p> : <>
        <ul className="community-list">{items.map(b => <ListRow key={b.handle}
          title={<strong className="community-handle" title={'@' + b.handle}>@{b.handle}</strong>}
          detail={`Bloqueado el ${shortDate(b.created_at, timeZone)}`}
          action={<Button aria-label={`Desbloquear a @${b.handle}`} disabled={busy === b.handle} onClick={() => void unblock(b.handle)}>Desbloquear</Button>} />)}</ul>
        <p className="community-muted">Desbloquear a alguien no restablece la amistad.</p></>}
    </Card>
  </>;
}
