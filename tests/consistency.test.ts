// The consistency lock of the shared component layer (DSN-R04, DESIGN.md «Component layer»,
// decision 16): screens build controls only from app/ui. App files are read only through the
// style helper; every path here is relative to app/ and becomes a file path only inside a
// helper call, so no literal names an app path.
import { readdirSync } from "node:fs";
import ts from "typescript";
import { expect, test } from "vitest";
import * as ui from "../app/ui";
import { parseCss, parseSource, readCss, readSource, tokens, type Source, type Stylesheet } from "./style-helper";

// ---------------------------------------------------------------- the check

const CONTROLS = new Set(["button", "input", "select", "textarea", "dialog"]);
const DIALOG_ROLES = new Set(["dialog", "alertdialog"]);
const LINKS = new Set(["Link", "a"]);
// Tokens of the button, field and dialog recipes (DESIGN.md «Layers, sizes and icons», «Depth system»).
const CONTROL_TOKENS = new Set(["--control-height", "--control-height-lg", "--shadow-halo", "--shadow-pressed", "--scrim"]);
const CONTROL_PSEUDO = /::(backdrop|placeholder|file-selector-button|-webkit-[\w-]+|-moz-[\w-]+)/;
const TYPE = (tags: string) => new RegExp(`(^|[\\s>+~(,])(${tags})(?=$|[\\s>+~),.:#\\[])`);
const CONTROL_TYPE = TYPE([...CONTROLS].join("|"));
const LINK_TYPE = TYPE("a");

export type AppFile = { path: string; source?: Source; sheet?: Stylesheet };

/** Class names written as string literals in a className attribute. */
function literalClasses(initializer: ts.JsxAttributeValue | undefined): string[] {
  if (!initializer) return [];
  const words: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      words.push(...node.text.split(/\s+/).filter((word) => /^-?[_a-zA-Z][\w-]*$/.test(word)));
    }
    ts.forEachChild(node, visit);
  };
  visit(initializer);
  return words;
}

type Scan = { elements: { file: string; what: string; reason: string }[]; controlClasses: Set<string>; linkClasses: Set<string> };

function scanSource(file: string, source: Source, into: Scan): void {
  const ast = source.ast;
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(ast);
      const attributes = node.attributes.properties.filter(ts.isJsxAttribute);
      const className = attributes.find((attribute) => attribute.name.getText(ast) === "className");
      const role = attributes.find((attribute) => attribute.name.getText(ast) === "role");
      const roleValue = role?.initializer && ts.isStringLiteral(role.initializer) ? role.initializer.text : null;
      if (CONTROLS.has(tag)) {
        into.elements.push({ file, what: `<${tag}>`, reason: `${tag} element` });
        for (const name of literalClasses(className?.initializer)) into.controlClasses.add(name);
      } else if (roleValue && DIALOG_ROLES.has(roleValue)) {
        into.elements.push({ file, what: `<${tag} role="${roleValue}">`, reason: `${roleValue} role` });
        for (const name of literalClasses(className?.initializer)) into.controlClasses.add(name);
      }
      if (LINKS.has(tag)) for (const name of literalClasses(className?.initializer)) into.linkClasses.add(name);
    } else if (ts.isCallExpression(node) && /(^|\.)createElement$/.test(node.expression.getText(ast))) {
      const first = node.arguments[0];
      if (first && ts.isStringLiteral(first) && CONTROLS.has(first.text)) into.elements.push({ file, what: `createElement("${first.text}")`, reason: `${first.text} element` });
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
}

