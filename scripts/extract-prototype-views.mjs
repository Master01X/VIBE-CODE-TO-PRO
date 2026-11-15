#!/usr/bin/env node
// Dependency-free, read-only prototype view extractor; output is scaffold-only.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SOURCE = join(REPO_ROOT, 'reference', 'learn-to-vibe-code-prototype.html');

// Canonical contract: the 22 view ids, in the prototype's document order.
export const CANONICAL_VIEW_IDS = [
  'v-setup',
  'v-home',
  'v-curriculum',
  'v-lesson',
  'v-score',
  'v-p1',
  'v-p2a',
  'v-p2b',
  'v-p3a',
  'v-p3b',
  'v-p3c',
  'v-p3d',
  'v-p4',
  'v-p5',
  'v-p6',
  'v-p7',
  'v-p8',
  'v-p9',
  'v-p10',
  'v-cross',
  'v-settings',
  'v-shortcuts',
];

// Deterministic id -> component name (PascalCase + "View").
export function componentName(id) {
  const bare = id.replace(/^v-/, '');
  if (bare === 'cross') return 'CrossToolsView';
  const phase = /^p(.+)$/.exec(bare);
  if (phase) return `Phase${phase[1].toUpperCase()}View`;
  return bare.charAt(0).toUpperCase() + bare.slice(1) + 'View';
}

// Deterministic id -> proposed route path (design-level; hash routing per plan).
export function routePath(id) {
  const bare = id.replace(/^v-/, '');
  if (bare === 'lesson') return '#/lesson/:dayId';
  if (bare === 'cross') return '#/tools/cross-cutting';
  if (/^p\d/.test(bare)) return `#/phase/${bare}`;
  return `#/${bare}`;
}

export const VIEW_SPECS = CANONICAL_VIEW_IDS.map((id) => ({
  id,
  component: componentName(id),
  route: routePath(id),
}));

const specFor = (id) => VIEW_SPECS.find((s) => s.id === id);
// Minimal tokenizer for the well-formed prototype; script/style bodies are not serialized.
const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);
const RAWTEXT_ELEMENTS = new Set(['script', 'style']);
const TAG_NAME_RE = /^[a-zA-Z][a-zA-Z0-9:-]*/;
const ATTR_NAME_RE = /^[^\s=/>]+/;

function parseDocument(html) {
  const root = { type: 'root', children: [] };
  const stack = [root];
  const top = () => stack[stack.length - 1];
  const pushText = (value) => {
    if (value) top().children.push({ type: 'text', value });
  };
  let i = 0;
  const n = html.length;
  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      pushText(html.slice(i));
      break;
    }
    if (lt > i) pushText(html.slice(i, lt));
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      i = end === -1 ? n : end + 3;
      continue;
    }
    if (html.startsWith('<!', lt) || html.startsWith('<?', lt)) {
      const end = html.indexOf('>', lt);
      i = end === -1 ? n : end + 1;
      continue;
    }
    if (html.startsWith('</', lt)) {
      const end = html.indexOf('>', lt);
      const tagName = html
        .slice(lt + 2, end === -1 ? n : end)
        .trim()
        .toLowerCase();
      const after = end === -1 ? n : end + 1;
      for (let s = stack.length - 1; s >= 1; s -= 1) {
        if (stack[s].tag === tagName) {
          stack[s].end = after;
          stack.length = s;
          break;
        }
      }
      i = after;
      continue;
    }
    const startTag = parseStartTag(html, lt);
    if (!startTag) {
      pushText('<');
      i = lt + 1;
      continue;
    }
    const el = {
      type: 'element',
      tag: startTag.tagName,
      attrs: startTag.attrs,
      children: [],
      start: lt,
      end: startTag.end,
    };
    top().children.push(el);
    if (RAWTEXT_ELEMENTS.has(el.tag) && !startTag.selfClosing) {
      const closeRe = new RegExp(`</${el.tag}\\s*>`, 'i');
      const rest = html.slice(startTag.end);
      const m = closeRe.exec(rest);
      const rawEnd = m ? startTag.end + m.index + m[0].length : n;
      i = rawEnd;
      continue;
    }
    if (!startTag.selfClosing && !VOID_ELEMENTS.has(el.tag)) stack.push(el);
    i = startTag.end;
  }
  return root;
}
function parseStartTag(html, start) {
  const nameMatch = TAG_NAME_RE.exec(html.slice(start + 1));
  if (!nameMatch) return null;
  const tagName = nameMatch[0].toLowerCase();
  let i = start + 1 + nameMatch[0].length;
  const attrs = [];
  let selfClosing = false;
  while (i < html.length) {
    while (i < html.length && /\s/.test(html[i])) i += 1;
    if (html[i] === '>') {
      i += 1;
      break;
    }
    if (html[i] === '/' && html[i + 1] === '>') {
      selfClosing = true;
      i += 2;
      break;
    }
    if (html[i] === '/') {
      i += 1;
      continue;
    }
    const an = ATTR_NAME_RE.exec(html.slice(i));
    if (!an) {
      i += 1;
      continue;
    }
    const attrName = an[0];
    i += an[0].length;
    let j = i;
    while (j < html.length && /\s/.test(html[j])) j += 1;
    let value = null;
    if (html[j] === '=') {
      j += 1;
      while (j < html.length && /\s/.test(html[j])) j += 1;
      const quote = html[j];
      if (quote === '"' || quote === "'") {
        const endQ = html.indexOf(quote, j + 1);
        value = html.slice(j + 1, endQ === -1 ? html.length : endQ);
        i = endQ === -1 ? html.length : endQ + 1;
      } else {
        const uv = /^[^\s>]*/.exec(html.slice(j));
        value = uv[0];
        i = j + uv[0].length;
      }
    }
    attrs.push([attrName, value]);
  }
  return { tagName, attrs, selfClosing, end: i };
}

