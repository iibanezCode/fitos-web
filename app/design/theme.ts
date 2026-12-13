// The theme a browser paints first (NAV-R05): light by default, dark only when chosen.
// The last choice lives in a cookie; the root layout's inline script reads it before
// hydration and sets data-theme on <html>. A member's saved theme (ACC-R03) is applied
// on top by ProfileProvider, which also writes it here so the next paint starts in it.
export type Theme = "light" | "dark";

export const THEME_COOKIE = "fitos_theme";

// Each theme's --bg-canvas in app/design/tokens.css, used as the browser's theme color.
export const THEME_COLORS: Record<Theme, string> = { light: "#C8AC86", dark: "#262723" };

const YEAR_SECONDS = 60 * 60 * 24 * 365;

// The chosen theme's colour for the meta the theme script owns, written in rgb() so it is never
// byte-equal to a hex viewport meta of Next: React adopts an unowned <meta> whose name and content
// match one it mounts, and Next replaces its viewport metas on every navigation.
const toRgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
export const THEME_META_COLORS: Record<Theme, string> = { light: toRgb(THEME_COLORS.light), dark: toRgb(THEME_COLORS.dark) };

// Runs in <head> before the body is parsed. It never reads the system preference.
export const themeScript = `(function(){try{var m=document.cookie.match(/(?:^|;\\s*)${THEME_COOKIE}=(light|dark)(?:;|$)/);var t=m?m[1]:"light";var c=${JSON.stringify(THEME_META_COLORS)};document.documentElement.setAttribute("data-theme",t);var e=document.createElement("meta");e.name="theme-color";e.content=c[t];e.setAttribute("data-fitos-theme","");document.head.insertBefore(e,document.head.firstChild);}catch(_){}})();`;

/** Paints a theme on <html> and makes it the browser's theme color, ahead of the per-scheme ones. */
export function paintTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  let meta = document.head.querySelector<HTMLMetaElement>("meta[data-fitos-theme]");
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.setAttribute("data-fitos-theme", "");
    document.head.insertBefore(meta, document.head.firstChild);
  }
  meta.content = THEME_META_COLORS[theme];
}

/** Stores the theme as this browser's last choice and paints it. */
export function rememberTheme(theme: Theme) {
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${YEAR_SECONDS}; samesite=lax`;
  paintTheme(theme);
}
