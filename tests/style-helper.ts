// Shared reader for the style and markup tests (SYS-R04).
// Tests never read app CSS, TS or TSX as text: they ask this helper for parsed
// rules, properties, token references, imports, elements and literals, so the
// files can be reformatted without breaking them.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postcss, { type ChildNode } from "postcss";
import ts from "typescript";

// ---------------------------------------------------------------- canonical forms

const SPACE = /\s/;

function quoted(text: string, start: number): number {
  const quote = text[start];
  let i = start + 1;
  while (i < text.length && text[i] !== quote) i += text[i] === "\\" ? 2 : 1;
  return Math.min(i, text.length - 1);
}

function stripComments(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") {
      const end = quoted(text, i);
      out += text.slice(i, end + 1);
      i = end;
    } else if (c === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2);
      i = end < 0 ? text.length : end + 1;
      out += " ";
    } else out += c;
  }
  return out;
}

/** Canonical value: one space between words, `, ` after commas, no padding inside parentheses, `0.5` for `.5`. */
export function normalizeValue(value: string): string {
  const text = stripComments(value).trim();
  let out = "";
  let pending = false;
  const flush = () => {
    if (pending && out && !out.endsWith("(") && !out.endsWith(" ")) out += " ";
    pending = false;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") {
      flush();
      const end = quoted(text, i);
      out += text.slice(i, end + 1);
      i = end;
    } else if (SPACE.test(c)) pending = true;
    else if (c === "(") {
      flush();
      out += c;
    } else if (c === ")") {
      pending = false;
      out = out.trimEnd() + c;
    } else if (c === ",") {
      pending = false;
      out = out.trimEnd() + ", ";
    } else if (c === "." && /\d/.test(text[i + 1] ?? "") && !/[\w.%]/.test(pending ? " " : (out[out.length - 1] ?? ""))) {
      flush();
      out += "0.";
    } else {
      flush();
      out += c;
    }
  }
  return out.trim();
}

function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") {
      const end = quoted(text, i);
      current += text.slice(i, end + 1);
      i = end;
      continue;
    }
    if (c === "\\") {
      current += text.slice(i, i + 2);
      i++;
      continue;
    }
    if (c === "(" || c === "[") depth++;
    if (c === ")" || c === "]") depth--;
    if (c === separator && depth === 0) {
      parts.push(current);
      current = "";
    } else current += c;
  }
  parts.push(current);
  return parts;
}

function normalizeOneSelector(selector: string): string {
  const text = stripComments(selector).trim();
  let out = "";
  let pending = false;
  let parens = 0;
  const flush = () => {
    if (pending && out && !out.endsWith(" ") && !out.endsWith("(")) out += " ";
    pending = false;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\\") {
      flush();
      out += text.slice(i, i + 2);
      i++;
    } else if (c === '"' || c === "'") {
      flush();
      const end = quoted(text, i);
      out += text.slice(i, end + 1);
      i = end;
    } else if (c === "[") {
      flush();
      const end = text.indexOf("]", i);
      out += text.slice(i, end < 0 ? text.length : end + 1);
      i = end < 0 ? text.length : end;
    } else if (SPACE.test(c)) pending = true;
    else if (c === "(") {
      flush();
      parens++;
      out += c;
    } else if (c === ")") {
      parens--;
      pending = false;
      out = out.trimEnd() + c;
    } else if (c === "," && parens > 0) {
      pending = false;
      out = out.trimEnd() + ", ";
    } else if (c === ">" || c === "~" || (c === "+" && parens === 0)) {
      pending = false;
      out = out.trimEnd();
      out += out && !out.endsWith("(") ? ` ${c} ` : `${c} `;
      while (SPACE.test(text[i + 1] ?? "")) i++;
    } else {
      flush();
      out += c;
    }
  }
  return out.trim();
}

/** Canonical selector list: one entry per top-level selector, combinators spaced, `:is(a, b)`. */
export function normalizeSelector(selector: string): string[] {
  return splitTopLevel(selector, ",").map(normalizeOneSelector).filter(Boolean);
}

