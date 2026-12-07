export const TABLET_WIDTH = 768;
export const DESKTOP_WIDTH = 1024;
export const MIN_RAIL_HEIGHT = 600;

export function shellMode(width: number, height: number) {
  if (width >= DESKTOP_WIDTH) return "sidebar";
  if (width >= TABLET_WIDTH && height >= MIN_RAIL_HEIGHT) return "rail";
  return "bottom-bar";
}
