import Link from "next/link";
import { destinations, tabForPath, type Tab } from "./destinations";
import { TabLink } from "./TabLink";

export function Rail({ pathname, navigate }: { pathname: string; navigate: (tab: Tab) => void }) {
  return <aside className="rail"><div className="wordmark">F</div><nav aria-label="Navegación compacta">
    {destinations.map((tab) => <TabLink key={tab.id} id={tab.id} navigate={navigate} label={tab.label} title={tab.label} active={tabForPath(pathname)?.id === tab.id}><tab.icon aria-hidden="true" size={20} strokeWidth={1.5} /><span className="rail-label">{tab.label}</span></TabLink>)}
  </nav><Link className="account" href="/app/ajustes" aria-label="Perfil y ajustes" title="Ajustes">○</Link></aside>;
}
