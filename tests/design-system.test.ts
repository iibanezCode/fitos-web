// Design system foundations (DSN-R01, DSN-R02, DSN-R03, DSN-R08): tokens in use,
// fonts, motion and document metadata. App files are read only through the style helper.
import { existsSync, readdirSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { normalizeAtRule, parseCss, readCss, readSource, type Stylesheet } from "./style-helper";

// next/font/google only runs inside the Next compiler: each loader records its options and returns a class.
const fonts = vi.hoisted(() => {
  const calls: { loader: string; options: Record<string, unknown> }[] = [];
  const loader = (name: string) => (options: Record<string, unknown>) => {
    calls.push({ loader: name, options });
    return { variable: `${name.toLowerCase()}-variable`, className: name.toLowerCase(), style: { fontFamily: name } };
  };
  return { calls, Fraunces: loader("Fraunces"), Figtree: loader("Figtree") };
});
vi.mock("next/font/google", () => ({ Fraunces: fonts.Fraunces, Figtree: fonts.Figtree }));

import RootLayout, { metadata, viewport } from "../app/layout";

// Every CSS file under app, relative to app/ with forward slashes, sorted.
const cssFiles = (readdirSync("app", { recursive: true }) as string[])
  .map((path) => path.split("\\").join("/"))
  .filter((path) => path.endsWith(".css"))
  .sort();
const sheets = cssFiles.map((path) => ({ path, sheet: readCss(`app/${path}`) }));

// ---------------------------------------------------------------- DSN-003

function definedTokens(): Set<string> {
  const sources = [readCss("app/design/tokens.css"), readCss("app/design/scale.css")];
  if (cssFiles.includes("ui/ui.css")) sources.push(readCss("app/ui/ui.css"));
  const declared = sources.flatMap((sheet) => sheet.declarations.map((declaration) => declaration.prop).filter((prop) => prop.startsWith("--")));
  // The variables next/font declares on <html> from the root layout's loaders.
  const fromLayout = readSource("app/layout.tsx").strings.filter((value) => /^--font-[\w-]+$/.test(value));
  return new Set([...declared, ...fromLayout]);
}

function tokenProblems(sheet: Stylesheet, defined: Set<string>, colorsAllowed: boolean) {
  return {
    undefined: sheet.tokens().filter((name) => !defined.has(name)),
    colors: colorsAllowed ? [] : sheet.colors(),
  };
}

test("feature_css_uses_only_defined_tokens", () => {
  const defined = definedTokens();
  expect(defined.has("--font-fraunces")).toBe(true);
  expect(defined.has("--font-figtree")).toBe(true);
  for (const retired of ["--status-error", "--text", "--surface", "--border"]) expect(defined.has(retired), retired).toBe(false);

  const fixture = parseCss(".x { color: var(--status-error); border: 1px solid var(--border, #b5b5b5); background: rgba(0, 0, 0, 0.5); outline-color: var(--danger); }");
  expect(tokenProblems(fixture, defined, false)).toEqual({ undefined: ["--status-error", "--border"], colors: ["#b5b5b5", "rgba("] });
  expect(tokenProblems(parseCss(".x { color: var(--danger); background: var(--scrim); }"), defined, false)).toEqual({ undefined: [], colors: [] });

  expect(cssFiles).toEqual(expect.arrayContaining(["design/tokens.css", "design/scale.css", "design/base.css", "styles.css"]));
  expect(cssFiles.length).toBeGreaterThan(10);
  for (const { path, sheet } of sheets) {
    expect(tokenProblems(sheet, defined, path === "design/tokens.css"), path).toEqual({ undefined: [], colors: [] });
  }
});

// ---------------------------------------------------------------- DSN-004

test("the_layout_loads_only_fraunces_and_figtree", () => {
  const markup = renderToStaticMarkup(RootLayout({ children: createElement("p", null, "Hola") }));
  const html = new DOMParser().parseFromString(markup, "text/html").documentElement;
  expect(html.lang).toBe("es");
  expect(html.classList.contains("fraunces-variable")).toBe(true);
  expect(html.classList.contains("figtree-variable")).toBe(true);
  expect(fonts.calls.map(({ loader, options }) => [loader, options.variable])).toEqual([
    ["Fraunces", "--font-fraunces"],
    ["Figtree", "--font-figtree"],
  ]);

  const layout = readSource("app/layout.tsx");
  expect(layout.imports).toContain("next/font/google");
  expect(layout.identifiers).toEqual(expect.arrayContaining(["Fraunces", "Figtree"]));
  for (const retired of ["geist", "newsreader"]) expect(layout.mentions(retired), retired).toBe(false);

  const scale = readCss("app/design/scale.css");
  const scaleRoot = scale.rules(":root", { media: null, match: "exact" })[0];
  expect(scaleRoot["--font-display"]).toMatch(/^var\(--font-fraunces\), /);
  expect(scaleRoot["--font-body"]).toMatch(/^var\(--font-figtree\), /);
  expect(scale.tokens().filter((name) => /geist|newsreader/i.test(name))).toEqual([]);

  const base = readCss("app/design/base.css");
  const body = base.rules("body", { media: null, match: "exact" })[0];
  expect(body["font-family"]).toBe("var(--font-body)");
  for (const selector of ["h1, h2, h3", ".figure"]) {
    const rule = base.rules(selector, { media: null, match: "exact" })[0];
    expect(rule, selector).toBeDefined();
    expect(rule["font-family"], selector).toBe("var(--font-display)");
    expect(rule["font-variant-numeric"], selector).toBe("tabular-nums");
  }
  expect(base.declarations.filter((declaration) => declaration.prop === "font-family" || declaration.prop === "font").every((declaration) => !/geist|newsreader/i.test(declaration.value))).toBe(true);
});

// ---------------------------------------------------------------- DSN-006

const REDUCE = normalizeAtRule("@media (prefers-reduced-motion: reduce)");
const NO_PREFERENCE = normalizeAtRule("@media (prefers-reduced-motion: no-preference)");
const isMotion = (prop: string) => prop.startsWith("transition") || prop.startsWith("animation");
const cancels = (value: string) => ["none", "0s", "0ms"].includes(value);

// Every transition or animation that is neither gated, cancelled for its selector, nor on motion tokens.
function motionProblems(sheet: Stylesheet): string[] {
  const problems: string[] = [];
  const cancelled = new Set(
    sheet.declarations.filter((declaration) => isMotion(declaration.prop) && declaration.media.includes(REDUCE) && cancels(declaration.value)).flatMap((declaration) => declaration.selectors),
  );
  for (const declaration of sheet.declarations) {
    if (!isMotion(declaration.prop) || declaration.media.includes(REDUCE) || cancels(declaration.value)) continue;
    const where = `${declaration.selectors.join(", ")} { ${declaration.prop}: ${declaration.value} }`;
    const gated = declaration.media.includes(NO_PREFERENCE) || (declaration.selectors.length > 0 && declaration.selectors.every((selector) => cancelled.has(selector)));
    if (!gated) problems.push(`not stopped under reduced motion: ${where}`);
    const outsideTokens = declaration.value.replace(/var\([^)]*\)/g, " ");
    if (/\b\d*\.?\d+m?s\b/.test(outsideTokens) || /\b(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end)\b|cubic-bezier\(|steps\(/.test(outsideTokens)) problems.push(`literal timing: ${where}`);
    const timed = ["transition", "animation", "transition-duration", "animation-duration"].includes(declaration.prop);
    if (timed && !/var\(--duration-[\w-]+\)/.test(declaration.value)) problems.push(`no duration token: ${where}`);
    const easing = /var\(--(ease-[\w-]+)\)/.test(declaration.value) || !/timing-function/.test(declaration.prop);
    if (!easing) problems.push(`no easing token: ${where}`);
  }
  return problems;
}

test("motion_stops_under_reduced_motion", () => {
  expect(motionProblems(parseCss(".lift { transition: transform 200ms ease; }"))).toEqual([
    "not stopped under reduced motion: .lift { transition: transform 200ms ease }",
    "literal timing: .lift { transition: transform 200ms ease }",
    "no duration token: .lift { transition: transform 200ms ease }",
  ]);
  expect(motionProblems(parseCss("@media (prefers-reduced-motion: no-preference) { .lift { transition: transform var(--duration-base) var(--ease-out); } }"))).toEqual([]);
  expect(
    motionProblems(parseCss(".lift { transition: transform var(--duration-base) var(--ease-out); } @media (prefers-reduced-motion: reduce) { .lift { transition: none; } }")),
  ).toEqual([]);
  expect(motionProblems(parseCss("* { transition: none; } .lift { animation: pulse var(--duration-pulse) var(--ease-in-out) infinite; }"))).toEqual([
    "not stopped under reduced motion: .lift { animation: pulse var(--duration-pulse) var(--ease-in-out) infinite }",
  ]);

  const base = readCss("app/design/base.css");
  const backstop = base.rules("*, *::before, *::after", { media: REDUCE, match: "exact" })[0];
  expect(backstop).toMatchObject({ animation: "none", transition: "none" });
  expect(base.declarations.filter((declaration) => declaration.media.includes(REDUCE) && isMotion(declaration.prop)).every((declaration) => declaration.important)).toBe(true);

  for (const { path, sheet } of sheets) expect(motionProblems(sheet), path).toEqual([]);

  // The real motion of DESIGN.md «Motion»: each stands under no-preference on its token, and the skeleton
  // pulse lives in ui.css.
  const shared = readCss("app/ui/ui.css");
  const gated = shared.declarations.filter((declaration) => isMotion(declaration.prop) && declaration.media.includes(NO_PREFERENCE));
  const MOTIONS: [string, string, string][] = [
    [".ui-button", "--duration-base", "--ease-out"],
    [".ui-tooltip", "--duration-fast", "--ease-out"],
    [".ui-dialog[open] .ui-dialog-surface", "--duration-medium", "--ease-out"],
    [".ui-chart-line", "--duration-draw", "--ease-out"],
    [".ui-chart-bar", "--duration-grow", "--ease-out"],
    [".ui-skeleton-block", "--duration-pulse", "--ease-in-out"],
  ];
  for (const [selector, duration, easing] of MOTIONS) {
    const found = gated.filter((declaration) => declaration.selectors.includes(selector));
    expect(found.length, selector).toBeGreaterThan(0);
    expect(found.some((declaration) => declaration.value.includes(`var(${duration})`) && declaration.value.includes(`var(${easing})`)), `${selector} ${duration}`).toBe(true);
  }
  const used = gated.flatMap((declaration) => declaration.value.match(/--duration-[\w-]+/g) ?? []);
  const defined = readCss("app/design/scale.css").declarations.map((declaration) => declaration.prop).filter((prop) => prop.startsWith("--duration-"));
  expect(defined.length).toBeGreaterThan(0);
  for (const token of defined) expect(used, token).toContain(token);
});

// ---------------------------------------------------------------- DSN-018

test("the_document_declares_the_theme_color_viewport_and_icons", () => {
  const tokens = readCss("app/design/tokens.css");
  const canvas = {
    light: tokens.rules(":root", { media: null, match: "exact" })[0]["--bg-canvas"],
    dark: tokens.rules(".dark", { media: null, match: "exact" })[0]["--bg-canvas"],
  };
  expect(viewport.viewportFit).toBe("cover");
  expect(viewport.width).toBe("device-width");
  expect(viewport.initialScale).toBe(1);
  expect(String(viewport.colorScheme).split(" ").sort()).toEqual(["dark", "light"]);
  const themeColor = viewport.themeColor as { media: string; color: string }[];
  expect(themeColor).toHaveLength(2);
  for (const theme of ["light", "dark"] as const) {
    const entry = themeColor.find((item) => normalizeAtRule(item.media) === normalizeAtRule(`(prefers-color-scheme: ${theme})`));
    expect(entry, theme).toBeDefined();
    expect(entry!.color.toUpperCase(), theme).toBe(canvas[theme].toUpperCase());
  }
  expect(canvas.light).not.toBe(canvas.dark);

  expect(metadata.manifest).toBeUndefined();
  const appEntries = readdirSync("app");
  expect(appEntries).toContain("icon.svg");
  expect(appEntries).toContain("apple-icon.png");
  expect(appEntries.filter((name) => /^manifest\.(json|webmanifest|ts|tsx|js)$/.test(name))).toEqual([]);
  const publicEntries = existsSync("public") ? (readdirSync("public", { recursive: true }) as string[]) : [];
  expect(publicEntries.filter((name) => /manifest/i.test(name))).toEqual([]);
});