/** Why a selector is a button, field or dialog style; empty when it is not. */
function selectorReasons(selector: string, scan: Scan): string[] {
  const reasons: string[] = [];
  const attributes = [...selector.matchAll(/\[([^\]]*)\]/g)].map((match) => match[1]);
  if (attributes.some((attribute) => /^\s*role\s*[~|^$*]?=\s*["']?(alert)?dialog["']?\s*$/.test(attribute))) reasons.push("dialog role selector");
  const bare = selector.replace(/\[[^\]]*\]/g, "").replace(/"[^"]*"|'[^']*'/g, "");
  const type = CONTROL_TYPE.exec(bare);
  if (type) reasons.push(`${type[2]} selector`);
  const pseudo = CONTROL_PSEUDO.exec(bare);
  if (pseudo) reasons.push(`::${pseudo[1]} pseudo-element`);
  const classes = [...bare.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((match) => match[1]);
  const onControl = classes.filter((name) => scan.controlClasses.has(name));
  if (onControl.length) reasons.push(`class on a direct control: ${onControl.join(", ")}`);
  const shared = classes.filter((name) => name.startsWith("ui-"));
  if (shared.length) reasons.push(`shared component class: ${shared.join(", ")}`);
  return reasons;
}

/** Whether a rule draws a link as a button: a raised or primary fill, or a raised shadow, on a link. */
function buttonLookOnLink(selector: string, declarations: { prop: string; value: string }[], scan: Scan): boolean {
  const bare = selector.replace(/\[[^\]]*\]/g, "").replace(/"[^"]*"|'[^']*'/g, "");
  const link = LINK_TYPE.test(bare) || [...bare.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].some((match) => scan.linkClasses.has(match[1]));
  if (!link) return false;
  return declarations.some(({ prop, value }) => {
    const used = tokens(value);
    if (prop === "background" || prop === "background-color") return used.includes("--action-primary") || used.includes("--surface-raised");
    if (prop === "box-shadow") return used.some((token) => token.startsWith("--shadow-raised"));
    return false;
  });
}

/** Every direct control element and every button, field or dialog style outside app/ui. */
export function check(files: AppFile[]): string[] {
  const scope = files.filter((file) => !file.path.startsWith("ui/"));
  const scan: Scan = { elements: [], controlClasses: new Set(), linkClasses: new Set() };
  for (const file of scope) if (file.source) scanSource(file.path, file.source, scan);
  const found = scan.elements.map(({ file, what, reason }) => `${file}: ${what} (${reason})`);
  for (const file of scope) {
    if (!file.sheet) continue;
    for (const rule of file.sheet.list) {
      const offending: string[] = [];
      const reasons = new Set<string>();
      for (const selector of rule.selectors) {
        const why = selectorReasons(selector, scan);
        if (buttonLookOnLink(selector, rule.declarations, scan)) why.push("button look on a link");
        if (why.length) offending.push(selector);
        for (const reason of why) reasons.add(reason);
      }
      const used = rule.declarations.flatMap((declaration) => tokens(declaration.value)).filter((token) => CONTROL_TOKENS.has(token));
      for (const token of new Set(used)) reasons.add(`control token ${token}`);
      if (reasons.size) found.push(`${file.path}: ${(offending.length ? offending : rule.selectors).join(", ")} (${[...reasons].join("; ")})`);
    }
  }
  return found;
}

const fileOf = (violation: string) => violation.slice(0, violation.indexOf(": "));

/** The app's .ts, .tsx and .css files, relative to app/, read through the helper. */
function appFiles(): AppFile[] {
  return (readdirSync("app", { recursive: true }) as string[])
    .map((path) => path.split("\\").join("/"))
    .filter((path) => /\.(tsx?|css)$/.test(path))
    .sort()
    .map((path) => (path.endsWith(".css") ? { path, sheet: readCss(`app/${path}`) } : { path, source: readSource(`app/${path}`) }));
}

// ---------------------------------------------------------------- the exceptions list (D17)

// The tasks of this proposal that remove exceptions, with their frozen titles.
const TASKS = {
  T05: "One Dialog on native dialog and the migration of every sheet and confirmation",
  T06: "Shell: floating navigation, logo, single title and Cerrar sesión in Ajustes",
  T07: "Hoy pilot: rings, Nutrición card, weight sparkline and goal",
  T08: "Nutrición on the shared components, source tabs and scanner sheet",
  T09: "Progreso: chart family, two-column desktop and the weight goal",
  T10: "Entreno: routines, exercises, loggers with the timer, sessions and history",
  T11: "Asistente: chat redesign, latest message and Enter to send",
  T12: "Comunidad on the shared components",
  T13: "Auth, onboarding and Cuenta on the shared components",
  T14: "Empty, loading and error states with motion, and the empty exceptions list",
} as const;
type Task = keyof typeof TASKS;

// Generated by the check at T04 (path relative to app/ → the task that removes its last
// violation). A task that migrates a file deletes its entry; a stale entry fails.
const EXCEPTIONS: Record<string, Task> = {
  "account/Onboarding.tsx": "T13",
  "account/Preferences.tsx": "T13",
  "account/ProfileForm.tsx": "T13",
  "account/Security.tsx": "T13",
  "account/SettingsFrame.tsx": "T13",
  "account/account.css": "T13",
  "account/onboarding.css": "T13",
  "assistant/Assistant.tsx": "T11",
  "assistant/Conversations.tsx": "T11",
  "assistant/Messages.tsx": "T11",
  "assistant/assistant.css": "T11",
  "auth/ForgotPassword.tsx": "T13",
  "auth/LoginForm.tsx": "T13",
  "auth/RegisterForm.tsx": "T13",
  "auth/ResetPassword.tsx": "T13",
  "auth/SessionGuard.tsx": "T13",
  "auth/VerifyEmail.tsx": "T13",
  "auth/auth.css": "T13",
  "community/AddFriend.tsx": "T12",
  "community/Blocked.tsx": "T12",
  "community/Comunidad.tsx": "T12",
  "community/Friends.tsx": "T12",
  "community/HandleForm.tsx": "T12",
  "community/NotificationsPage.tsx": "T12",
  "community/Preview.tsx": "T12",
  "community/Privacy.tsx": "T12",
  "community/PublicProfile.tsx": "T12",
  "community/Requests.tsx": "T12",
  "community/community.css": "T12",
  "exercises/ExerciseDetail.tsx": "T10",
  "exercises/ExerciseLibrary.tsx": "T10",
  "exercises/exercises.css": "T10",
  "history/SessionDetail.tsx": "T10",
  "history/SessionHistory.tsx": "T10",
  "history/history.css": "T10",
  "hoy/Hoy.tsx": "T07",
  "hoy/hoy.css": "T07",
  "nutrition/AddFood.tsx": "T08",
  "nutrition/DateStrip.tsx": "T08",
  "nutrition/Day.tsx": "T08",
  "nutrition/DaySummary.tsx": "T08",
  "nutrition/FoodDetail.tsx": "T08",
  "nutrition/FoodForm.tsx": "T08",
  "nutrition/FoodSearch.tsx": "T08",
  "nutrition/LabelManager.tsx": "T08",
  "nutrition/Objetivo.tsx": "T08",
  "nutrition/OffCopyForm.tsx": "T08",
  "nutrition/OffProductDetail.tsx": "T08",
  "nutrition/OffSearch.tsx": "T08",
  "nutrition/QuantityStep.tsx": "T08",
  "nutrition/QuickEntry.tsx": "T08",
  "nutrition/RecipeDetail.tsx": "T08",
  "nutrition/RecipeEditor.tsx": "T08",
  "nutrition/RecipeList.tsx": "T08",
  "nutrition/TargetForm.tsx": "T08",
  "nutrition/nutrition.css": "T08",
  "progress/Body.tsx": "T09",
  "progress/BodyHistory.tsx": "T09",
  "progress/CardioProgress.tsx": "T09",
  "progress/ExerciseProgression.tsx": "T09",
  "progress/Records.tsx": "T09",
  "progress/WeekProgress.tsx": "T09",
  "progress/WeekSummary.tsx": "T09",
  "progress/WeeklyVolume.tsx": "T09",
  "progress/body.css": "T09",
  "progress/progress.css": "T09",
  "progress/training.css": "T09",
  "routines/ArchivedRoutines.tsx": "T10",
  "routines/RoutineDetail.tsx": "T10",
  "routines/RoutineEditor.tsx": "T10",
  "routines/RoutineList.tsx": "T10",
  "routines/routines.css": "T10",
  "sessions/CardioEntry.tsx": "T10",
  "sessions/CardioFinish.tsx": "T10",
  "sessions/CardioLogger.tsx": "T10",
  "sessions/CardioManualForm.tsx": "T10",
  "sessions/CardioStopwatch.tsx": "T10",
  "sessions/FinishSummary.tsx": "T10",
  "sessions/SessionLogger.tsx": "T10",
  "sessions/StartFree.tsx": "T10",
  "sessions/StartRoutine.tsx": "T10",
  "sessions/UnsavedChanges.tsx": "T10",
  "sessions/sessions.css": "T10",
  "shell/Shell.tsx": "T06",
  "shell/shell.css": "T06",};

/** What is wrong with an exceptions list against the files and their violations. */
function audit(list: Record<string, string>, listing: string[], violations: string[]) {
  const violating = new Set(violations.map(fileOf));
  const files = new Set(listing);
  const listed = Object.keys(list);
  return {
    unlisted: [...violating].filter((file) => !(file in list)).sort(),
    missing: listed.filter((file) => !files.has(file)),
    shared: listed.filter((file) => file.startsWith("ui/")),
    stale: listed.filter((file) => files.has(file) && !file.startsWith("ui/") && !violating.has(file)),
    unowned: listed.filter((file) => !(list[file] in TASKS)),
  };
}

// ---------------------------------------------------------------- fixtures

const screenFiles = (tsx: string, css: string): AppFile[] => [
  { path: "fixture/Screen.tsx", source: parseSource(tsx, "fixture/Screen.tsx") },
  { path: "fixture/screen.css", sheet: parseCss(css, ["fixture/screen.css"]) },
];

test("a_direct_control_outside_ui_fails_the_check", () => {
  // A screen with a direct button and a field style fails, naming the file, the element and the style.
  const direct = screenFiles(
    `export function Screen() { return <form className="fixture-form"><button type="submit">Guardar</button></form>; }`,
    `.fixture-form { display: grid; gap: var(--space-sm); }\n.fixture-form input { border: 1px solid var(--border-strong); background: var(--surface-card); }`,
  );
  expect(check(direct)).toEqual(["fixture/Screen.tsx: <button> (button element)", "fixture/screen.css: .fixture-form input (input selector)"]);
  // The same screen built with Button and Field passes.
  expect(typeof ui.Button).toBe("function");
  expect(typeof ui.Field).toBe("function");
  const shared = screenFiles(
    `import { Button, Field } from "../ui";\nexport function Screen() { return <form className="fixture-form"><Field label="Nombre" name="nombre" /><Button type="submit" variant="primary">Guardar</Button></form>; }`,
    `.fixture-form { display: grid; gap: var(--space-sm); }`,
  );
  expect(check(shared)).toEqual([]);

  // Each rule of the check.
  const rules: AppFile[] = [
    {
      path: "fixture/Rules.tsx",
      source: parseSource(
        `import Link from "next/link";
         import { createElement } from "react";
         export function Rules() {
           return <div className="fixture">
             <dialog className="fixture-sheet" />
             <div role="alertdialog" aria-label="Confirmar" />
             <div role="status" className="fixture-status" />
             {createElement("select")}
             <button className={busy ? "fixture-save busy" : "fixture-save"}>Guardar</button>
             <Link className="fixture-cta" href="/app/hoy">Ir a Hoy</Link>
             <Link className="fixture-plain" href="/app/hoy">Hoy</Link>
           </div>;
         }`,
        "fixture/Rules.tsx",
      ),
    },
    {
      path: "fixture/rules.css",
      sheet: parseCss(
        `.fixture :is(button, a):focus-visible { outline-offset: 2px; }
         .fixture [role="dialog"] h2 { margin: 0; }
         .fixture-sheet::backdrop { opacity: 0.5; }
         .fixture-save { padding: 0 var(--space-md); }
         .fixture .ui-button { color: var(--danger); }
         .fixture-row { min-height: var(--control-height); }
         .fixture-cta { background: var(--action-primary); color: var(--on-action); }
         .fixture-plain { margin: 0; }
         .fixture-status { box-shadow: var(--shadow-raised-sm); }
         .fixture a.fixture-text { box-shadow: var(--shadow-raised); }`,
        ["fixture/rules.css"],
      ),
    },
    { path: "ui/Fixture.tsx", source: parseSource(`export function Fixture() { return <button className="fixture-plain" />; }`, "ui/Fixture.tsx") },
    { path: "ui/fixture.css", sheet: parseCss(`.ui-fixture button { min-height: var(--control-height); }`, ["ui/fixture.css"]) },
  ];
  expect(check(rules)).toEqual([
    "fixture/Rules.tsx: <dialog> (dialog element)",
    'fixture/Rules.tsx: <div role="alertdialog"> (alertdialog role)',
    'fixture/Rules.tsx: createElement("select") (select element)',
    "fixture/Rules.tsx: <button> (button element)",
    "fixture/rules.css: .fixture :is(button, a):focus-visible (button selector)",
    '.fixture [role="dialog"] h2 (dialog role selector)',
    ".fixture-sheet::backdrop (::backdrop pseudo-element; class on a direct control: fixture-sheet)",
    ".fixture-save (class on a direct control: fixture-save)",
    ".fixture .ui-button (shared component class: ui-button)",
    ".fixture-row (control token --control-height)",
    ".fixture-cta (button look on a link)",
    ".fixture a.fixture-text (button look on a link)",
  ].map((line) => (line.startsWith("fixture/") ? line : `fixture/rules.css: ${line}`)));

  // The app: every file outside app/ui with a violation is listed; the route tree, the catalog
  // and the status pages have none.
  const violations = check(appFiles());
  const unlisted = [...new Set(violations.map(fileOf))].filter((file) => !(file in EXCEPTIONS));
  expect(unlisted, violations.filter((violation) => unlisted.includes(fileOf(violation))).join("\n")).toEqual([]);
  expect(violations.filter((violation) => fileOf(violation).split("/")[0] === "app")).toEqual([]);
  expect(violations.filter((violation) => /^(catalog|status)\/|^global-error\.tsx$/.test(fileOf(violation)))).toEqual([]);
});

test("every_exception_names_its_task", () => {
  const files = appFiles();
  const violations = check(files);
  const listing = files.map((file) => file.path);
  const listed = Object.keys(EXCEPTIONS);
  expect(listed).toEqual([...listed].sort());
  expect(listed.length).toBeGreaterThan(0);
  expect(audit(EXCEPTIONS, listing, violations)).toEqual({ unlisted: [], missing: [], shared: [], stale: [], unowned: [] });
  for (const file of listed) {
    expect(violations.some((violation) => fileOf(violation) === file), file).toBe(true);
    expect(Object.keys(TASKS), file).toContain(EXCEPTIONS[file]);
  }
  expect(Object.keys(TASKS)).not.toContain("T04");

  // A listed file without violations cannot stay, nor a listed file that does not exist.
  const fixture = screenFiles(`export function Screen() { return <p>Hola</p>; }`, `.fixture-form { display: grid; }`);
  const fixtureList = { "fixture/Screen.tsx": "T05", "fixture/Gone.tsx": "T08", "fixture/screen.css": "T04" };
  expect(audit(fixtureList, fixture.map((file) => file.path), check(fixture))).toEqual({
    unlisted: [],
    missing: ["fixture/Gone.tsx"],
    shared: [],
    stale: ["fixture/Screen.tsx", "fixture/screen.css"],
    unowned: ["fixture/screen.css"],
  });
});

// ---------------------------------------------------------------- one dialog (DSN-013)

const WINDOWS = new Set(["window", "globalThis", "self"]);
const DIALOG_WORD = /(^|\s)(alert)?dialog(\s|$)/;
const COMPARISONS = new Set([ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken]);
// The only dialog style left outside app/ui: com.test.tsx still reads it (D05).
const DIALOG_CSS_ALLOWED = new Set(["community/community.css: .community-sheet::backdrop"]);

/** Every string literal inside a node (plain, template parts, branches of conditionals). */
function strings(node: ts.Node | undefined): string[] {
  if (!node) return [];
  const found: string[] = [];
  const visit = (child: ts.Node): void => {
    if (ts.isStringLiteral(child) || ts.isNoSubstitutionTemplateLiteral(child) || ts.isTemplateHead(child) || ts.isTemplateMiddle(child) || ts.isTemplateTail(child)) found.push(child.text);
    ts.forEachChild(child, visit);
  };
  visit(node);
  return found;
}

const isTab = (node: ts.Node) => (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && node.text === "Tab";
const isKeyRead = (node: ts.Node) => ts.isPropertyAccessExpression(node) && ["key", "code"].includes(node.name.text);
const isWindow = (node: ts.Node) => ts.isIdentifier(node) && WINDOWS.has(node.text);

/** Whether a file declares its own `confirm` (a function, variable or parameter). */
function declaresConfirm(ast: ts.SourceFile): boolean {
  let found = false;
  const visit = (node: ts.Node): void => {
    if ((ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isBindingElement(node)) && node.name && ts.isIdentifier(node.name) && node.name.text === "confirm") found = true;
    ts.forEachChild(node, visit);
  };
  visit(ast);
  return found;
}

/** Dialogs, dialog roles, modal markers, native dialog calls, focus traps and window.confirm outside app/ui. */
export function dialogCheck(files: AppFile[]): string[] {
  const found: string[] = [];
  for (const file of files.filter((item) => !item.path.startsWith("ui/"))) {
    if (file.source) {
      const ast = file.source.ast;
      const own = declaresConfirm(ast);
      const report = (node: ts.Node, reason: string) => found.push(`${file.path}:${ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1} (${reason})`);
      const visit = (node: ts.Node): void => {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          if (node.tagName.getText(ast) === "dialog") report(node, "dialog element");
          for (const attribute of node.attributes.properties.filter(ts.isJsxAttribute)) {
            const name = attribute.name.getText(ast);
            if (name === "role" && strings(attribute.initializer).some((text) => DIALOG_WORD.test(text))) report(attribute, "dialog role");
            if (name === "aria-modal") report(attribute, "aria-modal");
          }
        } else if (ts.isCallExpression(node)) {
          const callee = node.expression;
          const [first, second] = node.arguments;
          const firstText = first && (ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first)) ? first.text : null;
          if (ts.isPropertyAccessExpression(callee) && callee.name.text === "setAttribute") {
            if (firstText === "role" && strings(second).some((text) => DIALOG_WORD.test(text))) report(node, "dialog role");
            if (firstText === "aria-modal") report(node, "aria-modal");
          }
          if (/(^|\.)createElement$/.test(callee.getText(ast)) && firstText === "dialog") report(node, "dialog element");
          if (ts.isPropertyAccessExpression(callee) && callee.name.text === "showModal") report(node, "showModal call");
          if (ts.isIdentifier(callee) && callee.text === "confirm" && !own) report(node, "window.confirm");
        } else if (ts.isBinaryExpression(node) && COMPARISONS.has(node.operatorToken.kind)) {
          if ((isTab(node.left) && isKeyRead(node.right)) || (isTab(node.right) && isKeyRead(node.left))) report(node, "focus trap");
        } else if (ts.isCaseClause(node) && isTab(node.expression)) {
          report(node, "focus trap");
        } else if (ts.isPropertyAccessExpression(node) && node.name.text === "confirm" && isWindow(node.expression)) {
          report(node, "window.confirm");
        } else if (ts.isElementAccessExpression(node) && isWindow(node.expression) && strings(node.argumentExpression).includes("confirm")) {
          report(node, "window.confirm");
        } else if (ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name) && node.initializer && isWindow(node.initializer)) {
          for (const element of node.name.elements) if ((element.propertyName ?? element.name).getText(ast) === "confirm") report(element, "window.confirm");
        }
        ts.forEachChild(node, visit);
      };
      visit(ast);
    }
    if (file.sheet) {
      for (const rule of file.sheet.list) {
        for (const selector of rule.selectors) {
          const bare = selector.replace(/"[^"]*"|'[^']*'/g, "");
          const roles = [...selector.matchAll(/\[([^\]]*)\]/g)].some((match) => /^\s*role\s*[~|^$*]?=\s*["']?(alert)?dialog["']?\s*$/.test(match[1]));
          const why = [/::backdrop/.test(bare) && "::backdrop", TYPE("dialog").test(bare.replace(/\[[^\]]*\]/g, "")) && "dialog selector", roles && "dialog role selector"].filter(Boolean);
          const where = `${file.path}: ${selector}`;
          if (why.length && !DIALOG_CSS_ALLOWED.has(where)) found.push(`${where} (${why.join("; ")})`);
        }
      }
    }
  }
  return found;
}

