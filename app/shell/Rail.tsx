import { Tooltip } from "../ui";
import { destinations, tabForPath, type Tab } from "./destinations";
import { Mark } from "./Logo";
import { TabLink } from "./TabLink";

export function Rail({ pathname, navigate }: { pathname: string; navigate: (tab: Tab) => void }) {
  return <aside className="rail"><Mark /><nav aria-label="Navegación compacta">
    {destinations.map((tab) => <TabLink key={tab.id} id={tab.id} navigate={navigate} label={tab.label} active={tabForPath(pathname)?.id === tab.id}><tab.icon aria-hidden="true" size={20} strokeWidth={1.5} /><Tooltip>{tab.label}</Tooltip></TabLink>)}
  </nav></aside>;
}
