import { destinations, tabForPath, type Tab } from "./destinations";
import { Lockup } from "./Logo";
import { TabLink } from "./TabLink";

export function Sidebar({ pathname, navigate }: { pathname: string; navigate: (tab: Tab) => void }) {
  return <aside className="sidebar"><Lockup /><nav aria-label="Navegación lateral">
    {destinations.map((tab) => <TabLink key={tab.id} id={tab.id} navigate={navigate} active={tabForPath(pathname)?.id === tab.id}><tab.icon aria-hidden="true" size={20} strokeWidth={1.5} />{tab.label}</TabLink>)}
  </nav></aside>;
}
