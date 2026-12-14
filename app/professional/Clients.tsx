'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Badge, ButtonLink, Button, Callout, Card, EmptyState, Field, ListRow, PageHeader, Skeleton } from '../ui';
import { collaboration, type ProClient, type ProClients } from '../collaboration/api';
import { clientsMessage, SCOPE_LABEL, shortDate } from '../collaboration/format';
import './professional.css';

type Loaded = { active: ProClients; ended: ProClients };

export function Clients() {
  const [q, setQ] = useState('');
  const [data, setData] = useState<Loaded | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const generation = useRef(0);
  const hasData = useRef(false);
  const load = useCallback(async (query: string) => {
    const id = ++generation.current;
    try {
      const [active, ended] = await Promise.all([collaboration.clients('active', query.trim()), collaboration.clients('ended', query.trim())]);
      if (id !== generation.current) return;
      hasData.current = true; setMessage('');
      setData({ active, ended }); setState('ready');
    } catch (e) {
      if (id !== generation.current) return;
      // The previous list stays visible when only the search failed.
      if (hasData.current) setMessage('La búsqueda por nombre no ha respondido. La lista anterior sigue visible.');
      else { setMessage(clientsMessage((e as { code?: string }).code ?? '')); setState('error'); }
    }
  }, []);
  useEffect(() => { void load(q); }, [load, q]);
  const searching = q.trim() !== '';
  const limit = data?.active.limit ?? 20;
  const full = !!data && data.active.active_count >= limit;
  const none = !!data && !searching && data.active.items.length === 0 && data.ended.items.length === 0 && data.active.active_count === 0;
  return <section className="pro-section">
    <PageHeader title="Clientes" />
    {state === 'loading' && <Skeleton variant="lines" label="Cargando clientes" />}
    {state === 'error' && <Callout tone="error" alert title="No se han podido cargar tus clientes" actions={<Button onClick={() => { setState('loading'); void load(q); }}>Reintentar</Button>}>{message}</Callout>}
    {state === 'ready' && data && <>
      {message && <Callout tone="error" alert title="No se ha podido buscar" actions={<Button onClick={() => { setMessage(''); void load(q); }}>Reintentar</Button>}>{message}</Callout>}
      {none ? <Card as="section"><EmptyState level={2} title="Aún no tienes clientes" action={<ButtonLink href="/pro/invitaciones">Ver invitaciones</ButtonLink>}>Tus clientes llegan a través de las invitaciones que te envían los miembros. Cuando alguien te invite y aceptes, aparecerá aquí con lo que ha decidido compartir contigo.</EmptyState></Card> : <>
        <Field type="search" label="Buscar por nombre" placeholder="Nombre del cliente" value={q} onChange={(e) => setQ(e.target.value)} />
        <Card as="section" aria-labelledby="pro-active-title">
          <h2 id="pro-active-title">Clientes activos</h2>
          <p className="pro-muted">{data.active.active_count} de {limit} clientes</p>
          {data.active.items.length === 0 ? <p className="pro-muted">{searching ? `Ningún cliente activo coincide con «${q.trim()}».` : 'Ahora mismo no tienes clientes activos.'}</p> : <ul className="pro-list">{data.active.items.map((c) => <Row key={c.id} client={c} />)}</ul>}
        </Card>
        {(data.ended.items.length > 0 || !searching) && <Card as="section" aria-labelledby="pro-ended-title">
          <h2 id="pro-ended-title">Clientes finalizados</h2>
          <p className="pro-muted">De las relaciones finalizadas solo se muestra el nombre y la fecha de fin. No se conserva ningún dato de salud.</p>
          {data.ended.items.length === 0 ? <p className="pro-muted">Aún no tienes relaciones finalizadas.</p> : <ul className="pro-list">{data.ended.items.map((c) => <ListRow key={c.id} title={<strong className="pro-wrap">{c.name}</strong>} detail={c.ended_at ? `Relación finalizada el ${shortDate(c.ended_at)}` : 'Relación finalizada'} />)}</ul>}
        </Card>}
        {full && <Card as="section" variant="flat" aria-labelledby="pro-limit-title"><h2 id="pro-limit-title">Límite de clientes alcanzado</h2><p>Has llegado al límite de {limit} clientes activos. Para aceptar otra invitación, una relación activa tiene que finalizar antes. La invitación seguirá pendiente.</p></Card>}
      </>}
    </>}
  </section>;
}

function Row({ client }: { client: ProClient }) {
  return <ListRow href={`/pro/clientes/${encodeURIComponent(client.id)}`} title={<strong className="pro-wrap">{client.name}</strong>} detail={`Cliente desde ${shortDate(client.started_at)}`}
    value={<span className="pro-chips">{client.scopes.map((s) => <Badge key={s} tone="neutral">{SCOPE_LABEL[s]}</Badge>)}</span>} />;
}
