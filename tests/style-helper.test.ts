import { readdirSync } from "node:fs";
import { join } from "node:path";
import postcss from "postcss";
import ts from "typescript";
import { expect, test } from "vitest";
import { appCssFiles, parseCss, parseSource, readSource, type Source, type Stylesheet } from "./style-helper";

const MINIFIED = `@import "./tokens.css";:root{--gap:.5rem;--ink:#1E2124}/* note */
.a>.b,.c :is(button,a){min-height:44px;padding:0 var(--gap);grid-template-columns:minmax(0,1fr) auto}
.chart{grid-template-areas:"axis plot" ". dates";font-size:.75rem!important;width:min(100%,480px)}
.list li+li{color:rgba(0,0,0,.5);margin:0 0 0 calc(100% - 2rem)}
@media(max-width:767px){.a>.b{display:none}.list li:nth-child(2n+1){width:320px}}
@media(min-width:768px) and (max-width:1023px){@supports(display:grid){.grid{display:grid;width:100%}}}`;

const EXPANDED = `@import "./tokens.css";

:root {
  --gap: 0.5rem;
  --ink: #1E2124;
}

/* note */
.a > .b,
.c :is(button, a) {
  min-height: 44px;
  padding: 0 var(--gap);
  grid-template-columns: minmax(0, 1fr) auto;
}

.chart {
  grid-template-areas: "axis plot" ". dates";
  font-size: 0.75rem !important;
  width: min(100%, 480px);
}

.list li + li {
  color: rgba(0, 0, 0, 0.5);
  margin: 0 0 0 calc(100% - 2rem);
}

@media (max-width: 767px) {
  .a > .b {
    display: none;
  }

  .list li:nth-child(2n+1) {
    width: 320px;
  }
}

@media (min-width: 768px) and (max-width: 1023px) {
  @supports (display: grid) {
    .grid {
      display: grid;
      width: 100%;
    }
  }
}
`;

function read(sheet: Stylesheet) {
  return {
    rules: sheet.list,
    atRules: sheet.atRules,
    declarations: sheet.declarations,
    tokens: sheet.tokens(),
    colors: sheet.colors(),
    lengths: sheet.lengths(() => true),
    blocks: [...new Set(sheet.atRules)].map((atRule) => sheet.blocks(atRule).map((block) => block.list)),
  };
}

// Reformatting written here, independently of the helper: `tight` removes every optional space,
// `loose` adds spaces and puts one declaration per line. Spaces around + - * / in values are never touched.
function segments(text: string, rewrite: (part: string) => string): string {
  return text
    .split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/)
    .map((part, i) => (i % 2 ? part : rewrite(part)))
    .join("");
}
const tightValue = (value: string) =>
  segments(value, (part) => part.replace(/\s+/g, " ").replace(/\s*,\s*/g, ",").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/(^|[^\w.])0\.(\d)/g, (_, before, digit) => `${before}.${digit}`));
const looseValue = (value: string) =>
  segments(value, (part) => part.replace(/\s*,\s*/g, ", ").replace(/\(\s*/g, "( ").replace(/\s*\)/g, " )").replace(/(^|[^\w.])\.(\d)/g, (_, before, digit) => `${before}0.${digit}`));
const tightParams = (params: string) =>
  segments(params, (part) => part.replace(/\s+/g, " ").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\s*:\s*/g, ":").replace(/\s*,\s*/g, ","));
const looseParams = (params: string) =>
  segments(params, (part) => part.replace(/\(\s*/g, "( ").replace(/\s*\)/g, " )").replace(/\s*:\s*/g, ": ").replace(/\s*,\s*/g, ", "));
