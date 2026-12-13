'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Mark } from '../shell/Logo';
import { auth } from '../auth/api';
import { Avatar, Button, ButtonLink, Callout, Card } from '../ui';
import { community, CommunityError, type PublicProfile as Data } from './api';
import { addMessage } from './messages';
import { BlockSheet } from './BlockSheet';
import { ProfileFigures } from './ProfileFigures';
import { ReportSheet } from './ReportSheet';
import './community.css';

type State = { status: 'loading' } | { status: 'missing' } | { status: 'busy' } | { status: 'error' } | { status: 'ready'; profile: Data; signedIn: boolean };

export function PublicProfile({ handle }: { handle: string }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [sheet, setSheet] = useState<'block' | 'report' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const load = useCallback(() => {
    let live = true;
    setState({ status: 'loading' }); setSheet(null);
    community.profileOf(handle).then(async profile => {
      const signedIn = await auth.me().then(() => true, () => false);
      if (live) setState({ status: 'ready', profile, signedIn });
    }, e => {
      if (!live) return;
      if (e instanceof CommunityError && e.code === 'rate_limited') setState({ status: 'busy' });
      else if (e instanceof CommunityError && e.status >= 400 && e.status < 500 && e.status !== 429) setState({ status: 'missing' });
      else setState({ status: 'error' });
    });
    return () => { live = false; };
  }, [handle]);
  useEffect(() => load(), [load]);

  async function addFriend() {
    if (busy) return;
    setBusy(true); setError(null); setNotice(null);
    try { await community.sendRequest(handle); setNotice(`Solicitud enviada a @${handle}`); }
    catch (e) { setError(addMessage(e)); }
    setBusy(false);
  }
  const p = state.status === 'ready' ? state.profile : null;
  // Whole-page states: the page has nothing else, so their one action is primary (T04 finding).
  return <div className="community-screen community-public">
    <header className="community-public-header"><Mark />{!(state.status === 'ready' && state.signedIn) && <ButtonLink href="/login" variant="tertiary">Entrar</ButtonLink>}</header>
    <main>
      {state.status === 'loading' && <div role="status" aria-label="Cargando el perfil"><p className="community-muted">Cargando el perfil público y los datos que su dueño ha decidido compartir. Un momento, por favor.</p><Card><div className="community-skeleton tall" /><div className="community-skeleton" /></Card></div>}
      {state.status === 'missing' && <Card as="section"><h1>Este perfil no está disponible</h1><p>No hemos encontrado este perfil. Puede que no exista, que ya no sea visible o que el enlace haya cambiado.</p><div className="community-actions"><ButtonLink href="/app/hoy" variant="primary">Volver al inicio</ButtonLink></div></Card>}
      {state.status === 'busy' && <div role="alert"><Card as="section"><h1>Demasiadas visitas</h1><p>Has hecho demasiadas peticiones seguidas. Espera un minuto y vuelve a intentarlo.</p><div className="community-actions"><Button variant="primary" onClick={load}>Reintentar</Button></div></Card></div>}
      {state.status === 'error' && <div role="alert"><Card as="section"><h1>No se ha podido cargar el perfil</h1><p>Hubo un problema de conexión. Inténtalo de nuevo.</p><div className="community-actions"><Button variant="primary" onClick={load}>Reintentar</Button></div></Card></div>}
      {p && state.status === 'ready' && <>
        <Card as="section">
          <div className="community-identity">{p.initials && <span className="community-avatar" aria-hidden="true"><Avatar name={p.display_name ?? p.handle} initials={p.initials} size="lg" /></span>}<div><h1>{p.display_name ?? '@' + p.handle}</h1><p className="community-muted">@{p.handle}</p></div></div>
          {p.bio && <p>{p.bio}</p>}
          <ProfileFigures streak={p.streak_weeks} sessions={p.sessions_this_week} />
          {p.display_name && <p className="community-muted">Solo se muestra lo que {p.display_name} ha decidido compartir.</p>}
        </Card>
        {!state.signedIn && <Callout title="Inicia sesión para enviarle una solicitud de amistad, reportar o bloquear." actions={<ButtonLink href="/login" variant="primary">Iniciar sesión</ButtonLink>} />}
        {state.signedIn && p.relation !== 'self' && <>
          <div className="community-live" role="status">{notice && <Callout title={notice} />}</div>
          {error && <Callout tone="error" alert title={error} />}
          <div className="community-actions">
            {p.relation === 'none' && <Button variant="primary" busy={busy} onClick={() => void addFriend()}>Añadir amigo</Button>}
            <Button onClick={e => { opener.current = e.currentTarget; setSheet('report'); }}>Reportar</Button>
            <Button variant="danger" onClick={e => { opener.current = e.currentTarget; setSheet('block'); }}>Bloquear</Button>
          </div>
        </>}
        {state.signedIn && p.relation !== 'self' && sheet === 'block' && <BlockSheet handle={p.handle} opener={opener.current} onClose={() => setSheet(null)} onBlocked={load} />}
        {state.signedIn && p.relation !== 'self' && sheet === 'report' && <ReportSheet handle={p.handle} opener={opener.current} onClose={() => setSheet(null)} />}
      </>}
    </main>
  </div>;
}