const getAttr = (node, name) => {
  for (const [n, v] of node.attrs) if (n.toLowerCase() === name) return v ?? '';
  return undefined;
};
const hasClass = (node, cls) => (getAttr(node, 'class') ?? '').split(/\s+/).includes(cls);

function collectSections(node, out) {
  for (const child of node.children ?? []) {
    if (child.type !== 'element') continue;
    if (child.tag === 'section' && hasClass(child, 'view')) out.push(child);
    else collectSections(child, out);
  }
}

export function extractViews(source) {
  const sections = [];
  collectSections(parseDocument(source), sections);
  return sections.map((node) => ({
    id: getAttr(node, 'id') ?? '',
    label: getAttr(node, 'aria-label') ?? '',
    node,
  }));
}
// HTML -> JSX attribute and text conversion.
const ATTRIBUTE_NAME_MAP = {
  class: 'className',
  for: 'htmlFor',
  tabindex: 'tabIndex',
  autocomplete: 'autoComplete',
  autofocus: 'autoFocus',
  autoplay: 'autoPlay',
  maxlength: 'maxLength',
  minlength: 'minLength',
  readonly: 'readOnly',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  contenteditable: 'contentEditable',
  spellcheck: 'spellCheck',
  crossorigin: 'crossOrigin',
  datetime: 'dateTime',
  enctype: 'encType',
  novalidate: 'noValidate',
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-opacity': 'strokeOpacity',
  'stroke-miterlimit': 'strokeMiterlimit',
  'fill-rule': 'fillRule',
  'fill-opacity': 'fillOpacity',
  'clip-rule': 'clipRule',
  'text-anchor': 'textAnchor',
  'dominant-baseline': 'dominantBaseline',
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
};
const BOOLEAN_ATTRS = new Set([
  'hidden',
  'disabled',
  'checked',
  'required',
  'selected',
  'multiple',
  'readonly',
  'autofocus',
  'autoplay',
  'controls',
  'loop',
  'muted',
  'open',
  'default',
  'reversed',
  'ismap',
  'defer',
  'async',
  'nomodule',
  'novalidate',
]);
const EVENT_ATTR_RE = /^on[a-z]+$/;
const INTERACTIVE_TAGS = new Set(['a', 'button', 'input', 'select', 'textarea', 'form', 'option']);

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  middot: '\u00b7',
  bull: '\u2022',
  hellip: '\u2026',
  mdash: '\u2014',
  ndash: '\u2013',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201c',
  rdquo: '\u201d',
  copy: '\u00a9',
  reg: '\u00ae',
};