// Every sheet and confirmation of INVENTARIO §5 (and the Descartar of §6c), path relative to app/ →
// the shared component it opens through.
const DIALOG_SURFACES: Record<string, "Dialog" | "ConfirmDialog" | "Sheet"> = {
  "account/ProfileForm.tsx": "ConfirmDialog",
  "assistant/DeleteSheet.tsx": "ConfirmDialog",
  "assistant/Messages.tsx": "ConfirmDialog",
  "community/BlockSheet.tsx": "ConfirmDialog",
  "community/Friends.tsx": "ConfirmDialog",
  "community/ReportSheet.tsx": "Sheet",
  "exercises/ExerciseDeleteDialog.tsx": "ConfirmDialog",
  "history/ConfirmDelete.tsx": "ConfirmDialog",
  "hoy/StreakSheet.tsx": "Dialog",
  "nutrition/EntrySheet.tsx": "Sheet",
  "nutrition/RecipeLogSheet.tsx": "Sheet",
  "nutrition/ScanSheet.tsx": "Sheet",
  "progress/ConfirmMeasurementDelete.tsx": "ConfirmDialog",
  "progress/MeasurementSheet.tsx": "Sheet",
  "progress/TargetSheet.tsx": "Sheet",
  "routines/ExercisePicker.tsx": "Sheet",
  "routines/ExerciseSheet.tsx": "Sheet",
  "routines/RoutineDeleteDialog.tsx": "ConfirmDialog",
  "routines/RoutineEditor.tsx": "ConfirmDialog",
  "sessions/DiscardSession.tsx": "ConfirmDialog",
  "sessions/DraftSheet.tsx": "Dialog",
};

