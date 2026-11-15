import { createHash } from 'node:crypto';
import console from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'reference', 'learn-to-vibe-code-prototype.html');
const cssPath = path.join(root, 'apps', 'desktop', 'renderer', 'prototype-inline.css');
const mapPath = path.join(root, 'docs', 'design', 'inline-style-map.json');
const mode = process.argv[2];
const expectedOccurrenceCount = 465;
const expectedClassCount = 200;
const cssScope = ':is(#app, #shell, .lesson-player)';

if (mode !== '--check' && mode !== '--write') {
  throw new Error('Usage: node scripts/extract-prototype-inline-styles.mjs --check|--write');
}

const prototype = await readFile(sourcePath, 'utf8');
const dynamicDefinitions = new Map([
  [
    'width:${(i+1)/n*100}%',
    {
      className: 'inline-progress-width',
      kind: 'progress',
      css: `${cssScope}.inline-progress-width,${cssScope} .inline-progress-width{width:var(--progress-width)}`,
      runtime: 'Set --progress-width to the resolved percentage.',
    },
  ],
  [
    'width:${pct}%',
    {
      className: 'inline-progress-width',
      kind: 'progress',
      css: `${cssScope}.inline-progress-width,${cssScope} .inline-progress-width{width:var(--progress-width)}`,
      runtime: 'Set --progress-width to the resolved percentage.',
    },
  ],
  [
    "border-color:var(--${ok?'ok':'er'})",
    {
      className: 'inline-score-state',
      kind: 'score-state',
      css: `${cssScope}.inline-score-state[data-result="pass"],${cssScope} .inline-score-state[data-result="pass"]{border-color:var(--ok)}\n${cssScope}.inline-score-state[data-result="revise"],${cssScope} .inline-score-state[data-result="revise"]{border-color:var(--er)}`,
      runtime: 'Set data-result to pass or revise.',
    },
  ],
]);
const inlineStylePattern = /(?:^|\s)style\s*=\s*(["'])(.*?)\1/gs;
const occurrences = [];
const groups = new Map();

function classNameFor(styleValue) {
  const colon = styleValue.indexOf(':');
  const property = colon < 0 ? 'style' : styleValue.slice(0, colon).trim();
  const value = colon < 0 ? '' : styleValue.slice(colon + 1).trim();
  const slug = `${property}-${value}`
    .toLowerCase()
    .replace(/var\(--[^)]*\)/g, 'var')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  const digest = createHash('sha256').update(styleValue).digest('hex').slice(0, 10);

  return `inline-${slug || 'style'}-${digest}`;
}

function sourceContext(source, offset) {
  const tagStart = source.lastIndexOf('<', offset);
  const tagEnd = source.indexOf('>', offset);

  if (tagStart < 0 || tagEnd < 0) {
    throw new Error(`Could not find an opening tag for inline style at offset ${offset}.`);
  }

  const openingTag = source.slice(tagStart, tagEnd + 1);
  const tagName = openingTag.match(/^<\s*([\w:-]+)/)?.[1];

  if (!tagName) {
    throw new Error(`Could not determine an element tag for inline style at offset ${offset}.`);
  }

  const id = openingTag.match(/\bid\s*=\s*(["'])(.*?)\1/i)?.[2] ?? null;
  const classes = openingTag.match(/\bclass\s*=\s*(["'])(.*?)\1/i)?.[2] ?? null;

  return { tagName, id, classes };
}

for (const match of prototype.matchAll(inlineStylePattern)) {
  const sourceValue = match[2];
  const dynamic = dynamicDefinitions.get(sourceValue);

  if (sourceValue.includes('${') && !dynamic) {
    const line = prototype.slice(0, match.index).split('\n').length;
    throw new Error(
      `Unsupported dynamic inline style at ${path.relative(root, sourcePath)}:${line}.`,
    );
  }

  const kind = dynamic?.kind ?? 'static';
  const className = dynamic?.className ?? classNameFor(sourceValue);
  const line = prototype.slice(0, match.index).split('\n').length;
  const context = sourceContext(prototype, match.index);
  const occurrence = { line, ...context, sourceValue, className };
  occurrences.push(occurrence);

  let group = groups.get(className);

  if (!group) {
    group = { className, kind, sourceValues: new Set(), occurrences: [] };
    groups.set(className, group);
  } else if (group.kind !== kind || (kind === 'static' && !group.sourceValues.has(sourceValue))) {
    throw new Error(`Inline style class collision for ${className}.`);
  }

  group.sourceValues.add(sourceValue);
  group.occurrences.push(occurrence);
}

if (occurrences.length !== expectedOccurrenceCount) {
  throw new Error(
    `Expected ${expectedOccurrenceCount} inline style attributes; found ${occurrences.length}.`,
  );
}

if (groups.size !== expectedClassCount) {
  throw new Error(`Expected ${expectedClassCount} inline-style classes; found ${groups.size}.`);
}

const cssRules = [];
const mapEntries = [];

for (const group of groups.values()) {
  const sourceValues = [...group.sourceValues];
  const dynamic = group.kind === 'static' ? null : dynamicDefinitions.get(sourceValues[0]);
  const rule = dynamic
    ? dynamic.css
    : `${cssScope}.${group.className},${cssScope} .${group.className}{${sourceValues[0]}}`;

  cssRules.push(rule);
  mapEntries.push({
    className: group.className,
    kind: group.kind,
    sourceValues,
    count: group.occurrences.length,
    ...(dynamic ? { runtime: dynamic.runtime } : {}),
    occurrences: group.occurrences.map(({ line, tagName, id, classes }) => [
      line,
      tagName,
      id,
      classes,
    ]),
  });
}

const staticOccurrenceCount = occurrences.filter(
  (occurrence) => !dynamicDefinitions.has(occurrence.sourceValue),
).length;
const map = {
  source: 'reference/learn-to-vibe-code-prototype.html',
  stylesheet: 'apps/desktop/renderer/prototype-inline.css',
  occurrenceFields: ['line', 'tagName', 'id', 'classes'],
  attributeCount: occurrences.length,
  staticAttributeCount: staticOccurrenceCount,
  dynamicAttributeCount: occurrences.length - staticOccurrenceCount,
  generatedClassCount: groups.size,
  classes: mapEntries,
};
const extractedCss = `${cssRules.join('\n')}\n`;
const extractedMap = `{\n  "source": ${JSON.stringify(map.source)}, "stylesheet": ${JSON.stringify(map.stylesheet)}, "occurrenceFields": ${JSON.stringify(map.occurrenceFields)}, "attributeCount": ${map.attributeCount}, "staticAttributeCount": ${map.staticAttributeCount}, "dynamicAttributeCount": ${map.dynamicAttributeCount}, "generatedClassCount": ${map.generatedClassCount},\n  "classes": {\n${mapEntries
  .map((entry) => `    ${JSON.stringify(entry.className)}: ${JSON.stringify(entry)}`)
  .join(',\n')}\n  }\n}\n`;

if (mode === '--write') {
  await mkdir(path.dirname(cssPath), { recursive: true });
  await mkdir(path.dirname(mapPath), { recursive: true });
  await writeFile(cssPath, extractedCss, 'utf8');
  await writeFile(mapPath, extractedMap, 'utf8');
  console.log(
    `Wrote ${map.attributeCount} inline-style occurrences as ${map.generatedClassCount} classes.`,
  );
} else {
  let currentCss;
  let currentMap;

  try {
    [currentCss, currentMap] = await Promise.all([
      readFile(cssPath, 'utf8'),
      readFile(mapPath, 'utf8'),
    ]);
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error('Generated inline CSS or map is missing; run with --write first.', {
        cause: error,
      });
    }

    throw error;
  }

  if (currentCss !== extractedCss || currentMap !== extractedMap) {
    throw new Error('Generated inline CSS or source map differs; run with --write to refresh.');
  }

  console.log(
    `Inline-style map matches: ${map.attributeCount} occurrences and ${map.generatedClassCount} classes.`,
  );
}
