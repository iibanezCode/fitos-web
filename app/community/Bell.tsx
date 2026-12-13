'use client';
import Link from 'next/link';
import { Bell as BellIcon } from 'lucide-react';
import { Badge, IconFace } from '../ui';
import { useUnreadCount } from './UnreadCount';

export function Bell({ pathname }: { pathname: string }) {
  const { count } = useUnreadCount();
  const unread = count ?? 0;
  const label = unread > 0 ? `Notificaciones, ${unread} sin leer` : 'Notificaciones';
  return <Link className="bell-entry" href="/app/notificaciones" aria-label={label} aria-current={pathname === '/app/notificaciones' ? 'page' : undefined}>
    <IconFace icon={<BellIcon size={24} aria-hidden="true" />} />
    {unread > 0 && <span className="bell-badge" aria-hidden="true"><Badge tone="count">{unread > 99 ? '99+' : String(unread)}</Badge></span>}
  </Link>;
}
