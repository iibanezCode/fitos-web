'use client';
import { useRef, useState } from 'react';
import { Ellipsis, Users } from 'lucide-react';
import { community, CommunityError, type Friend } from './api';
import { friendMessage } from './messages';
import { BlockSheet } from './BlockSheet';
import { ReportSheet } from './ReportSheet';
import { Avatar, Button, Card, ConfirmDialog, IconButton, EmptyState } from '../ui';

function line(f: Friend) {
  const p = f.profile;
  const parts: string[] = [];
  if (p.streak_weeks !== undefined) parts.push(`${p.streak_weeks} ${p.streak_weeks === 1 ? 'semana' : 'semanas'}`);
  if (p.sessions_this_week !== undefined) parts.push(`${p.sessions_this_week} ${p.sessions_this_week === 1 ? 'sesión' : 'sesiones'} esta semana`);
  return parts.length ? parts.join(' · ') : 'No comparte datos';
}

// The friend rows stay community list items (li.community-friend with its grid and action group),
// read by the pinned COM tests; they are built from shared parts (finding
// fitos-web-T12-F604da05b2a8d4bbdb31fdfa28eeef121, item c).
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
  return <Card as="section" aria-labelledby="friends-title">
    <h2 id="friends-title">Amigos</h2>
    {friends.length === 0
      ? <EmptyState icon={Users} title="Aún no tienes amigos">Cuando alguien acepte tu solicitud aparecerá aquí.</EmptyState>
      : <><p className="community-muted">Ordenados por nombre de usuario. Solo ves lo que cada amigo decide compartir.</p>
        <ul className="community-list">{friends.map(f => <li key={f.handle} className="community-friend">
          <span className="community-avatar" aria-hidden="true"><Avatar name={f.profile.display_name ?? f.handle} initials={f.profile.initials ?? f.handle.charAt(0).toUpperCase()} /></span>
          <div>{f.profile.display_name ? <><strong>{f.profile.display_name}</strong><span className="community-handle" title={'@' + f.handle}>@{f.handle}</span></> : <strong className="community-handle" title={'@' + f.handle}>@{f.handle}</strong>}<span>{line(f)}</span></div>
          <span className="community-more"><IconButton variant="quiet" label={`Más acciones de @${f.handle}`} icon={<Ellipsis />} aria-expanded={open === f.handle} onClick={() => setOpen(open === f.handle ? null : f.handle)} /></span>
          {open === f.handle && <div className="community-friend-actions" role="group" aria-label={`Acciones de @${f.handle}`}>
            <Button variant="danger" aria-label={`Quitar amigo @${f.handle}`} onClick={e => { opener.current = e.currentTarget; setAsking(f.handle); setError(null); }}>Quitar amigo</Button>
            <Button variant="danger" aria-label={`Bloquear @${f.handle}`} onClick={e => { opener.current = e.currentTarget; setBlocking(f.handle); }}>Bloquear</Button>
            <Button aria-label={`Reportar @${f.handle}`} onClick={e => { opener.current = e.currentTarget; setReporting(f.handle); }}>Reportar</Button>
          </div>}
        </li>)}</ul></>}
    {asking && <ConfirmDialog title={`Quitar a @${asking}`} confirmLabel="Quitar amigo" busy={busy} error={error} opener={opener.current} onConfirm={() => void remove(asking)} onCancel={() => setAsking(null)}>
      Dejaréis de ser amigos los dos al instante. @{asking} no recibirá ningún aviso.
    </ConfirmDialog>}
    {blocking && <BlockSheet handle={blocking} opener={opener.current} onClose={() => setBlocking(null)} onBlocked={() => { setBlocking(null); setOpen(null); onChanged(); }} />}
    {reporting && <ReportSheet handle={reporting} opener={opener.current} onClose={() => setReporting(null)} />}
  </Card>;
}
