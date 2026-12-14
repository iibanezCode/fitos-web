'use client';
import { Button, Card, ListRow } from '../ui';
import type { AuditEvent } from './api';
import { dateTime, eventTitle } from './format';

export function Audit({ items, timeZone, more, loading, onMore }: { items: AuditEvent[]; timeZone?: string; more: boolean; loading: boolean; onMore: () => void }) {
  return (
    <Card as="section" aria-labelledby="collab-audit-title">
      <h2 id="collab-audit-title">Registro de accesos</h2>
      <p className="collab-muted">Quién ha consultado qué y cuándo. Nunca incluye tus valores de salud.</p>
      {items.length === 0 ? <p className="collab-muted">Todavía no hay accesos que mostrar.</p> : <ul className="collab-list">{items.map((event) => <ListRow key={event.id} title={<strong className="collab-wrap">{eventTitle(event)}</strong>} detail={dateTime(event.at, timeZone)} />)}</ul>}
      {more && <Button busy={loading} onClick={onMore}>Cargar más</Button>}
    </Card>
  );
}