function normalizeParams(params: string): string {
  const text = stripComments(params).trim();
  let out = "";
  let pending = false;
  let parens = 0;
  const flush = () => {
    if (pending && out && !out.endsWith(" ") && !out.endsWith("(")) out += " ";
    pending = false;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") {
      flush();
      const end = quoted(text, i);
      out += text.slice(i, end + 1);
      i = end;
    } else if (SPACE.test(c)) pending = true;
    else if (c === "(") {
      flush();
      parens++;
      out += c;
    } else if (c === ")") {
      parens--;
      pending = false;
      out = out.trimEnd() + c;
    } else if (c === ":" && parens > 0) {
      pending = false;
      out = out.trimEnd() + ": ";
      while (SPACE.test(text[i + 1] ?? "")) i++;
    } else if (c === ",") {
      pending = false;
      out = out.trimEnd() + ", ";
      while (SPACE.test(text[i + 1] ?? "")) i++;
    } else {
      flush();
      out += c;
    }
  }
  return out.trim();
}

/** Canonical at-rule prelude, e.g. `@media (max-width: 767px)`. A bare `(…)` query means `@media`. */
export function normalizeAtRule(atRule: string, params?: string): string {
  let name = "media";
  let rest = atRule.trim();
  if (params !== undefined) {
    name = atRule.replace(/^@/, "");
    rest = params;
  } else if (rest.startsWith("@")) {
    const match = /^@([\w-]+)/.exec(rest)!;
    name = match[1];
    rest = rest.slice(match[0].length);
  }
  const canonical = normalizeParams(rest);
  return canonical ? `@${name.toLowerCase()} ${canonical}` : `@${name.toLowerCase()}`;
}

// ---------------------------------------------------------------- scanners over parsed values

