import { expect, test } from "vitest";
import { colorLiterals, readCss } from "./style-helper";

const css = readCss("app/design/tokens.css");
const scale = readCss("app/design/scale.css");
const roles = ["bg-canvas","bg-canvas-muted","surface-card","surface-muted","surface-raised","surface-sunken","text-primary","text-secondary","text-tertiary","border-subtle","border-strong","action-primary","action-hover","action-text","on-action","action-soft","action-pill","attention","attention-text","attention-soft","caution","caution-soft","danger","focus-ring"];
function theme(selector: string) {
  const block = css.rules(selector, { media: null, match: "exact" })[0];
  return Object.fromEntries(Object.entries(block).filter(([prop, value]) => prop.startsWith("--") && value.length === 7 && colorLiterals(value, "hex")[0] === value).map(([prop, value]) => [prop.slice(2), value]));
}
function luminance(hex: string) {
  const channels = hex.match(/[0-9a-f]{2}/gi)!.map((v) => parseInt(v, 16) / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
test("light_and_dark_define_the_same_semantic_roles", () => {
  expect(Object.keys(theme(":root")).sort()).toEqual([...roles].sort());
  expect(Object.keys(theme(".dark")).sort()).toEqual([...roles].sort());
});
test("documented_text_pairs_meet_wcag_aa", () => {
  // DESIGN.md v3.0 «Measured contrast», text pairs (light / dark).
  const pairs: [string, string, string, number][] = [
    ["light","text-primary","bg-canvas",8.02],["light","text-secondary","bg-canvas",6.89],["light","text-tertiary","bg-canvas",5.32],
    ["light","text-primary","surface-card",7.71],["light","text-tertiary","surface-muted",4.57],["light","text-tertiary","surface-raised",6.35],
    ["light","action-text","surface-card",4.61],["light","attention-text","surface-card",4.54],["light","danger","surface-card",4.6],
    ["light","on-action","action-primary",5.92],["light","attention-text","attention-soft",4.79],["light","caution","caution-soft",4.53],
    ["dark","text-primary","bg-canvas",12.53],["dark","text-secondary","bg-canvas",6.94],["dark","text-tertiary","bg-canvas",5.49],
    ["dark","text-tertiary","surface-raised",4.54],["dark","action-text","bg-canvas",8.49],["dark","attention-text","bg-canvas",7.4],
    ["dark","danger","surface-card",10.08],["dark","on-action","action-primary",6.97],["dark","attention-text","attention-soft",6.47],
    ["dark","caution","caution-soft",6.48],
  ];
  for (const [mode, fg, bg, documented] of pairs) {
    const values = theme(mode === "light" ? ":root" : ".dark");
    const a = luminance(values[fg]), b = luminance(values[bg]);
    const ratio = (Math.max(a,b) + 0.05) / (Math.min(a,b) + 0.05);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(ratio).toBeGreaterThanOrEqual(documented - 0.1);
  }
});

// DESIGN.md v3.0 «Measured contrast»: [foreground, background, minimum, light, dark].
const MEASURED: [string, string, number, number, number][] = [
  ["text-primary","bg-canvas",4.5,8.02,12.53],["text-secondary","bg-canvas",4.5,6.89,6.94],["text-tertiary","bg-canvas",4.5,5.32,5.49],
  ["text-primary","surface-card",4.5,7.71,14.27],["text-secondary","surface-card",4.5,6.62,7.9],["text-tertiary","surface-card",4.5,5.11,6.25],
  ["text-primary","surface-muted",4.5,6.9,13.49],["text-secondary","surface-muted",4.5,5.93,7.47],["text-tertiary","surface-muted",4.5,4.57,5.91],
  ["text-primary","surface-raised",4.5,9.58,10.35],["text-secondary","surface-raised",4.5,8.23,5.73],["text-tertiary","surface-raised",4.5,6.35,4.54],
  ["action-text","bg-canvas",4.5,4.8,8.49],["attention-text","bg-canvas",4.5,4.73,7.4],["danger","bg-canvas",4.5,4.78,8.85],
  ["action-text","surface-card",4.5,4.61,9.66],["attention-text","surface-card",4.5,4.54,8.43],["danger","surface-card",4.5,4.6,10.08],
  ["action-text","surface-raised",4.5,5.73,7.01],["attention-text","surface-raised",4.5,5.64,6.11],["danger","surface-raised",4.5,5.71,7.31],
  ["on-action","action-primary",4.5,5.92,6.97],["on-action","action-hover",4.5,7.16,8.33],["text-primary","action-soft",4.5,8.53,9.92],
  ["text-primary","action-pill",4.5,9.47,10.68],["attention-text","attention-soft",4.5,4.79,6.47],["text-primary","attention-soft",4.5,8.14,10.96],
  ["caution","caution-soft",4.5,4.53,6.48],["text-primary","caution-soft",4.5,8.76,10.4],
  ["border-strong","surface-card",3,3.2,4.23],["border-strong","bg-canvas",3,3.33,3.71],["border-strong","surface-raised",3,3.98,3.07],
  ["focus-ring","bg-canvas",3,4.54,8.49],["focus-ring","surface-card",3,4.37,9.66],["focus-ring","surface-raised",3,5.43,7.01],
  ["action-primary","surface-card",3,3.12,7.09],["action-primary","bg-canvas",3,3.25,6.22],["attention","surface-card",3,3.04,6.89],
  ["attention","bg-canvas",3,3.16,6.05],["text-tertiary","surface-card",3,5.11,6.25],["action-primary","surface-card",3,3.12,7.09],
  ["attention","surface-card",3,3.04,6.89],
];
const DEPTH = ["--shadow-carved", "--shadow-carved-sm", "--shadow-raised", "--shadow-raised-sm", "--shadow-halo", "--shadow-pressed", "--scrim"];
const SCALE = [
  "--font-display", "--font-body",
  "--text-hero", "--text-hero-mobile", "--text-h1", "--text-h1-mobile", "--text-h2", "--text-title", "--text-figure", "--text-body", "--text-small", "--text-label", "--text-caption", "--text-eyebrow",
  "--radius-xs", "--radius-sm", "--radius-md", "--radius-lg", "--radius-xl", "--radius-2xl", "--radius-full",
  "--space-xs", "--space-sm", "--space-md", "--space-lg", "--space-xl", "--space-xxl",
  "--control-height", "--control-height-lg", "--icon-sm", "--icon-md", "--icon-lg",
  "--z-sticky", "--z-nav", "--z-toast", "--z-tooltip",
  "--duration-fast", "--duration-base", "--duration-medium", "--duration-grow", "--duration-draw", "--duration-pulse", "--ease-out", "--ease-in-out",
];
// Every block of tokens.css that defines colour roles: :root, .dark, .light and any block inside an at-rule.
function themeBlocks() {
  return css.list
    .filter((rule) => "--bg-canvas" in rule.props)
    .map((rule) => ({ name: [...rule.media, rule.selector].join(" "), props: rule.props, dark: rule.props["color-scheme"] === "dark" }));
}
function ratio(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test("the_palette_meets_the_measured_contrasts", () => {
  const blocks = themeBlocks();
  expect(blocks.map((block) => block.name)).toEqual(expect.arrayContaining([":root", ".dark", ".light"]));
  const light = css.rules(":root", { media: null, match: "exact" })[0];
  const dark = css.rules(".dark", { media: null, match: "exact" })[0];
  for (const block of blocks) {
    for (const role of roles) expect(block.props[`--${role}`], `${block.name} ${role}`).toMatch(/^#[0-9A-F]{6}$/i);
    const reference = block.dark ? dark : light;
    for (const role of roles) expect(block.props[`--${role}`], `${block.name} ${role}`).toBe(reference[`--${role}`]);
  }
  expect(MEASURED).toHaveLength(42);
  for (const [mode, values] of [["light", light], ["dark", dark]] as const) {
    for (const [fg, bg, minimum, lightRatio, darkRatio] of MEASURED) {
      const measured = ratio(values[`--${fg}`], values[`--${bg}`]);
      expect(measured, `${mode} ${fg} on ${bg}`).toBeGreaterThanOrEqual(minimum);
      expect(Math.abs(measured - (mode === "light" ? lightRatio : darkRatio)), `${mode} ${fg} on ${bg}`).toBeLessThanOrEqual(0.006);
    }
  }
  for (const block of blocks.filter((item) => !item.dark)) {
    for (const role of roles) expect(block.props[`--${role}`].toUpperCase(), `${block.name} ${role}`).not.toBe("#FFFFFF");
  }
});

test("both_themes_define_the_same_depth_tokens", () => {
  const blocks = themeBlocks();
  expect(blocks.some((block) => block.dark)).toBe(true);
  expect(blocks.some((block) => !block.dark)).toBe(true);
  for (const block of blocks) {
    const depth = Object.keys(block.props).filter((prop) => prop.startsWith("--shadow-") || prop === "--scrim").sort();
    expect(depth, block.name).toEqual([...DEPTH].sort());
    for (const name of DEPTH) expect(block.props[name].length, `${block.name} ${name}`).toBeGreaterThan(0);
    for (const name of SCALE) expect(block.props[name], `${block.name} ${name}`).toBeUndefined();
  }
  expect(scale.list).toHaveLength(1);
  expect(scale.list[0].selector).toBe(":root");
  expect(scale.list[0].media).toEqual([]);
  expect(scale.atRules).toEqual([]);
  for (const name of SCALE) expect(scale.declarations.filter((declaration) => declaration.prop === name), name).toHaveLength(1);
  expect(css.declarations.filter((declaration) => SCALE.includes(declaration.prop))).toEqual([]);
});
