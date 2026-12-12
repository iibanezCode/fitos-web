'use client';
import { useState } from 'react';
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
  return <section className="community-card" aria-labelledby="blocked-title">
    <h2 id="blocked-title">Miembros bloqueados</h2>
    {error && <p className="community-field-error" role="alert">{error}</p>}
    {items.length === 0 ? <p className="community-muted">No has bloqueado a nadie.</p> : <>
      <ul className="community-list">{items.map(b => <li key={b.handle}>
        <div><strong className="community-handle" title={'@' + b.handle}>@{b.handle}</strong><span>Bloqueado el {shortDate(b.created_at, timeZone)}</span></div>
        <button type="button" className="secondary" aria-label={`Desbloquear a @${b.handle}`} disabled={busy === b.handle} onClick={() => void unblock(b.handle)}>Desbloquear</button>
      </li>)}</ul>
      <p className="community-muted">Desbloquear a alguien no restablece la amistad.</p></>}
  </section>;
}
