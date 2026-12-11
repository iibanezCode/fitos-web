'use client';
import { useEffect, useRef, useState } from 'react';
import { community, CommunityError, type Friend } from './api';
import { friendMessage } from './messages';
import { BlockSheet } from './BlockSheet';
import { ReportSheet } from './ReportSheet';

function line(f: Friend) {
  const p = f.profile;
  const parts: string[] = [];
  if (p.streak_weeks !== undefined) parts.push(`${p.streak_weeks} ${p.streak_weeks === 1 ? 'semana' : 'semanas'}`);
  if (p.sessions_this_week !== undefined) parts.push(`${p.sessions_this_week} ${p.sessions_this_week === 1 ? 'sesión' : 'sesiones'} esta semana`);
  return parts.length ? parts.join(' · ') : 'No comparte datos';
}

export function Friends({ friends, onChanged }: { friends: Friend[]; onChanged: () => void }) {
  const [blocking, setBlocking] = useState<string | null>(null);
  const [reporting, setReporting] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => { if (asking) sheet.current?.focus(); }, [asking]);
  async function remove(handle: string) {
    if (busy) return;
    setBusy(true); setError(null);
    try { await community.removeFriend(handle); setAsking(null); setOpen(null); onChanged(); }
    catch (e) {
      if (e instanceof CommunityError && e.status === 404) { setAsking(null); setOpen(null); onChanged(); }
      else setError(friendMessage(e));
    }
    setBusy(false);
  }
  return <section className="community-card" aria-labelledby="friends-title">
    <h2 id="friends-title">Amigos</h2>
    {friends.length === 0
      ? <><p><strong>Aún no tienes amigos</strong></p><p className="community-muted">Cuando alguien acepte tu solicitud aparecerá aquí.</p></>
      : <><p className="community-muted">Ordenados por nombre de usuario. Solo ves lo que cada amigo decide compartir.</p>
        <ul className="community-list">{friends.map(f => <li key={f.handle}>
          <span className="community-avatar" aria-hidden="true">{f.profile.initials ?? f.handle.charAt(0).toUpperCase()}</span>
          <div><strong>{f.profile.display_name ?? '@' + f.handle}</strong><span>@{f.handle} · {line(f)}</span></div>
          <button type="button" className="secondary" aria-label={`Más acciones de @${f.handle}`} aria-expanded={open === f.handle} onClick={() => setOpen(open === f.handle ? null : f.handle)}>Más</button>
          {open === f.handle && <>
            <button type="button" className="secondary" aria-label={`Quitar amigo @${f.handle}`} onClick={() => { setAsking(f.handle); setError(null); }}>Quitar amigo</button>
            <button type="button" className="secondary" aria-label={`Bloquear @${f.handle}`} onClick={() => setBlocking(f.handle)}>Bloquear</button>
            <button type="button" className="secondary" aria-label={`Reportar @${f.handle}`} onClick={() => setReporting(f.handle)}>Reportar</button>
          </>}
        </li>)}</ul></>}
    {asking && <div className="community-sheet" role="dialog" aria-modal="true" aria-label={`Quitar a @${asking}`} tabIndex={-1} ref={sheet} onKeyDown={e => { if (e.key === 'Escape' && !busy) setAsking(null); }}>
      <h3>Quitar a @{asking}</h3>
      <p>Dejaréis de ser amigos los dos al instante. @{asking} no recibirá ningún aviso.</p>
      {error && <p className="community-field-error" role="alert">{error}</p>}
      <div className="community-actions"><button type="button" className="danger" disabled={busy} onClick={() => void remove(asking)}>Quitar amigo</button><button type="button" className="secondary" disabled={busy} onClick={() => setAsking(null)}>Cancelar</button></div>
    </div>}
    {blocking && <BlockSheet handle={blocking} onClose={() => setBlocking(null)} onBlocked={() => { setBlocking(null); setOpen(null); onChanged(); }} />}
    {reporting && <ReportSheet handle={reporting} onClose={() => setReporting(null)} />}
  </section>;
}
