'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Mark } from '../shell/Logo';
import { auth } from '../auth/api';
import { community, CommunityError, type PublicProfile as Data } from './api';
import { addMessage } from './messages';
import { BlockSheet } from './BlockSheet';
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
  return <div className="community-screen community-public">
    <header className="community-public-header"><Mark />{!(state.status === 'ready' && state.signedIn) && <a href="/login">Entrar</a>}</header>
    <main>
      {state.status === 'loading' && <div role="status" aria-label="Cargando el perfil"><p className="community-muted">Cargando el perfil público y los datos que su dueño ha decidido compartir. Un momento, por favor.</p><div className="community-card"><div className="community-skeleton tall" /><div className="community-skeleton" /></div></div>}
      {state.status === 'missing' && <section className="community-card"><h1>Este perfil no está disponible</h1><p>No hemos encontrado este perfil. Puede que no exista, que ya no sea visible o que el enlace haya cambiado.</p><a className="community-button" href="/app/hoy">Volver al inicio</a></section>}
      {state.status === 'busy' && <section className="community-card" role="alert"><h1>Demasiadas visitas</h1><p>Has hecho demasiadas peticiones seguidas. Espera un minuto y vuelve a intentarlo.</p><button type="button" onClick={load}>Reintentar</button></section>}
      {state.status === 'error' && <section className="community-card" role="alert"><h1>No se ha podido cargar el perfil</h1><p>Hubo un problema de conexión. Inténtalo de nuevo.</p><button type="button" onClick={load}>Reintentar</button></section>}
      {p && state.status === 'ready' && <>
        <section className="community-card">
          <div className="community-row">{p.initials && <span className="community-avatar big" aria-hidden="true">{p.initials}</span>}<div><h1>{p.display_name ?? '@' + p.handle}</h1><p className="community-muted">@{p.handle}</p></div></div>
          {p.bio && <p>{p.bio}</p>}
          {(p.streak_weeks !== undefined || p.sessions_this_week !== undefined) && <ul className="community-list">
            {p.streak_weeks !== undefined && <li><div><strong>{p.streak_weeks} {p.streak_weeks === 1 ? 'semana' : 'semanas'} de racha</strong><span>Racha de entrenamiento</span></div></li>}
            {p.sessions_this_week !== undefined && <li><div><strong>{p.sessions_this_week} {p.sessions_this_week === 1 ? 'sesión' : 'sesiones'} esta semana</strong><span>Completadas esta semana</span></div></li>}
          </ul>}
          {p.display_name && <p className="community-muted">Solo se muestra lo que {p.display_name} ha decidido compartir.</p>}
        </section>
        {!state.signedIn && <section className="community-card community-sunken"><p>Inicia sesión para enviarle una solicitud de amistad, reportar o bloquear.</p><a className="community-button" href="/login">Iniciar sesión</a></section>}
        {state.signedIn && p.relation !== 'self' && <section className="community-card community-sunken">
          {notice && <p className="community-notice" role="status">{notice}</p>}
          {error && <p className="community-field-error" role="alert">{error}</p>}
          <div className="community-actions">
            {p.relation === 'none' && <button type="button" disabled={busy} onClick={() => void addFriend()}>Añadir amigo</button>}
            <button type="button" className="secondary" onClick={e => { opener.current = e.currentTarget; setSheet('report'); }}>Reportar</button>
            <button type="button" className="secondary" onClick={e => { opener.current = e.currentTarget; setSheet('block'); }}>Bloquear</button>
          </div>
        </section>}
        {state.signedIn && p.relation !== 'self' && sheet === 'block' && <BlockSheet handle={p.handle} opener={opener.current} onClose={() => setSheet(null)} onBlocked={load} />}
        {state.signedIn && p.relation !== 'self' && sheet === 'report' && <ReportSheet handle={p.handle} opener={opener.current} onClose={() => setSheet(null)} />}
      </>}
    </main>
  </div>;
}
