'use client';
import { useRef, useState } from 'react';
import { community, CommunityError, type Friend } from './api';
import { friendMessage } from './messages';
import { BlockSheet } from './BlockSheet';
import { ReportSheet } from './ReportSheet';
import { Sheet } from './Sheet';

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
  const opener = useRef<HTMLElement | null>(null);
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
        <ul className="community-list">{friends.map(f => <li key={f.handle} className="community-friend">
          <span className="community-avatar" aria-hidden="true">{f.profile.initials ?? f.handle.charAt(0).toUpperCase()}</span>
          <div>{f.profile.display_name ? <><strong>{f.profile.display_name}</strong><span className="community-handle" title={'@' + f.handle}>@{f.handle}</span></> : <strong className="community-handle" title={'@' + f.handle}>@{f.handle}</strong>}<span>{line(f)}</span></div>
          <button type="button" className="secondary community-more" aria-label={`Más acciones de @${f.handle}`} aria-expanded={open === f.handle} onClick={() => setOpen(open === f.handle ? null : f.handle)}><span aria-hidden="true">⋯</span></button>
          {open === f.handle && <div className="community-friend-actions" role="group" aria-label={`Acciones de @${f.handle}`}>
            <button type="button" className="secondary" aria-label={`Quitar amigo @${f.handle}`} onClick={e => { opener.current = e.currentTarget; setAsking(f.handle); setError(null); }}>Quitar amigo</button>
            <button type="button" className="secondary" aria-label={`Bloquear @${f.handle}`} onClick={e => { opener.current = e.currentTarget; setBlocking(f.handle); }}>Bloquear</button>
            <button type="button" className="secondary" aria-label={`Reportar @${f.handle}`} onClick={e => { opener.current = e.currentTarget; setReporting(f.handle); }}>Reportar</button>
          </div>}
        </li>)}</ul></>}
    {asking && <Sheet label={`Quitar a @${asking}`} busy={busy} opener={opener.current} onClose={() => setAsking(null)}>
      <h3>Quitar a @{asking}</h3>
      <p>Dejaréis de ser amigos los dos al instante. @{asking} no recibirá ningún aviso.</p>
      {error && <p className="community-field-error" role="alert">{error}</p>}
      <div className="community-actions"><button type="button" className="danger" disabled={busy} onClick={() => void remove(asking)}>Quitar amigo</button><button type="button" className="secondary" data-autofocus disabled={busy} onClick={() => setAsking(null)}>Cancelar</button></div>
    </Sheet>}
    {blocking && <BlockSheet handle={blocking} opener={opener.current} onClose={() => setBlocking(null)} onBlocked={() => { setBlocking(null); setOpen(null); onChanged(); }} />}
    {reporting && <ReportSheet handle={reporting} opener={opener.current} onClose={() => setReporting(null)} />}
  </section>;
}
