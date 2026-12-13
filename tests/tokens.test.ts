import { expect, test } from "vitest";
import { colorLiterals, readCss } from "./style-helper";

const css = readCss("app/design/tokens.css");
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
  const pairs: [string, string, string, number][] = [
    ["light","text-primary","bg-canvas",15],["light","text-secondary","bg-canvas",6.1],["light","text-tertiary","bg-canvas",5.3],
    ["light","on-action","action-primary",5.8],["light","action-primary","surface-card",5.8],["light","attention-text","bg-canvas",5.1],
    ["light","attention-text","attention-soft",5],["light","caution","caution-soft",4.7],
    ["dark","text-primary","bg-canvas",14],["dark","text-secondary","bg-canvas",7],["dark","action-hover","bg-canvas",5.4],
    ["dark","action-primary","bg-canvas",4.7],["dark","on-action","action-primary",4.9],["dark","action-text","bg-canvas",9.3],
    ["dark","attention","bg-canvas",5.7],["dark","text-tertiary","bg-canvas",5],
  ];
  for (const [mode, fg, bg, documented] of pairs) {
    const values = theme(mode === "light" ? ":root" : ".dark");
    const a = luminance(values[fg]), b = luminance(values[bg]);
    const ratio = (Math.max(a,b) + 0.05) / (Math.min(a,b) + 0.05);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(ratio).toBeGreaterThanOrEqual(documented - 0.1);
  }
});
