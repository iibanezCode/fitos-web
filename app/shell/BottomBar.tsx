import { destinations, tabForPath, type Tab } from "./destinations";
import { TabLink } from "./TabLink";

export function BottomBar({ pathname, navigate }: { pathname: string; navigate: (tab: Tab) => void }) {
  return <nav className="bottom-bar" aria-label="Navegación inferior">
    {destinations.map((tab) => <TabLink key={tab.id} id={tab.id} navigate={navigate} active={tabForPath(pathname)?.id === tab.id}><tab.icon aria-hidden="true" size={20} strokeWidth={1.5} /><span>{tab.label}</span></TabLink>)}
  </nav>;
}