function respaceSelector(selector: string, loose: boolean): string {
  const text = selector.replace(/\s+/g, " ").trim();
  let out = "";
  let depth = 0;
  let quote = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const skipSpaces = () => {
      while (text[i + 1] === " ") i++;
    };
    if (quote) {
      out += c;
      if (c === quote) quote = "";
    } else if (c === '"' || c === "'") {
      quote = c;
      out += c;
    } else if (c === "[" || c === "]") {
      depth += c === "[" ? 1 : -1;
      out += c;
    } else if (c === "(") {
      depth++;
      out += loose ? "( " : "(";
      skipSpaces();
    } else if (c === ")") {
      depth--;
      out = out.trimEnd() + (loose ? " )" : ")");
    } else if (c === ",") {
      out = out.trimEnd() + (depth === 0 ? (loose ? ",\n" : ",") : loose ? ", " : ",");
      skipSpaces();
    } else if ((c === ">" || c === "~" || c === "+") && depth === 0) {
      out = out.trimEnd() + (loose ? ` ${c} ` : c);
      skipSpaces();
    } else out += c;
  }
  return out;
}
function reformat(text: string, loose: boolean): string {
  const root = postcss.parse(text);
  root.walkComments((comment) => {
    comment.remove();
  });
  const indent = (node: postcss.Node) => {
    let depth = 0;
    for (let parent = node.parent; parent && parent.type !== "root"; parent = parent.parent) depth++;
    return loose ? "\n" + "  ".repeat(depth) : "";
  };
  root.walk((node) => {
    if (node.type === "decl") {
      node.raws.before = indent(node);
      node.raws.between = loose ? ": " : ":";
      node.value = loose ? looseValue(node.value) : tightValue(node.value);
      if (node.important) node.raws.important = loose ? " !important" : "!important";
    } else if (node.type === "rule") {
      node.raws.before = indent(node);
      node.raws.between = loose ? " " : "";
      node.raws.after = indent(node);
      node.raws.semicolon = true;
      node.selector = respaceSelector(node.selector, loose);
    } else if (node.type === "atrule") {
      node.raws.before = indent(node);
      node.raws.afterName = loose ? " " : "";
      node.raws.between = loose ? " " : "";
      node.raws.after = indent(node);
      node.raws.semicolon = true;
      node.params = loose ? looseParams(node.params) : tightParams(node.params);
    }
  });
  root.raws.after = loose ? "\n" : "";
  return root.toString();
}

const SAMPLE_COMPACT = `import'./training.css';import{ChartAxis}from'./ChartAxis';export function Chart({n}:{n:number}){/* axis */return <figure className={\`chart \${n>1?'wide':'narrow'}\`} data-n="1"><ChartAxis marks={[]}/><svg viewBox="0 0 10 10" width="100%"/><input inputMode="decimal" hidden/>{'Sin datos'}</figure>}`;
const SAMPLE_EXPANDED = `import './training.css';
import { ChartAxis } from './ChartAxis';

export function Chart({ n }: { n: number }) {
  /* axis */
  return (
    <figure className={\`chart \${n > 1 ? 'wide' : 'narrow'}\`} data-n="1">
      <ChartAxis marks={[]} />
      <svg viewBox="0 0 10 10" width="100%" />
      <input inputMode="decimal" hidden />
      {'Sin datos'}
    </figure>
  );
}
`;
const markup = (source: Source) => ({
  imports: source.imports,
  elements: source.elements,
  identifiers: source.identifiers,
  strings: source.strings,
  comments: source.comments,
  calls: source.calls,
});

