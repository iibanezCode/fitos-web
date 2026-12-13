// DSN-032, the task contribution of the last web task: every route follows the v3.0 recipes
// (DESIGN.md «Empty, loading, and error states», «Page structure», «Motion»). The reviewer's pass over
// the 43 routes at 390 and 1280 px in light and dark belongs to delivery. App files are read only
// through the style helper, with the app path built inside the call.
import { readdirSync } from "node:fs";
import ts from "typescript";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { createElement } from "react";
import { injectStyles, readCss, readSource } from "./style-helper";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { routines } from "../app/routines/api";
import { RoutineList } from "../app/routines/RoutineList";
import { TargetHistory } from "../app/nutrition/TargetHistory";
import { Conversations } from "../app/assistant/Conversations";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const files = (extension: string): string[] =>
  (readdirSync("app", { recursive: true }) as string[])
    .map((path) => path.split("\\").join("/"))
    .filter((path) => path.endsWith(extension))
    .sort();

// The shared layer, the catalog (a specimen page), the design foundations, the `/` status landing
// (it keeps its own h1, product owner on T06) and its stylesheet are outside the screen checks.
const screenSource = (path: string) => !path.startsWith("ui/") && !path.startsWith("catalog/") && path !== "page.tsx";
const featureCss = (path: string) => !/^(ui|design|catalog)\//.test(path) && path !== "styles.css";

const LOADING = /^\s*(Cargando|Comprobando)/;
const TEXT_ROLE = /^var\(--(text-(primary|secondary|tertiary)|action-text|attention-text|on-action)\)$/;

test("every_route_follows_the_v3_recipes", () => {
  // Sources: titles only through PageHeader, loading only through Skeleton, no ad hoc skeleton class.
  const problems: string[] = [];
  for (const path of files(".tsx").filter(screenSource)) {
    const ast = readSource(`app/${path}`).ast;
    const visit = (node: ts.Node): void => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName.getText(ast);
        if (tag === "h1") problems.push(`${path}: <h1> outside PageHeader`);
        const attributes = node.attributes.properties.filter(ts.isJsxAttribute);
        const role = attributes.find((attribute) => attribute.name.getText(ast) === "role")?.initializer;
        const className = attributes.find((attribute) => attribute.name.getText(ast) === "className")?.initializer;
        const element = ts.isJsxOpeningElement(node) && ts.isJsxElement(node.parent) ? node.parent : null;
        const text = element ? element.children.filter(ts.isJsxText).map((child) => child.text).join("") : "";
        const asStatus = !!role && ts.isStringLiteral(role) && role.text === "status";
        const asNote = !!className && ts.isStringLiteral(className) && /-note$/.test(className.text);
        if ((asStatus || asNote) && LOADING.test(text)) problems.push(`${path}: loading sentence outside Skeleton (${text.trim()})`);
        if (className && ts.isStringLiteral(className) && /(^|\s)[\w-]*-?skeleton(\s|$)/.test(className.text)) problems.push(`${path}: skeleton class ${className.text}`);
      }
      ts.forEachChild(node, visit);
    };
    visit(ast);
  }
  expect(problems).toEqual([]);

  // Stylesheets: text only in text roles, no sunken fill, no outline removed, z-index only tokens,
  // fixed widths within a phone (max-width caps are layout), one declaration per line.
  for (const path of files(".css").filter(featureCss)) {
    const sheet = readCss(`app/${path}`);
    for (const declaration of sheet.declarations) {
      const where = `${path}: ${declaration.selectors.join(", ")} { ${declaration.prop}: ${declaration.value} }`;
      if (declaration.prop === "color") expect(TEXT_ROLE.test(declaration.value) || declaration.value === "inherit", where).toBe(true);
      expect(declaration.value.includes("--surface-sunken"), where).toBe(false);
      if (declaration.prop.startsWith("outline")) expect(/^(none|0|0px)$/.test(declaration.value), where).toBe(false);
      if (declaration.prop === "z-index") expect(/^var\(--z-[\w-]+\)$/.test(declaration.value), where).toBe(true);
      if (declaration.prop === "width" || declaration.prop === "min-width") {
        for (const [, size] of declaration.value.matchAll(/(\d+(?:\.\d+)?)px/g)) expect(Number(size), where).toBeLessThanOrEqual(390);
      }
    }
    const style = injectStyles(`app/${path}`);
    for (const line of style.textContent!.split("\n")) expect((line.match(/;/g) ?? []).length, `${path}: ${line}`).toBeLessThanOrEqual(1);
    style.remove();
  }
});

test("empty_and_loading_states_use_the_shared_layer_in_every_area", async () => {
  // Entreno: a list that is loading, then empty.
  const list = vi.spyOn(routines, "list").mockResolvedValue([]);
  render(createElement(RoutineList));
  expect(screen.getByRole("status").closest(".ui-skeleton--list")).not.toBeNull();
  expect(document.querySelectorAll(".ui-skeleton-block").length).toBeGreaterThan(0);
  await screen.findByText("Crea tu primera rutina");
  expect(document.querySelector(".ui-empty-state")).not.toBeNull();
  expect(document.querySelector(".ui-skeleton")).toBeNull();
  expect(list).toHaveBeenCalled();
  cleanup();
  // Nutrición and Asistente: their empty lists.
  render(createElement(TargetHistory, { targets: [] }));
  expect(screen.getByText("Aún no hay objetivos guardados").closest(".ui-empty-state")).not.toBeNull();
  cleanup();
  render(createElement(Conversations, { id: "c", backId: "b", rows: [], selected: null, busy: false, timezone: "Europe/Madrid", onSelect: () => {}, onBack: () => {}, onDelete: () => {} }));
  expect(screen.getByText("Aún no hay conversaciones.").closest(".ui-empty-state")).not.toBeNull();
});
