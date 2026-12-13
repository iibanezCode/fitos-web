'use client';
import { Bell } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useProfile } from '../account/ProfileProvider';
import { Badge, Button, Callout, Card, ListRow, PageHeader, Skeleton, EmptyState} from '../ui';
import { notifications, type Notification } from './notifications';
import { useUnreadCount } from './UnreadCount';
import './community.css';

const groupTitle = (group: string) => group === 'social' ? 'Social' : group.charAt(0).toUpperCase() + group.slice(1);
function summary(n: Notification) {
  const handle = typeof n.payload.handle === 'string' ? '@' + n.payload.handle : null;
  if (n.type === 'friend_request_received' && handle) return `${handle} te ha enviado una solicitud de amistad.`;
  if (n.type === 'friend_request_accepted' && handle) return `${handle} ha aceptado tu solicitud de amistad.`;
  return 'Tienes una notificación nueva.';
}
function when(iso: string, timeZone?: string) {
  const date = new Date(iso);
  try {
    const parts = new Intl.DateTimeFormat('es-ES', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
    const get = (type: string) => parts.find(p => p.type === type)?.value ?? '';
    return `${get('day')}/${get('month')}/${get('year')} · ${get('hour')}:${get('minute')}`;
  } catch { return iso; }
}

export function NotificationsPage() {
  const { profile } = useProfile();
  const { sync } = useUnreadCount();
  const [items, setItems] = useState<Notification[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [more, setMore] = useState(false);
  const [markError, setMarkError] = useState(false);
  const [marking, setMarking] = useState(false);
  const [done, setDone] = useState(false);
  const [unread, setUnread] = useState(0);
  const generation = useRef(0);

  const load = useCallback((next: string | null) => {
    const id = ++generation.current;
    if (next) setMore(true); else setStatus('loading');
    notifications.list(next).then(page => {
      if (id !== generation.current) return;
      setItems(current => next ? [...current, ...page.items] : page.items);
      setCursor(page.next_cursor); setUnread(page.unread_count); sync(page.unread_count);
      setStatus('ready'); setMore(false);
    }, () => { if (id === generation.current) { setStatus('error'); setMore(false); } });
  }, [sync]);
  useEffect(() => { load(null); return () => { generation.current++; }; }, [load]);

  async function markAll() {
    if (marking) return;
    setMarking(true); setMarkError(false);
    try {
      const count = await notifications.markAllRead();
      setItems(current => current.map(n => ({ ...n, read: true })));
      setUnread(count); sync(count); setDone(true);
    } catch { setMarkError(true); }
    setMarking(false);
  }

  const groups = items.reduce<Map<string, Notification[]>>((map, n) => map.set(n.group, [...(map.get(n.group) ?? []), n]), new Map());
  return <section className="community-notifications">
    <PageHeader title="Notificaciones" />
    {status === 'loading' && <><p>Cargando tus notificaciones sociales: solicitudes de amistad recibidas y aceptadas. Un momento, por favor.</p><Skeleton variant="list" label="Cargando notificaciones" /></>}
    {status === 'error' && <Callout tone="error" alert level={2} title="No se han podido cargar las notificaciones" actions={<Button onClick={() => load(null)}>Reintentar</Button>}>Hubo un problema de conexión. No se ha cambiado nada. Inténtalo de nuevo.</Callout>}
    {status === 'ready' && items.length === 0 && <Card><EmptyState icon={Bell} title="No tienes notificaciones" level={2}>Aquí verás las solicitudes de amistad que recibas y las que te acepten.</EmptyState></Card>}
    {status === 'ready' && items.length > 0 && <>
      <div className="community-live" role="status">{done && unread === 0 && <Callout title="Todas las notificaciones están marcadas como leídas." />}</div>
      {markError && <Callout tone="error" alert level={2} title="No se ha podido marcar como leída" actions={<Button onClick={() => void markAll()}>Reintentar</Button>}>Las notificaciones siguen sin leer. Puedes volver a intentarlo.</Callout>}
      {[...groups].map(([group, list]) => <Card as="section" key={group} aria-labelledby={'group-' + group}>
        <div className="community-group-head"><h2 id={'group-' + group}>{groupTitle(group)}</h2><span className="community-muted">{list.filter(n => !n.read).length} sin leer</span></div>
        <ul className="community-list">{list.map(n => <ListRow key={n.id} title={summary(n)} detail={when(n.created_at, profile?.timezone)} value={<Badge tone={n.read ? 'neutral' : 'positive'}>{n.read ? 'Leída' : 'Sin leer'}</Badge>} />)}</ul>
      </Card>)}
      <div className="community-actions"><Button variant="primary" disabled={marking || unread === 0} onClick={() => void markAll()}>Marcar todo como leído</Button>{cursor && <Button disabled={more} onClick={() => load(cursor)}>Cargar más</Button>}</div>
    </>}
  </section>;
}