/** Whether a source imports a component from the ui folder and renders it. */
function opensThrough(source: Source, component: string): boolean {
  const ast = source.ast;
  const imported = ast.statements.some(
    (statement) =>
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      /(^|\/)ui$/.test(statement.moduleSpecifier.text) &&
      !!statement.importClause?.namedBindings &&
      ts.isNamedImports(statement.importClause.namedBindings) &&
      statement.importClause.namedBindings.elements.some((element) => element.name.text === component),
  );
  let rendered = false;
  const visit = (node: ts.Node): void => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText(ast) === component) rendered = true;
    ts.forEachChild(node, visit);
  };
  visit(ast);
  return imported && rendered;
}

const fixture = (name: string, text: string): AppFile => (name.endsWith(".css") ? { path: name, sheet: parseCss(text, [name]) } : { path: name, source: parseSource(text, name) });

test("one_dialog_implementation_remains", () => {
  // Each way of building a dialog, a modal overlay, a focus trap or a browser confirm is reported.
  const rules: [string, string][] = [
    ["<dialog open />", "dialog element"],
    ['createElement("dialog")', "dialog element"],
    ['<div role="dialog" />', "dialog role"],
    ['<div role="alertdialog" />', "dialog role"],
    ["<div role={'dialog'} />", "dialog role"],
    ["<div role={`dialog`} />", "dialog role"],
    ["<div role={open ? 'dialog' : undefined} />", "dialog role"],
    ["<div role={modal && 'alertdialog'} />", "dialog role"],
    ["node.setAttribute('role', 'dialog')", "dialog role"],
    ['<div aria-modal="true" />', "aria-modal"],
    ["node.setAttribute('aria-modal', 'true')", "aria-modal"],
    ["ref.current.showModal()", "showModal call"],
    ["e.key === 'Tab'", "focus trap"],
    ["'Tab' !== event.key", "focus trap"],
    ["e.code === 'Tab'", "focus trap"],
    ["switch (e.key) { case 'Tab': break; }", "focus trap"],
    ["window.confirm('¿Seguro?')", "window.confirm"],
    ["globalThis.confirm('¿Seguro?')", "window.confirm"],
    ["self.confirm('¿Seguro?')", "window.confirm"],
    ["const ask = window.confirm; ask('¿Seguro?')", "window.confirm"],
    ["window['confirm']('¿Seguro?')", "window.confirm"],
    ["const { confirm } = window; confirm('¿Seguro?')", "window.confirm"],
    ["const { confirm: ask } = globalThis", "window.confirm"],
    ["confirm('¿Seguro?')", "window.confirm"],
  ];
  for (const [code, reason] of rules) {
    const files = [fixture("fixture/Rule.tsx", `export function Rule(e: any, event: any, node: any, ref: any, open: boolean, modal: boolean) { ${code.startsWith("<") ? `return ${code};` : `${code};`} }`)];
    expect(dialogCheck(files), code).toEqual([`fixture/Rule.tsx:1 (${reason})`]);
    expect(dialogCheck([{ ...files[0], path: "ui/Rule.tsx" }]), `${code} in ui/`).toEqual([]);
  }
  // Look-alikes are not reported.
  const alike = [
    '<div role="status" />',
    "<div role={busy ? 'status' : undefined} />",
    "e.key === 'Escape'",
    "error.code === 'not_found'",
    "sessions.confirm()",
    "<p>Abre el diálogo</p>",
  ];
  for (const code of alike) {
    const files = [fixture("fixture/Alike.tsx", `export function Alike(e: any, error: any, sessions: any, busy: boolean) { ${code.startsWith("<") ? `return ${code};` : `${code};`} }`)];
    expect(dialogCheck(files), code).toEqual([]);
  }
  expect(dialogCheck([fixture("fixture/Own.tsx", "async function confirm() { return true; }\nexport function Own() { void confirm(); }")])).toEqual([]);
  // A screen built with ConfirmDialog passes.
  expect(typeof ui.ConfirmDialog).toBe("function");
  expect(
    dialogCheck([
      fixture(
        "fixture/Screen.tsx",
        `import { ConfirmDialog } from "../ui";\nexport function Screen({ onClose }: { onClose: () => void }) { return <ConfirmDialog title="¿Eliminar?" confirmLabel="Eliminar" onConfirm={onClose} onCancel={onClose}>No se puede deshacer.</ConfirmDialog>; }`,
      ),
    ]),
  ).toEqual([]);
  // Stylesheets: backdrops, dialog type and dialog role selectors outside ui.css.
  expect(dialogCheck([fixture("fixture/sheet.css", '.x::backdrop { opacity: 0.5; }\ndialog[open] { margin: auto; }\n.screen [role="dialog"] h2 { margin: 0; }\n.dialog-like { margin: 0; }')])).toEqual([
    "fixture/sheet.css: .x::backdrop (::backdrop)",
    "fixture/sheet.css: dialog[open] (dialog selector)",
    'fixture/sheet.css: .screen [role="dialog"] h2 (dialog role selector)',
  ]);
  expect(dialogCheck([fixture("ui/sheet.css", ".ui-dialog::backdrop { background: var(--scrim); }")])).toEqual([]);

  // The app: none remains outside app/ui, except the rule com.test.tsx reads (D05).
  const files = appFiles();
  expect(dialogCheck(files)).toEqual([]);
  expect(files.find((file) => file.path === "community/community.css")!.sheet!.uses(".community-sheet::backdrop")).toBe(true);
  // Every sheet and confirmation opens through Dialog, ConfirmDialog or Sheet.
  for (const component of ["Dialog", "ConfirmDialog", "Sheet"]) expect(typeof (ui as Record<string, unknown>)[component], component).toBe("function");
  for (const [path, component] of Object.entries(DIALOG_SURFACES)) {
    const file = files.find((item) => item.path === path);
    expect(file, path).toBeDefined();
    expect(opensThrough(file!.source!, component), `${path} opens through ${component}`).toBe(true);
  }
  expect(files.map((file) => file.path)).not.toContain("community/Sheet.tsx");
});