function decodeEntities(input) {
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g, (match, body) => {
    if (body[0] === '#') {
      const code =
        body[1] === 'x' || body[1] === 'X'
          ? Number.parseInt(body.slice(2), 16)
          : Number.parseInt(body.slice(1), 10);
      if (
        !Number.isFinite(code) ||
        code <= 0 ||
        code > 0x10ffff ||
        (code >= 0xd800 && code <= 0xdfff)
      ) {
        return '\ufffd';
      }
      return String.fromCodePoint(code);
    }
    return Object.hasOwn(NAMED_ENTITIES, body) ? NAMED_ENTITIES[body] : match;
  });
}

const cssPropName = (prop) =>
  prop.startsWith('--') ? prop : prop.replace(/-([a-z])/g, (_m, c) => c.toUpperCase());
const singleQuote = (value) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

function styleToObject(value) {
  const pairs = [];
  for (const segment of value.split(';')) {
    const idx = segment.indexOf(':');
    if (idx === -1) continue;
    const prop = segment.slice(0, idx).trim();
    const val = segment.slice(idx + 1).trim();
    if (!prop || !val) continue;
    pairs.push(`${cssPropName(prop)}: ${singleQuote(val)}`);
  }
  return `{ ${pairs.join(', ')} }`;
}

function attributeToJsx([rawName, value]) {
  const lower = rawName.toLowerCase();
  // Transient view-switch state and inline handler JS never ship in the scaffold.
  if (lower === 'hidden') return null;
  if (EVENT_ATTR_RE.test(lower)) return null;
  if (lower === 'style') return `style={${styleToObject(decodeEntities(value ?? ''))}}`;
  const jsxName = ATTRIBUTE_NAME_MAP[lower] ?? rawName;
  const decoded = value === null ? null : decodeEntities(value);
  if (decoded === null) return BOOLEAN_ATTRS.has(lower) ? jsxName : `${jsxName}=""`;
  if (/[&<>{}"\r\n]/.test(decoded)) return `${jsxName}={${JSON.stringify(decoded)}}`;
  return `${jsxName}="${decoded}"`;
}

function attributesString(node, extra) {
  const parts = [];
  for (const entry of node.attrs) {
    const rendered = attributeToJsx(entry);
    if (rendered) parts.push(rendered);
  }
  if (extra) parts.push(extra);
  return parts.length ? ` ${parts.join(' ')}` : '';
}

function normalizeText(raw) {
  const text = decodeEntities(raw).replace(/\s+/g, ' ');
  if (!text.trim()) return '';
  return /[&<>{}"']/.test(text) || text !== text.trim() ? `{${JSON.stringify(text)}}` : text;
}
const BLOCK_TAGS = new Set([
  'div',
  'p',
  'section',
  'article',
  'header',
  'footer',
  'main',
  'ul',
  'ol',
  'li',
  'form',
  'table',
  'tr',
  'td',
  'th',
]);
const isInline = (node) => node?.type === 'element' && !BLOCK_TAGS.has(node.tag);
// SLOT markers identify bindings and flag prototype sample values.
const SAMPLE_TEXT_RE = /\u2022(?:\s*\u2022)|\u00b7(?:\s*\u00b7)|C:\\Users\\you\\/;
const sampleCache = new WeakMap();
function subtreeHasSample(node) {
  if (sampleCache.has(node)) return sampleCache.get(node);
  let result = false;
  if (node.type === 'text') result = SAMPLE_TEXT_RE.test(decodeEntities(node.value));
  else if (node.children) {
    for (const child of node.children) {
      if (subtreeHasSample(child)) {
        result = true;
        break;
      }
    }
  }
  sampleCache.set(node, result);
  return result;
}

function isInteractive(node) {
  if (INTERACTIVE_TAGS.has(node.tag)) return true;
  return node.attrs.some(([n]) => {
    const lower = n.toLowerCase();
    return (
      lower === 'data-act' || lower === 'data-go' || lower === 'data-v' || EVENT_ATTR_RE.test(lower)
    );
  });
}

function slotMarkers(node, depth, isRoot) {
  const pad = '  '.repeat(depth);
  const markers = [];
  const id = getAttr(node, 'id');
  if (!isRoot && id) markers.push(`${pad}{/* SLOT:data id="${id}" */}`);
  if (!isRoot && isInteractive(node)) {
    markers.push(`${pad}{/* SLOT:event ${node.tag}${id ? `#${id}` : ''} */}`);
  }
  if (subtreeHasSample(node)) {
    markers.push(`${pad}{/* SLOT:data sample - not a production default */}`);
  }
  return markers.length ? `${markers.join('\n')}\n` : '';
}

function serializeElement(node, depth, isRoot, viewId) {
  const pad = '  '.repeat(depth);
  const extra = isRoot ? `data-prototype-view="${viewId}"` : null;
  const attrs = attributesString(node, extra);
  const lines = [];
  const childPad = '  '.repeat(depth + 1);
  const children = node.children ?? [];
  for (const [index, child] of children.entries()) {
    if (child.type === 'text') {
      const text = normalizeText(child.value);
      if (text) lines.push(childPad + text);
      else if (
        /^\s+$/.test(child.value) &&
        isInline(children[index - 1]) &&
        isInline(children[index + 1])
      ) {
        lines.push(`${childPad}{' '}`);
      }
    } else if (child.type === 'element') {
      lines.push(serializeElement(child, depth + 1, false, viewId));
    }
  }
  const markers = slotMarkers(node, isRoot ? depth + 1 : depth, isRoot);
  if (isRoot && markers) lines.unshift(markers.trimEnd());
  const prefix = isRoot ? '' : markers;
  if (lines.length === 0) return `${prefix}${pad}<${node.tag}${attrs} />`;
  return `${prefix}${pad}<${node.tag}${attrs}>\n${lines.join('\n')}\n${pad}</${node.tag}>`;
}

export function generateViewTsx(entry) {
  const spec = specFor(entry.id) ?? { component: componentName(entry.id) };
  return [
    '// AUTO-GENERATED by scripts/extract-prototype-views.mjs',
    `// Source: reference/learn-to-vibe-code-prototype.html (view ${entry.id})`,
    '// SCAFFOLD ONLY - DO NOT SHIP AS-IS.',
    '// Element nesting, accessibility structure, and prototype class names are',
    '// preserved. Replace every SLOT marker with a real data binding or handler.',
    '// Prototype sample values are illustrative, NOT production defaults.',
    "import type { ReactElement } from 'react';",
    '',
    `export type ${spec.component}Props = {`,
    '  // SLOT:props - declare the real data/state this view needs',
    '};',
    '',
    `export function ${spec.component}(_props: ${spec.component}Props): ReactElement {`,
    '  return (',
    serializeElement(entry.node, 2, true, entry.id),
    '  );',
    '}',
    '',
  ].join('\n');
}

export function buildMapping(entries) {
  const byId = new Map(entries.map((e) => [e.id, e]));
  return VIEW_SPECS.map((spec) => {
    const entry = byId.get(spec.id);
    return {
      id: spec.id,
      component: spec.component,
      route: spec.route,
      label: entry ? entry.label : '',
    };
  });
}

export function runCheck(source) {
  const entries = extractViews(source);
  const present = entries.map((e) => e.id);
  const presentSet = new Set(present);
  const missing = CANONICAL_VIEW_IDS.filter((id) => !presentSet.has(id));
  const extra = present.filter((id) => !CANONICAL_VIEW_IDS.includes(id));
  const orderMatches = JSON.stringify(present) === JSON.stringify(CANONICAL_VIEW_IDS);
  return {
    ok: missing.length === 0 && extra.length === 0 && orderMatches,
    present,
    missing,
    extra,
    orderMatches,
    mapping: buildMapping(entries),
  };
}
// The default CLI check validates ids; TSX generation is opt-in.
function parseArgs(argv) {
  const opts = {
    mode: 'check',
    ids: [],
    outDir: null,
    sourcePath: DEFAULT_SOURCE,
    json: false,
    help: false,
    error: null,
  };
  const takeValue = (flag, index) => {
    const value = argv[index + 1];
    if (!value || value.startsWith('--')) {
      opts.error = `Missing value for ${flag}`;
      return null;
    }
    return value;
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--check') opts.mode = 'check';
    else if (a === '--all') {
      opts.mode = 'generate';
      opts.ids = CANONICAL_VIEW_IDS.slice();
    } else if (a === '--view') {
      opts.mode = 'generate';
      const value = takeValue(a, i);
      if (value) opts.ids.push(value);
      i += 1;
    } else if (a === '--out') {
      const value = takeValue(a, i);
      if (value) opts.outDir = resolve(process.cwd(), value);
      i += 1;
    } else if (a === '--source') {
      const value = takeValue(a, i);
      if (value) opts.sourcePath = resolve(process.cwd(), value);
      i += 1;
    } else if (a === '--json') opts.json = true;
    else if (a === '--list') opts.mode = 'list';
    else if (a === '-h' || a === '--help') opts.help = true;
    else {
      opts.error = `Unknown argument: ${a}`;
    }
  }
  return opts;
}

function printCheck(result) {
  process.stdout.write(`Prototype view check: ${result.ok ? 'PASS' : 'FAIL'}\n`);
  process.stdout.write(
    `Views found: ${result.present.length}; canonical: ${CANONICAL_VIEW_IDS.length}\n`,
  );
  if (result.missing.length) process.stdout.write(`Missing: ${result.missing.join(', ')}\n`);
  if (result.extra.length) process.stdout.write(`Unexpected: ${result.extra.join(', ')}\n`);
  process.stdout.write(`Order matches canonical: ${result.orderMatches}\n`);
  for (const row of result.mapping) {
    process.stdout.write(
      `  ${row.id.padEnd(12)} -> ${row.component.padEnd(16)} ${row.route.padEnd(22)} ${row.label}\n`,
    );
  }
}

const USAGE = `Usage: extract-prototype-views.mjs [--check | --list] [--json]
       extract-prototype-views.mjs --all | --view <id> [--out <dir>] [--source <path>]
Options:
  --check        Verify the canonical 22 view ids and deterministic mapping (default).
  --list         Print the id -> component/route table.
  --json         Emit machine-readable output instead of text.
  --all          Generate TSX scaffolds for all 22 views (opt-in).
  --view <id>    Generate the TSX scaffold for a single view id (opt-in).
  --out <dir>    Write generated files as <Component>.tsx instead of stdout.
  --source <p>   Override the prototype path (default: reference/learn-to-vibe-code-prototype.html).
`;

export function main(argv) {
  const opts = parseArgs(argv);
  if (opts.help) {
    if (opts.error) process.stderr.write(`${opts.error}\n`);
    process.stdout.write(USAGE);
    return opts.error ? 2 : 0;
  }
  if (opts.error) {
    process.stderr.write(`${opts.error}\n${USAGE}`);
    return 2;
  }
  let source;
  try {
    source = readFileSync(opts.sourcePath, 'utf8');
  } catch {
    process.stderr.write(`Cannot read prototype: ${opts.sourcePath}\n`);
    return 2;
  }
  const entries = extractViews(source);
  const result = runCheck(source);
  if (opts.mode === 'check') {
    if (opts.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    else printCheck(result);
    return result.ok ? 0 : 1;
  }
  if (opts.mode === 'list') {
    if (opts.json) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    else {
      for (const row of result.mapping) {
        process.stdout.write(`${row.id}\t${row.component}\t${row.route}\t${row.label}\n`);
      }
    }
    return result.ok ? 0 : 1;
  }
  if (!result.ok) {
    printCheck(result);
    return 1;
  }
  const byId = new Map(entries.map((e) => [e.id, e]));
  const generated = [];
  for (const id of opts.ids) {
    const entry = byId.get(id);
    if (!entry) {
      process.stderr.write(`Unknown or absent view id: ${id}\n`);
      return 2;
    }
    generated.push({ id, component: specFor(id).component, code: generateViewTsx(entry) });
  }
  if (opts.outDir) {
    mkdirSync(opts.outDir, { recursive: true });
    for (const file of generated)
      writeFileSync(join(opts.outDir, `${file.component}.tsx`), file.code);
    process.stdout.write(`Wrote ${generated.length} file(s) to ${opts.outDir}\n`);
    return 0;
  }
  for (const file of generated) process.stdout.write(file.code);
  return 0;
}

const invokedDirectly =
  process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (invokedDirectly) process.exit(main(process.argv.slice(2)));
