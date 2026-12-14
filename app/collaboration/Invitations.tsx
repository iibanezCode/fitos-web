'use client';
import { useState } from 'react';
import { Badge, Button, Callout, Card, ListRow } from '../ui';
import { collaboration, type Invitation, type InvitationStatus } from './api';
import { expiry, scopeNames, STATUS_LABEL } from './format';

const TONE: Record<InvitationStatus, 'caution' | 'positive' | 'neutral'> = { pending: 'caution', accepted: 'positive', declined: 'neutral', revoked: 'neutral', expired: 'neutral' };

export function Invitations({ items, timeZone, onChanged }: { items: Invitation[]; timeZone?: string; onChanged: (invitation: Invitation) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  async function revoke(item: Invitation) {
    if (busy) return;
    setBusy(item.id); setError('');
    try { onChanged(await collaboration.revokeInvitation(item.id)); }
    catch { setError('No se ha podido retirar la invitación. No se ha cambiado nada. Inténtalo de nuevo.'); }
    setBusy(null);
  }
  return (
    <Card as="section" aria-labelledby="collab-invitations-title">
      <h2 id="collab-invitations-title">Invitaciones</h2>
      {error && <Callout tone="error" alert title={error} />}
      {items.length === 0 ? <p className="collab-muted">Aún no has invitado a nadie. Cuando invites a un profesional, verás aquí el estado de la invitación.</p> : (
        <ul className="collab-list">{items.map((item) => (
          <ListRow key={item.id} title={<strong className="collab-wrap">{item.email}</strong>} detail={`${expiry(item.status, item.expires_at, timeZone)} · ${scopeNames(item.scopes)}`} value={<Badge tone={TONE[item.status]}>{STATUS_LABEL[item.status]}</Badge>}
            action={item.status === 'pending' ? <Button aria-label={`Retirar invitación a ${item.email}`} disabled={busy === item.id} onClick={() => void revoke(item)}>Retirar invitación</Button> : undefined} />
        ))}</ul>
      )}
    </Card>
  );
}
