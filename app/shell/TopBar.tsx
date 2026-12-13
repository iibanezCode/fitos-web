"use client";

import Link from "next/link";
import { CircleUser, Sparkles, Users } from "lucide-react";
import { useProfile } from "../account/ProfileProvider";
import { Bell } from "../community/Bell";
import { Avatar, IconFace } from "../ui";
import { backForPath } from "./destinations";
import { Mark } from "./Logo";

// The top bar shows no section title (NAV-R01, NAV-048): the screen's own h1 is its title. On the
// left the compact mark (mobile) or the back link; on the right the four controls, each a 44 px
// link whose raised face comes from app/ui.
export function TopBar({ pathname, focused }: { pathname: string; focused: boolean }) {
  const back = backForPath(pathname);
  const name = useProfile().profile?.display_name;
  const className = ["top-bar", focused && "focused-top-bar", back && "has-back"].filter(Boolean).join(" ");
  return <header className={className}>
    {back ? <Link className="back-link" href={back.href} aria-label={`Volver a ${back.label}`}>‹ {back.label}</Link> : <span className="top-bar-mark"><Mark /></span>}
    <div className="top-bar-actions">
      <Link className="assistant-entry" href="/app/asistente" aria-label="Asistente" aria-current={pathname === '/app/asistente' ? 'page' : undefined}><IconFace icon={<Sparkles size={24} aria-hidden="true" />} /><span className="entry-label">Asistente</span></Link>
      <Link className="assistant-entry community-entry" href="/app/comunidad" aria-label="Comunidad" aria-current={pathname === '/app/comunidad' ? 'page' : undefined}><IconFace icon={<Users size={24} aria-hidden="true" />} /><span className="entry-label">Comunidad</span></Link>
      <Bell pathname={pathname} />
      <Link className="profile-entry" href="/app/ajustes" aria-label="Perfil y ajustes" aria-current={pathname === '/app/ajustes' ? 'page' : undefined}>{name ? <Avatar name={name} /> : <IconFace icon={<CircleUser size={24} aria-hidden="true" />} />}</Link>
    </div>
  </header>;
}
