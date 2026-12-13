import { destinations, type Tab } from "./destinations";

type State = { href: string; scrollY: number };
const PENDING_MS = 5000;
const memory = new Map<Tab, State>();
// The offset to apply on arrival lives outside the Shell, so it survives a remount of the Shell, such as a strict-mode replay.
let pending: (State & { at: number }) | null = null;
export function remember(tab: Tab, href: string, scrollY: number) { memory.set(tab, { href, scrollY }); }
export function target(tab: Tab): State {
  return memory.get(tab) ?? { href: destinations.find((item) => item.id === tab)!.href, scrollY: 0 };
}
export function setPending(next: State) { pending = { ...next, at: performance.now() }; }
export function clearPending() { pending = null; }
// Read without consuming so a strict-mode effect replay can read it again; any other href or an old entry is discarded.
export function peekPending(href: string): State | null {
  if (pending && (pending.href !== href || performance.now() - pending.at > PENDING_MS)) pending = null;
  return pending;
}
export function reset() { memory.clear(); pending = null; }
