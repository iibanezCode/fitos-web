'use client';
import { useEffect, useState } from 'react';
import { Badge, Button, Callout, Card, ConfirmDialog, EmptyState, ListRow, PageHeader, Skeleton } from '../ui';
import { collaboration, type ReceivedInvitation } from '../collaboration/api';
import { SCOPE_LABEL, scopeNames, shortDate, STATUS_LABEL } from '../collaboration/format';
import './professional.css';

type Notice = { tone: 'info' | 'error'; title: string; text?: string };

export function ReceivedInvitations() {
  const [items, setItems] = useState<ReceivedInvitation[] | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [linking, setLinking] = useState<ReceivedInvitation | null>(null);
  async function load() {
    setState('loading');
    try { setItems(await collaboration.received()); setState('ready'); } catch { setState('error'); }
  }
  useEffect(() => { void load(); }, []);
  const set = (id: string, status: ReceivedInvitation['status']) => setItems((list) => list && list.map((i) => (i.id === id ? { ...i, status } : i)));
  async function accept(item: ReceivedInvitation, link = false) {
    if (busy) return;
    setBusy(item.id); setNotice(null);
    try {
      await collaboration.accept(item.id, link);
      set(item.id, 'accepted'); setLinking(null);
      setNotice({ tone: 'info', title: `Has aceptado la invitación de ${item.member_name}. Ya aparece en Clientes.` });
    } catch (e) {
      const { code, status } = e as { code?: string; status?: number };
      if (code === 'client_limit') setNotice({ tone: 'error', title: 'Has alcanzado el límite de clientes', text: 'Tienes 20 clientes activos, que es el máximo. La invitación sigue pendiente: podrás aceptarla cuando finalice una relación.' });
      else if (code === 'email_mismatch') setLinking(item);
      else if (status === 410) { set(item.id, 'expired'); setNotice({ tone: 'error', title: 'La invitación ya no está disponible', text: 'Ha caducado o el miembro la ha retirado. No hay nada más que hacer con ella.' }); }
      else setNotice({ tone: 'error', title: 'No se ha podido aceptar la invitación', text: 'No se ha cambiado nada. Inténtalo de nuevo.' });
    }
    setBusy(null);
  }
  async function decline(item: ReceivedInvitation) {
    if (busy) return;
    setBusy(item.id); setNotice(null);
    try { await collaboration.decline(item.id); set(item.id, 'declined'); setNotice({ tone: 'info', title: `Has rechazado la invitación de ${item.member_name}.` }); }
    catch (e) {
      if ((e as { status?: number }).status === 410) { set(item.id, 'expired'); setNotice({ tone: 'error', title: 'La invitación ya no está disponible', text: 'Ha caducado o el miembro la ha retirado. No hay nada más que hacer con ella.' }); }
      else setNotice({ tone: 'error', title: 'No se ha podido rechazar la invitación', text: 'No se ha cambiado nada. Inténtalo de nuevo.' });
    }
    setBusy(null);
  }
  const pending = (items ?? []).filter((i) => i.status === 'pending');
  const past = (items ?? []).filter((i) => i.status !== 'pending');
  return <section className="pro-section">
    <PageHeader title="Invitaciones" />
    {state === 'loading' && <Skeleton variant="lines" label="Cargando invitaciones" />}
    {state === 'error' && <Callout tone="error" alert title="No se han podido cargar las invitaciones" actions={<Button onClick={() => void load()}>Reintentar</Button>}>Hubo un problema de conexión. No se ha cambiado nada. Inténtalo de nuevo.</Callout>}
    <div role="status" aria-live="polite">{notice?.tone === 'info' && <Callout tone="info" title={notice.title} />}</div>
    {notice?.tone === 'error' && <Callout tone="error" alert title={notice.title}>{notice.text}</Callout>}
    {state === 'ready' && items && (items.length === 0 ? <Card as="section"><EmptyState level={2} title="No tienes invitaciones">Cuando un miembro te invite, la verás aquí con su nombre y lo que quiere compartir. Las invitaciones duran 7 días.</EmptyState></Card> : <>
      {pending.length > 0 && <Card as="section" aria-labelledby="pro-pending-title"><h2 id="pro-pending-title">Pendientes</h2><ul className="pro-list">{pending.map((item) => (
        <ListRow key={item.id} title={<strong className="pro-wrap">{item.member_name} te invita a ver: {scopeNames(item.scopes)}</strong>} detail={`Caduca el ${shortDate(item.expires_at)}`}
          value={<span className="pro-chips">{item.scopes.map((s) => <Badge key={s} tone="neutral">{SCOPE_LABEL[s]}</Badge>)}</span>}
          action={<span className="pro-actions"><Button variant="primary" aria-label={`Aceptar la invitación de ${item.member_name}`} disabled={busy === item.id} onClick={() => void accept(item)}>Aceptar</Button><Button aria-label={`Rechazar la invitación de ${item.member_name}`} disabled={busy === item.id} onClick={() => void decline(item)}>Rechazar</Button></span>} />
      ))}</ul></Card>}
      {past.length > 0 && <Card as="section" aria-labelledby="pro-past-title"><h2 id="pro-past-title">Anteriores</h2><ul className="pro-list">{past.map((item) => (
        <ListRow key={item.id} title={<strong className="pro-wrap">{item.member_name}</strong>} detail={`${item.status === 'expired' ? 'Caducó' : 'Vencía'} el ${shortDate(item.expires_at)} · ${scopeNames(item.scopes)}`} value={<Badge tone={item.status === 'accepted' ? 'positive' : 'neutral'}>{STATUS_LABEL[item.status]}</Badge>} />
      ))}</ul></Card>}
    </>)}
    {linking && <ConfirmDialog title="Esta invitación es para otro correo" tone="primary" confirmLabel="Vincular y aceptar" busy={busy === linking.id} onConfirm={() => void accept(linking, true)} onCancel={() => setLinking(null)}>La invitación se envió a una dirección distinta de la de tu cuenta. Si aceptas, vincularás esta cuenta a la invitación y quedará registrado.</ConfirmDialog>}
  </section>;
}
