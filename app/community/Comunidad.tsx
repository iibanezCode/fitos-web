'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useProfile } from '../account/ProfileProvider';
import { Badge, Button, Callout } from '../ui';
import { community, type Blocked as BlockedItem, type Friend, type OwnProfile, type Requests as RequestLists } from './api';
import { AddFriend } from './AddFriend';
import { Blocked } from './Blocked';
import { Friends } from './Friends';
import { HandleForm } from './HandleForm';
import { Preview } from './Preview';
import { Privacy } from './Privacy';
import { Requests } from './Requests';
import './community.css';

type List<T> = { status: 'loading' | 'ready' | 'error'; data: T };
const CONNECTION = 'Hubo un problema de conexión. No se ha cambiado nada. Inténtalo de nuevo.';

export function Comunidad() {
  const { profile: account } = useProfile();
  const timeZone = account?.timezone;
  const [own, setOwn] = useState<OwnProfile | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [friends, setFriends] = useState<List<Friend[]>>({ status: 'loading', data: [] });
  const [requests, setRequests] = useState<List<RequestLists>>({ status: 'loading', data: { incoming: [], outgoing: [] } });
  const [blocked, setBlocked] = useState<List<BlockedItem[]>>({ status: 'loading', data: [] });
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const generation = useRef(0);

  const loadFriends = useCallback(() => community.friends().then(data => setFriends({ status: 'ready', data }), () => setFriends(f => ({ ...f, status: 'error' }))), []);
  const loadRequests = useCallback(() => community.requests().then(data => setRequests({ status: 'ready', data }), () => setRequests(r => ({ ...r, status: 'error' }))), []);
  const loadBlocked = useCallback(() => community.blocks().then(data => setBlocked({ status: 'ready', data }), () => setBlocked(b => ({ ...b, status: 'error' }))), []);
  const loadAll = useCallback(() => {
    const id = ++generation.current;
    setStatus('loading'); setFriends(f => ({ ...f, status: 'loading' })); setRequests(r => ({ ...r, status: 'loading' }));
    community.profile().then(p => { if (id === generation.current) { setOwn(p); setStatus('ready'); } }, () => { if (id === generation.current) setStatus('error'); });
    void loadFriends(); void loadRequests(); void loadBlocked();
  }, [loadFriends, loadRequests, loadBlocked]);
  useEffect(() => { loadAll(); return () => { generation.current++; }; }, [loadAll]);

  const saved = (next: OwnProfile, message: string) => { setOwn(next); setVersion(v => v + 1); setNotice(message); };
  const refresh = () => { void loadFriends(); void loadRequests(); void loadBlocked(); };
  const failure = (title: string, retry: () => void) => <Callout tone="error" alert level={2} title={title} actions={<Button onClick={retry}>Reintentar</Button>}>{CONNECTION}</Callout>;

  return <section className="community-screen">
    <h1>Comunidad</h1>
    {status === 'loading' && <div role="status" aria-label="Cargando tu perfil"><p className="community-muted">Cargando tu perfil de Comunidad: nombre de usuario, privacidad y vista previa. Un momento, por favor.</p><div className="community-skeleton" /><div className="community-skeleton tall" /></div>}
    {status === 'error' && failure('No se ha podido cargar tu perfil', loadAll)}
    {status === 'ready' && own && <div className="community-grid">
      <div className="community-column">
        <div className="community-live" role="status">{notice && <Callout title={notice} />}</div>
        <HandleForm profile={own} timeZone={timeZone} onSaved={p => saved(p, 'Cambios guardados.')} />
        {own.handle && <p className="community-summary">@{own.handle} <Badge tone={Object.values(own.visibility).every(v => v === 'private') ? 'neutral' : 'positive'}>{Object.values(own.visibility).every(v => v === 'private') ? 'Privado' : 'Compartido'}</Badge></p>}
        <Privacy profile={own} onSaved={p => saved(p, 'Cambios guardados.')} />
        <Preview version={version} enabled={own.handle !== null} />
      </div>
      <div className="community-column">
        <AddFriend onSent={() => void loadRequests()} />
        {friends.status === 'loading' && <p role="status" className="community-muted">Cargando tus amigos…</p>}
        {friends.status === 'error' && failure('No se han podido cargar tus amigos', () => void loadFriends())}
        {friends.status === 'ready' && <Friends friends={friends.data} onChanged={refresh} />}
        {requests.status === 'error' && failure('No se han podido cargar las solicitudes', () => void loadRequests())}
        {requests.status === 'ready' && <Requests incoming={requests.data.incoming} outgoing={requests.data.outgoing} timeZone={timeZone} onChanged={refresh} />}
        {blocked.status === 'error' && failure('No se han podido cargar los miembros bloqueados', () => void loadBlocked())}
        {blocked.status === 'ready' && <Blocked items={blocked.data} timeZone={timeZone} onChanged={refresh} />}
      </div>
    </div>}
  </section>;
}
