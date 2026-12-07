import { destinations, type Tab } from "./destinations";

type State = { href: string; scrollY: number };
const memory = new Map<Tab, State>();
export function remember(tab: Tab, href: string, scrollY: number) { memory.set(tab, { href, scrollY }); }
export function target(tab: Tab): State {
  return memory.get(tab) ?? { href: destinations.find((item) => item.id === tab)!.href, scrollY: 0 };
}
export function reset() { memory.clear(); }
