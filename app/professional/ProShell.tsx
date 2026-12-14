'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CircleUser, FileText, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { Tooltip } from '../ui';
import { Lockup, Mark } from '../shell/Logo';
import '../shell/shell.css';
import './professional.css';

export const proTabs = [
  { id: 'clientes', label: 'Clientes', href: '/pro/clientes', icon: Users },
  { id: 'invitaciones', label: 'Invitaciones', href: '/pro/invitaciones', icon: FileText },
  { id: 'perfil', label: 'Perfil', href: '/pro/perfil', icon: CircleUser },
] as const;
const active = (path: string, href: string) => path === href || path.startsWith(href + '/');

// The professional shell is separate from the member shell: three tabs, no Hoy, Entreno,
// Progreso, Nutrición, Asistente or Comunidad (PRO-R09). It reuses the shell layout classes.
export function ProShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return <div className="shell">
    <aside className="sidebar"><Lockup /><nav aria-label="Navegación profesional lateral">
      {proTabs.map((tab) => <Link key={tab.id} href={tab.href} aria-current={active(pathname, tab.href) ? 'page' : undefined}><tab.icon aria-hidden="true" size={20} strokeWidth={1.5} />{tab.label}</Link>)}
    </nav></aside>
    <aside className="rail"><Mark /><nav aria-label="Navegación profesional compacta">
      {proTabs.map((tab) => <Link key={tab.id} href={tab.href} aria-label={tab.label} aria-current={active(pathname, tab.href) ? 'page' : undefined}><tab.icon aria-hidden="true" size={20} strokeWidth={1.5} /><Tooltip>{tab.label}</Tooltip></Link>)}
    </nav></aside>
    <div className="shell-body">
      <header className="top-bar"><span className="top-bar-mark"><Mark /></span></header>
      <main className="shell-content">{children}</main>
    </div>
    <nav className="bottom-bar" aria-label="Navegación profesional inferior">
      {proTabs.map((tab) => <Link key={tab.id} href={tab.href} aria-current={active(pathname, tab.href) ? 'page' : undefined}><tab.icon aria-hidden="true" size={20} strokeWidth={1.5} /><span>{tab.label}</span></Link>)}
    </nav>
  </div>;
}