// Guard (decision 8 of the plan): no test reads app files except through the helper.
const HELPERS = new Set(["readCss", "readSource", "injectStyles"]);
const MODULE_CALLS = new Set(["import", "require", "vi.mock", "vi.doMock", "vi.importActual", "vi.importMock", "vi.unmock", "vi.doUnmock"]);
const calleeOf = (call: ts.CallExpression) => (call.expression.kind === ts.SyntaxKind.ImportKeyword ? "import" : call.expression.getText().replace(/\s+/g, ""));
function argumentOf(node: ts.Node): { call: ts.CallExpression; index: number } | null {
  let current: ts.Node = node;
  if (ts.isTemplateHead(current)) current = current.parent;
  else if (ts.isTemplateMiddle(current) || ts.isTemplateTail(current)) current = current.parent.parent;
  while (ts.isBinaryExpression(current.parent) && current.parent.operatorToken.kind === ts.SyntaxKind.PlusToken && current.parent.left === current) current = current.parent;
  const parent = current.parent;
  if (parent && ts.isCallExpression(parent)) {
    const index = parent.arguments.indexOf(current as ts.Expression);
    if (index >= 0) return { call: parent, index };
  }
  return null;
}
function isModuleSpecifier(node: ts.Node): boolean {
  const parent = node.parent;
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent) || ts.isExternalModuleReference(parent)) return true;
  if (ts.isLiteralTypeNode(parent) && ts.isImportTypeNode(parent.parent)) return true;
  const argument = argumentOf(node);
  return argument !== null && argument.index === 0 && MODULE_CALLS.has(calleeOf(argument.call));
}
function violations(source: Source): string[] {
  const file = source.ast;
  const found: string[] = [];
  const report = (node: ts.Node, reason: string) => found.push(`${source.path}:${file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1} ${reason}`);
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      const text = node.text;
      const argument = argumentOf(node);
      const callee = argument ? calleeOf(argument.call) : "";
      // Path segments, so that this file holds no app path literal itself.
      const [first, second] = text.split("/"), deep = text.split("/").length > 2;
      const startsString = ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node);
      const appPath =
        (startsString && ((first === "app" && text.length > 3) || (first === "." && second === "app" && deep))) ||
        (first === ".." && second === "app" && deep && !isModuleSpecifier(node)) ||
        (first === "" && second === "app" && deep && [".css", ".ts", ".tsx", ".js"].some((extension) => text.endsWith(extension)));
      if (appPath && !HELPERS.has(callee)) report(node, `app path ${JSON.stringify(text)} outside the style helper`);
      if ((text === "app" || text === "./app") && (callee.endsWith("join") || callee.endsWith("resolve"))) report(node, `app path joined with ${callee}`);
      if (isModuleSpecifier(node) && /\?(raw|inline|url)$/.test(text)) report(node, `module read as text: ${text}`);
    }
    if (ts.isCallExpression(node)) {
      const callee = calleeOf(node);
      if (callee === "import.meta.glob") report(node, "import.meta.glob");
      if (callee === "appCssFiles" && !source.path.endsWith("style-helper.test.ts")) report(node, "appCssFiles is reserved to the SYS-010 test");
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}
const testFiles = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return testFiles(path);
    return /\.tsx?$/.test(entry.name) && path !== join("tests", "style-helper.ts") ? [path] : [];
  });
const STYLE_TESTS = ["nav.test.ts", "nav.test.tsx", "shell.test.tsx", "bdy.test.tsx", "car.test.tsx", "com.test.tsx", "exc.test.tsx", "off.test.tsx", "rtn.test.tsx", "rtn-lifecycle.test.tsx", "ses.test.tsx", "tgt-target.test.tsx", "trp.test.tsx", "his.test.tsx", "rec-recipes.test.tsx", "ai-assistant.test.tsx", "tokens.test.ts", "design-gates.test.ts"];

