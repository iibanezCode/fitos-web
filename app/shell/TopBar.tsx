import Link from "next/link";
import { Sparkles, Users } from "lucide-react";
import { Bell } from "../community/Bell";
import { titleForPath } from "./destinations";

export function TopBar({ pathname, focused }: { pathname: string; focused: boolean }) {
  return <header className={focused ? "top-bar focused-top-bar" : "top-bar"}><span>{titleForPath(pathname)}</span><div className="top-bar-actions"><Link className="assistant-entry" href="/app/asistente" aria-label="Asistente" aria-current={pathname === '/app/asistente' ? 'page' : undefined}><Sparkles size={18} aria-hidden="true" /><span className="entry-label">Asistente</span></Link><Link className="assistant-entry community-entry" href="/app/comunidad" aria-label="Comunidad" aria-current={pathname === '/app/comunidad' ? 'page' : undefined}><Users size={18} aria-hidden="true" /><span className="entry-label">Comunidad</span></Link><Bell pathname={pathname} /><Link className="profile-entry" href="/app/ajustes" aria-label="Perfil y ajustes">○</Link></div></header>;
}
