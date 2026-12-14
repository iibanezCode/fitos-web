'use client';
import { useCallback, useEffect, useState } from 'react';
import { useProfile } from '../account/ProfileProvider';
import { Button, Callout, PageHeader, Skeleton } from '../ui';
import { Audit } from './Audit';
import { collaboration, type AuditEvent, type Invitation, type Relation } from './api';
import { InviteForm } from './InviteForm';
import { Invitations } from './Invitations';
import { Relations } from './Relations';
import { shortDate } from './format';
import './collaboration.css';

type Loaded = { invitations: Invitation[]; relations: Relation[]; events: AuditEvent[]; next: string | null };

export function Collaboration() {
  const { profile } = useProfile();
  const timeZone = profile?.timezone;
  const [data, setData] = useState<Loaded | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'off' | 'error'>('loading');
  const [notice, setNotice] = useState('');
  const [more, setMore] = useState(false);
  const load = useCallback(async () => {
    setState('loading');
    try {
      const [invitations, relations, page] = await Promise.all([collaboration.invitations(), collaboration.relations(), collaboration.audit()]);
      setData({ invitations, relations, events: page.items, next: page.next });
      setState('ready');
    } catch (e) { setState((e as { status?: number }).status === 404 ? 'off' : 'error'); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function refreshAudit() {
    try { const page = await collaboration.audit(); setData((d) => d && { ...d, events: page.items, next: page.next }); } catch { /* the list keeps its last events */ }
  }
  async function loadMore() {
    if (!data?.next || more) return;
    setMore(true);
    try { const page = await collaboration.audit(data.next); setData((d) => d && { ...d, events: [...d.events, ...page.items], next: page.next }); } catch { setNotice('No se han podido cargar más accesos. Inténtalo de nuevo.'); }
    setMore(false);
  }
  const replace = <T extends { id: string }>(items: T[], item: T) => items.map((x) => (x.id === item.id ? item : x));
  return (
    <section className="account-section collab">
      <PageHeader title="Colaboración profesional" />
      {state === 'loading' && <Skeleton variant="lines" label="Cargando la colaboración" />}
      {state === 'off' && <Callout tone="info" title="Esta sección no está disponible." />}
      {state === 'error' && <Callout tone="error" alert title="No se ha podido cargar la colaboración" actions={<Button onClick={() => void load()}>Reintentar</Button>}>Hubo un problema de conexión. No se ha cambiado nada. Inténtalo de nuevo.</Callout>}
      <div role="status" aria-live="polite">{notice && <Callout tone="info" title={notice} />}</div>
      {state === 'ready' && data && <>
        <InviteForm onInvited={(invitation) => { setData({ ...data, invitations: [invitation, ...data.invitations] }); setNotice(`Invitación enviada a ${invitation.email}. Caduca el ${shortDate(invitation.expires_at, timeZone)}.`); void refreshAudit(); }} />
        <Invitations items={data.invitations} timeZone={timeZone} onChanged={(invitation) => { setData({ ...data, invitations: replace(data.invitations, invitation) }); setNotice(`Invitación a ${invitation.email} retirada.`); void refreshAudit(); }} />
        <Relations items={data.relations} timeZone={timeZone} onChanged={(relation, message) => { setData({ ...data, relations: replace(data.relations, relation) }); setNotice(message ?? ''); void refreshAudit(); }} />
        <Audit items={data.events} timeZone={timeZone} more={data.next !== null} loading={more} onMore={() => void loadMore()} />
      </>}
    </section>
  );
}