test("the_helper_reads_minified_and_expanded_css_alike", () => {
  // 1. A fixture written minified and with one declaration per line.
  const minified = parseCss(MINIFIED), expanded = parseCss(EXPANDED);
  expect(read(minified)).toEqual(read(expanded));
  expect(minified.rules(".c :is(button,a)")).toEqual([{ "min-height": "44px", padding: "0 var(--gap)", "grid-template-columns": "minmax(0, 1fr) auto" }]);
  expect(minified.rules(".a > .b", { media: null })).toHaveLength(1);
  expect(minified.rules(".a>.b", { media: "(max-width:767px)" })).toEqual([{ display: "none" }]);
  expect(expanded.rules(".chart", { match: "exact" })).toEqual([{ "grid-template-areas": '"axis plot" ". dates"', "font-size": "0.75rem", width: "min(100%, 480px)" }]);
  expect(expanded.declarations.find((declaration) => declaration.prop === "font-size")?.important).toBe(true);
  expect(minified.rules(".list li+li")).toEqual([{ color: "rgba(0, 0, 0, 0.5)", margin: "0 0 0 calc(100% - 2rem)" }]);
  expect(minified.rules(".grid", { media: "@supports (display: grid)" })).toEqual([{ display: "grid", width: "100%" }]);
  expect(minified.find(".grid")[0].media).toEqual(["@media (min-width: 768px) and (max-width: 1023px)", "@supports (display: grid)"]);
  expect(minified.atRules).toEqual(['@import "./tokens.css"', "@media (max-width: 767px)", "@media (min-width: 768px) and (max-width: 1023px)", "@supports (display: grid)"]);
  expect(minified.tokens()).toEqual(["--gap"]);
  expect(minified.colors()).toEqual(["#1E2124", "rgba("]);
  expect(minified.colors("hex")).toEqual(["#1E2124"]);
  expect(minified.lengths(["width"]).map(({ place, number, unit }) => [place, number, unit])).toEqual([["declaration", 320, "px"], ["declaration", 100, "%"]]);
  expect(minified.lengths(["min-width", "max-width"]).map(({ place, prop, number }) => [place, prop, number])).toEqual([["media", "max-width", 767], ["media", "min-width", 768], ["media", "max-width", 1023]]);
  expect(minified.blocks("@media (max-width: 767px)")).toHaveLength(1);
  expect(minified.blocks("@media (max-width: 767px)")[0].uses(".list li:nth-child(2n+1)")).toBe(true);
  expect(minified.uses(".a > .b")).toBe(true);
  expect(minified.rules(".b", { match: "mentions" })).toHaveLength(2);

  // 2. Every app stylesheet, rewritten without optional spaces and with one declaration per line.
  const files = appCssFiles();
  expect(files.length).toBeGreaterThan(10);
  for (const { path, text } of files) {
    const tight = reformat(text, false), loose = reformat(text, true);
    expect(tight, path).not.toBe(loose);
    const original = read(parseCss(text));
    expect(read(parseCss(tight)), `${path} tight`).toEqual(original);
    expect(read(parseCss(loose)), `${path} loose`).toEqual(original);
  }

  // 3. A TSX sample written compact and expanded.
  const compact = parseSource(SAMPLE_COMPACT, "sample.tsx"), spread = parseSource(SAMPLE_EXPANDED, "sample.tsx");
  expect(markup(compact)).toEqual(markup(spread));
  expect(compact.imports).toEqual(["./training.css", "./ChartAxis"]);
  expect(compact.elementsNamed("input")[0].attributes.inputMode).toMatchObject({ kind: "string", value: "decimal" });
  expect(compact.elementsNamed("figure")[0].attributes.className).toMatchObject({ kind: "template", parts: ["chart ", ""], references: ["n"], words: ["chart", "n", "1", "wide", "narrow"] });
  expect(compact.mentions("CHARTAXIS")).toBe(true);
  expect(compact.mentions("canvas")).toBe(false);

  // 4. The guard: no test reads app files except through the helper, and the eighteen style tests use it.
  const sample = (code: string) => violations(parseSource(code, "tests/sample.test.ts"));
  expect(sample("const files={'app/shell/shell.css':['.a']};for(const file in files)readFileSync(file,'utf8');")).toHaveLength(1);
  expect(sample("const css=['app/a.css','app/b.css'].map(file=>readFileSync(file,'utf8'));")).toHaveLength(2);
  expect(sample("readFileSync(new URL('../app/shell/shell.css',import.meta.url));")).toHaveLength(1);
  expect(sample("readFileSync(resolve(__dirname,'../app/shell/shell.css'));")).toHaveLength(1);
  expect(sample("readFileSync(process.cwd()+'/app/shell/shell.css');")).toHaveLength(1);
  expect(sample("readFileSync(`${process.cwd()}/app/shell/shell.css`);")).toHaveLength(1);
  expect(sample("readFileSync(join('app','shell','shell.css'));")).toHaveLength(1);
  expect(sample("import css from '../app/shell/shell.css?raw';import.meta.glob('../app/**/*.css');")).toHaveLength(3);
  expect(sample("appCssFiles();")).toHaveLength(1);
  expect(
    sample(
      "import {Shell} from '../app/shell/Shell';vi.mock('../app/account/ProfileProvider',()=>({}));const actual=await vi.importActual<typeof import('../app/progress/api')>('../app/progress/api');" +
        "location.assign('/app/hoy');expect(html).toContain('../../../../app/design/tokens.css');readdirSync('app');" +
        "readCss('app/progress/training.css','app/progress/body.css');readSource(`app/nutrition/${name}`);readCss('app/'+name);injectStyles('app/design/tokens.css');",
    ),
  ).toEqual([]);
  expect(testFiles("tests").flatMap((path) => violations(readSource(path)))).toEqual([]);
  for (const name of STYLE_TESTS) expect(readSource(join("tests", name)).imports, name).toContain("./style-helper");
});
