import Link from "next/link";
import { titleForPath } from "./destinations";

export function TopBar({ pathname, focused }: { pathname: string; focused: boolean }) {
  return <header className={focused ? "top-bar focused-top-bar" : "top-bar"}><span>{titleForPath(pathname)}</span><Link href="/app/ajustes" aria-label="Perfil y ajustes">○</Link></header>;
}