export type ColorKind = "hex" | "rgb" | "hsl";
const COLOR_PATTERNS: Record<ColorKind, RegExp> = {
  hex: /#[0-9a-f]{3,8}\b/gi,
  rgb: /\brgba?\(/gi,
  hsl: /\bhsla?\(/gi,
};

/** Colour literals of the given kinds (all kinds by default) in a text. */
export function colorLiterals(text: string, ...kinds: ColorKind[]): string[] {
  const wanted = kinds.length ? kinds : (Object.keys(COLOR_PATTERNS) as ColorKind[]);
  return wanted.flatMap((kind) => text.match(COLOR_PATTERNS[kind]) ?? []);
}

/** Custom properties referenced through `var()` in a value. */
export function tokens(value: string): string[] {
  return [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map((match) => match[1]);
}

/** The leading length of a value (`44px`, `0.75rem`), as `width: 44px` reads; `min(…)` or `auto` have none. */
export function leadingLength(value: string): { number: number; unit: string } | null {
  const match = /^(\d+(?:\.\d+)?)([a-z%]+)/i.exec(normalizeValue(value));
  return match ? { number: Number(match[1]), unit: match[2].toLowerCase() } : null;
}

/** The `(name: value)` features of a canonical at-rule. */
export function mediaFeatures(atRule: string): { name: string; value: string }[] {
  return [...normalizeAtRule(atRule).matchAll(/\(([\w-]+): ([^()]*)\)/g)].map((match) => ({ name: match[1].toLowerCase(), value: match[2] }));
}

// ---------------------------------------------------------------- stylesheets

export type Declaration = { prop: string; value: string; important: boolean; selectors: string[]; media: string[] };
export type Rule = { selectors: string[]; selector: string; media: string[]; props: Record<string, string>; declarations: Declaration[] };
export type Length = { place: "declaration" | "media"; prop: string; number: number; unit: string; selectors: string[]; atRule: string | null };
export type Where = { media?: string | null; match?: "includes" | "exact" | "mentions" };

type Collected = { rules: Rule[]; atRules: string[]; declarations: Declaration[]; blocks: { atRule: string; sheet: Stylesheet }[] };

function collect(nodes: ChildNode[], media: string[], into: Collected[]): void {
  for (const node of nodes) {
    if (node.type === "rule") {
      const selectors = normalizeSelector(node.selector);
      const declarations: Declaration[] = [];
      const props: Record<string, string> = {};
      for (const child of node.nodes) {
        if (child.type !== "decl") continue;
        const declaration = { prop: child.prop.trim(), value: normalizeValue(child.value), important: Boolean(child.important), selectors, media };
        declarations.push(declaration);
        props[declaration.prop] = declaration.value;
      }
      const rule = { selectors, selector: selectors.join(", "), media, props, declarations };
      for (const target of into) {
        target.rules.push(rule);
        target.declarations.push(...declarations);
      }
      collect(node.nodes.filter((child) => child.type !== "decl"), media, into);
    } else if (node.type === "atrule") {
      const atRule = normalizeAtRule(node.name, node.params);
      for (const target of into) target.atRules.push(atRule);
      if (!node.nodes) continue;
      const own: Collected = { rules: [], atRules: [], declarations: [], blocks: [] };
      const context = [...media, atRule];
      const bare = node.nodes.filter((child) => child.type === "decl");
      for (const child of bare) {
        if (child.type !== "decl") continue;
        const declaration = { prop: child.prop.trim(), value: normalizeValue(child.value), important: Boolean(child.important), selectors: [], media: context };
        for (const target of [...into, own]) target.declarations.push(declaration);
      }
      collect(node.nodes.filter((child) => child.type !== "decl"), context, [...into, own]);
      const block = new Stylesheet([], own);
      for (const target of into) target.blocks.push({ atRule, sheet: block });
    }
  }
}

export class Stylesheet {
  /** Every rule in source order, with its canonical selectors, enclosing at-rules and declarations. */
  readonly list: Rule[];
  /** Every at-rule prelude in canonical form, in source order. */
  readonly atRules: string[];
  readonly declarations: Declaration[];
  private readonly nested: { atRule: string; sheet: Stylesheet }[];

  constructor(
    readonly source: string[],
    collected: Collected,
  ) {
    this.list = collected.rules;
    this.atRules = collected.atRules;
    this.declarations = collected.declarations;
    this.nested = collected.blocks;
  }

  /** Rules matching a selector (list): `includes` (default), `exact` or `mentions`, in any context, top level (`media: null`) or inside an at-rule. */
  find(selector: string, where: Where = {}): Rule[] {
    const wanted = normalizeSelector(selector);
    const context = where.media === undefined || where.media === null ? where.media : normalizeAtRule(where.media);
    return this.list.filter((rule) => {
      if (context === null && rule.media.length) return false;
      if (typeof context === "string" && !rule.media.includes(context)) return false;
      if (where.match === "exact") return rule.selectors.length === wanted.length && wanted.every((item, i) => rule.selectors[i] === item);
      if (where.match === "mentions") return rule.selectors.some((item) => item.includes(wanted.join(", ")));
      return wanted.every((item) => rule.selectors.includes(item));
    });
  }

  /** The declaration maps of the matching rules. */
  rules(selector: string, where: Where = {}): Record<string, string>[] {
    return this.find(selector, where).map((rule) => rule.props);
  }

  /** One stylesheet per occurrence of an at-rule, holding what it encloses. */
  blocks(atRule: string): Stylesheet[] {
    const wanted = normalizeAtRule(atRule);
    return this.nested.filter((block) => block.atRule === wanted).map((block) => block.sheet);
  }

  /** Whether some selector contains this text (canonical form). */
  uses(text: string): boolean {
    const wanted = normalizeSelector(text).join(", ");
    return this.list.some((rule) => rule.selectors.some((item) => item.includes(wanted)));
  }

  /** Custom properties referenced through `var()`. */
  tokens(): string[] {
    return [...new Set(this.declarations.flatMap((declaration) => tokens(declaration.value)))];
  }

  /** Colour literals in declaration values. */
  colors(...kinds: ColorKind[]): string[] {
    return this.declarations.flatMap((declaration) => colorLiterals(declaration.value, ...kinds));
  }

  /** Leading lengths of the named properties in declarations and of the named features in at-rules. */
  lengths(names: string[] | ((prop: string) => boolean), where: { places?: ("declaration" | "media")[]; rules?: Rule[] } = {}): Length[] {
    const accepts = typeof names === "function" ? names : (prop: string) => names.includes(prop);
    const places = where.places ?? ["declaration", "media"];
    const lengths: Length[] = [];
    if (places.includes("declaration")) {
      const declarations = where.rules ? where.rules.flatMap((rule) => rule.declarations) : this.declarations;
      for (const declaration of declarations) {
        const length = accepts(declaration.prop) ? leadingLength(declaration.value) : null;
        if (length) lengths.push({ place: "declaration", prop: declaration.prop, ...length, selectors: declaration.selectors, atRule: declaration.media.at(-1) ?? null });
      }
    }
    if (places.includes("media")) {
      const atRules = where.rules ? [...new Set(where.rules.flatMap((rule) => rule.media))] : this.atRules;
      for (const atRule of atRules) {
        if (!atRule.startsWith("@media")) continue;
        for (const feature of mediaFeatures(atRule)) {
          const length = accepts(feature.name) ? leadingLength(feature.value) : null;
          if (length) lengths.push({ place: "media", prop: feature.name, ...length, selectors: [], atRule });
        }
      }
    }
    return lengths;
  }
}

/** Parses CSS text into rules, properties and token references. */
export function parseCss(text: string, source: string[] = []): Stylesheet {
  const collected: Collected = { rules: [], atRules: [], declarations: [], blocks: [] };
  collect(postcss.parse(text).nodes, [], [collected]);
  return new Stylesheet(source, collected);
}

/** Reads and parses app stylesheets, concatenated in order. */
export function readCss(...paths: string[]): Stylesheet {
  return parseCss(paths.map((path) => readFileSync(path, "utf8")).join("\n"), paths);
}

/** Adds the stylesheets to the document (for computed-style checks); remove the returned element afterwards. */
export function injectStyles(...paths: string[]): HTMLStyleElement {
  const style = document.createElement("style");
  style.textContent = paths.map((path) => readFileSync(path, "utf8")).join("\n");
  document.head.append(style);
  return style;
}

/** Every `app/**\/*.css` file with its raw text, for the reformatting check of SYS-010 only. */
export function appCssFiles(): { path: string; text: string }[] {
  const walk = (folder: string): string[] =>
    readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
      const path = join(folder, entry.name);
      return entry.isDirectory() ? walk(path) : entry.name.endsWith(".css") ? [path] : [];
    });
  return walk("app")
    .sort()
    .map((path) => ({ path, text: readFileSync(path, "utf8") }));
}

// ---------------------------------------------------------------- TS and TSX sources

export type Attribute = {
  kind: "flag" | "string" | "template" | "expression";
  value: string | null;
  parts: string[];
  references: string[];
  words: string[];
};
export type Element = { tag: string; attributes: Record<string, Attribute> };
export type Call = { callee: string; args: (string | null)[] };

function dotted(node: ts.Node): string | null {
  if (ts.isIdentifier(node) || ts.isPrivateIdentifier(node)) return node.text;
  if (node.kind === ts.SyntaxKind.ThisKeyword) return "this";
  if (ts.isPropertyAccessExpression(node)) {
    const head = dotted(node.expression);
    return head === null ? null : `${head}.${node.name.text}`;
  }
  return null;
}

function staticString(node: ts.Node | undefined): string | null {
  if (!node) return null;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  return null;
}

function leafText(node: ts.Node, file: ts.SourceFile): string | null {
  if (ts.isIdentifier(node) || ts.isPrivateIdentifier(node)) return node.text;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) return node.text;
  if (ts.isRegularExpressionLiteral(node) || ts.isNumericLiteral(node) || ts.isBigIntLiteral(node)) return node.text;
  if (ts.isJsxText(node)) return node.text.trim() || null;
  if (node.kind >= ts.SyntaxKind.FirstKeyword && node.kind <= ts.SyntaxKind.LastKeyword) return node.getText(file);
  return null;
}

