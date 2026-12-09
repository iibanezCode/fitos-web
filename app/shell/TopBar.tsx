import Link from "next/link";
import { Sparkles } from "lucide-react";
import { titleForPath } from "./destinations";

export function TopBar({ pathname, focused }: { pathname: string; focused: boolean }) {
  return <header className={focused ? "top-bar focused-top-bar" : "top-bar"}><span>{titleForPath(pathname)}</span><div className="top-bar-actions"><Link className="assistant-entry" href="/app/asistente" aria-label="Asistente" aria-current={pathname === '/app/asistente' ? 'page' : undefined}><Sparkles size={18} aria-hidden="true" />Asistente</Link><Link className="profile-entry" href="/app/ajustes" aria-label="Perfil y ajustes">○</Link></div></header>;
}
