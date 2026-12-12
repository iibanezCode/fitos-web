import Link from "next/link";
import { CircleUser, Sparkles, Users } from "lucide-react";
import { Bell } from "../community/Bell";
import { backForPath, titleForPath } from "./destinations";

export function TopBar({ pathname, focused }: { pathname: string; focused: boolean }) {
  const back = backForPath(pathname);
  const className = ["top-bar", focused && "focused-top-bar", back && "has-back"].filter(Boolean).join(" ");
  return <header className={className}>{back && <Link className="back-link" href={back.href} aria-label={`Volver a ${back.label}`}>‹ {back.label}</Link>}<span>{titleForPath(pathname)}</span><div className="top-bar-actions"><Link className="assistant-entry" href="/app/asistente" aria-label="Asistente" aria-current={pathname === '/app/asistente' ? 'page' : undefined}><Sparkles size={24} aria-hidden="true" /><span className="entry-label">Asistente</span></Link><Link className="assistant-entry community-entry" href="/app/comunidad" aria-label="Comunidad" aria-current={pathname === '/app/comunidad' ? 'page' : undefined}><Users size={24} aria-hidden="true" /><span className="entry-label">Comunidad</span></Link><Bell pathname={pathname} /><Link className="profile-entry" href="/app/ajustes" aria-label="Perfil y ajustes" aria-current={pathname === '/app/ajustes' ? 'page' : undefined}><CircleUser size={24} aria-hidden="true" /></Link></div></header>;
}