function leaves(node: ts.Node, file: ts.SourceFile): ts.Node[] {
  const children = node.getChildren(file);
  return children.length ? children.flatMap((child) => leaves(child, file)) : [node];
}

const WORDS = /[A-Za-z0-9_]+/g;

export class Source {
  readonly imports: string[] = [];
  readonly elements: Element[] = [];
  readonly identifiers: string[] = [];
  readonly strings: string[] = [];
  readonly comments: string[] = [];
  readonly calls: Call[] = [];
  /** Text of every token: identifiers and keywords (JSX tag, attribute and property names too), literals, JSX text, comments, module specifiers. */
  readonly tokens: string[] = [];

  constructor(
    readonly path: string,
    readonly ast: ts.SourceFile,
  ) {
    const file = ast;
    const text = file.getFullText();
    const seen = new Set<number>();
    for (const leaf of leaves(file, file)) {
      if (!ts.isJsxText(leaf)) {
        const ranges = [...(ts.getLeadingCommentRanges(text, leaf.getFullStart()) ?? []), ...(ts.getTrailingCommentRanges(text, leaf.getEnd()) ?? [])];
        for (const range of ranges.sort((a, b) => a.pos - b.pos)) {
          if (seen.has(range.pos)) continue;
          seen.add(range.pos);
          this.comments.push(text.slice(range.pos, range.end));
        }
      }
      const value = leafText(leaf, file);
      if (value === null) continue;
      this.tokens.push(value);
      if (ts.isIdentifier(leaf) || ts.isPrivateIdentifier(leaf)) this.identifiers.push(value);
      else if (!(leaf.kind >= ts.SyntaxKind.FirstKeyword && leaf.kind <= ts.SyntaxKind.LastKeyword) && !ts.isNumericLiteral(leaf) && !ts.isBigIntLiteral(leaf)) this.strings.push(value);
    }
    this.tokens.push(...this.comments);
    const visit = (node: ts.Node): void => {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
        const specifier = staticString(node.moduleSpecifier);
        if (specifier !== null) this.imports.push(specifier);
      } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
        const specifier = staticString(node.argument.literal);
        if (specifier !== null) this.imports.push(specifier);
      } else if (ts.isCallExpression(node)) {
        const callee = node.expression.kind === ts.SyntaxKind.ImportKeyword ? "import" : (dotted(node.expression) ?? node.expression.getText(file));
        const args = node.arguments.map((arg) => staticString(arg));
        this.calls.push({ callee, args });
        if ((callee === "import" || callee === "require") && args[0] != null) this.imports.push(args[0]);
      } else if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const attributes: Record<string, Attribute> = {};
        for (const property of node.attributes.properties) {
          if (!ts.isJsxAttribute(property)) continue;
          attributes[property.name.getText(file)] = this.attribute(property.initializer, file);
        }
        this.elements.push({ tag: node.tagName.getText(file), attributes });
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }

  private attribute(initializer: ts.JsxAttributeValue | undefined, file: ts.SourceFile): Attribute {
    if (!initializer) return { kind: "flag", value: null, parts: [], references: [], words: [] };
    const expression = ts.isJsxExpression(initializer) ? initializer.expression : initializer;
    const references: string[] = [];
    const collectReferences = (node: ts.Node): void => {
      const name = ts.isPropertyAccessExpression(node) || ts.isIdentifier(node) ? dotted(node) : null;
      if (name !== null) {
        references.push(name);
        return;
      }
      ts.forEachChild(node, collectReferences);
    };
    if (expression) collectReferences(expression);
    const words = (expression ? leaves(expression, file) : [])
      .map((leaf) => leafText(leaf, file))
      .filter((value): value is string => value !== null)
      .flatMap((value) => value.match(WORDS) ?? []);
    const value = expression ? staticString(expression) : null;
    if (value !== null) return { kind: "string", value, parts: [value], references, words };
    if (expression && ts.isTemplateExpression(expression)) {
      const parts = [expression.head.text, ...expression.templateSpans.map((span) => span.literal.text)];
      return { kind: "template", value: null, parts, references, words };
    }
    return { kind: "expression", value: null, parts: [], references, words };
  }

  /** Case-insensitive substring match over every token. */
  mentions(text: string): boolean {
    const wanted = text.toLowerCase();
    return this.tokens.some((token) => token.toLowerCase().includes(wanted));
  }

  /** Colour literals in the strings and comments. */
  colors(...kinds: ColorKind[]): string[] {
    return [...this.strings, ...this.comments].flatMap((value) => colorLiterals(value, ...kinds));
  }

  /** Elements with this tag. */
  elementsNamed(tag: string): Element[] {
    return this.elements.filter((element) => element.tag === tag);
  }

  /** Every attribute with this name, on any element. */
  attributes(name: string): Attribute[] {
    return this.elements.flatMap((element) => (name in element.attributes ? [element.attributes[name]] : []));
  }
}

/** Parses TS or TSX text (the kind follows the file name). */
export function parseSource(text: string, fileName: string): Source {
  const kind = fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : fileName.endsWith(".ts") ? ts.ScriptKind.TS : fileName.endsWith(".jsx") ? ts.ScriptKind.JSX : ts.ScriptKind.JS;
  return new Source(fileName, ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, kind));
}

/** Reads and parses a TS or TSX file. */
export function readSource(path: string): Source {
  return parseSource(readFileSync(path, "utf8"), path);
}
