import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { ScriptTarget, transpileModule } from 'typescript';
import { describe, expect, it } from 'vitest';
import {
  CANONICAL_VIEW_IDS,
  VIEW_SPECS,
  componentName,
  extractViews,
  generateViewTsx,
  routePath,
  runCheck,
} from './extract-prototype-views.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const script = fileURLToPath(new URL('./extract-prototype-views.mjs', import.meta.url));
const source = readFileSync(
  new URL('../reference/learn-to-vibe-code-prototype.html', import.meta.url),
  'utf8',
);
const views = extractViews(source);
const codes = new Map(views.map((entry) => [entry.id, generateViewTsx(entry)]));
const cli = (args) => spawnSync('node', [script, ...args], { cwd: root, encoding: 'utf8' });

describe('prototype view extraction', () => {
  it('finds the 22 canonical views in order and builds a stable route/component map', () => {
    expect(views.map(({ id }) => id)).toEqual(CANONICAL_VIEW_IDS);
    expect(runCheck(source).ok).toBe(true);
    const first = runCheck(source);
    expect(first.mapping).toHaveLength(22);
    expect(first.mapping).toEqual(runCheck(source).mapping);
    expect(VIEW_SPECS.map(({ id }) => id)).toEqual(CANONICAL_VIEW_IDS);
    expect(componentName('v-p2a')).toBe('Phase2AView');
    expect(componentName('v-cross')).toBe('CrossToolsView');
    expect(routePath('v-lesson')).toBe('#/lesson/:dayId');
  });

  it('reports a renamed view as missing and unexpected', () => {
    const result = runCheck(source.replace('id="v-home"', 'id="v-home-missing"'));
    expect(result.ok).toBe(false);
    expect(result.missing).toContain('v-home');
    expect(result.extra).toContain('v-home-missing');
    expect(result.orderMatches).toBe(false);
  });

  it('transpiles all 22 generated scaffolds and preserves prototype markup', () => {
    for (const code of codes.values()) {
      expect(
        transpileModule(code, {
          compilerOptions: { jsx: 4, target: ScriptTarget.ES2022 },
          reportDiagnostics: true,
        }).diagnostics,
      ).toEqual([]);
    }
    const home = codes.get('v-home');
    expect(home).toContain('data-prototype-view="v-home"');
    expect(home).toContain('className="sp bar ok"');
    expect(home).toContain('<div className="bar">');
    expect(home).toContain('style={{');
    expect(home).toContain("flexDirection: 'column'");
    expect(home).toContain('✓');
    expect(home).not.toContain(' hidden');
    expect(home).not.toContain('&#10003;');
  });

  it('converts React attributes, quotes significant values, and strips inline handlers', () => {
    const markup = [
      '<section class="view" id="v-test" aria-label="Test view">',
      '<label for="e1">Label</label><input id="e1" tabindex="0" placeholder="a&quot;b">',
      '<p>Hello <em>wide</em> <strong>world</strong> now</p>',
      '<svg viewBox="0 0 24 24" stroke-width="1.8"><path d="M0 0"/></svg>',
      '<button onclick="go()">Go</button></section>',
    ].join('');
    const code = generateViewTsx(extractViews(markup)[0]);
    expect(code).toContain('export function TestView(');
    expect(code).toContain('htmlFor="e1"');
    expect(code).toContain('tabIndex="0"');
    expect(code).toContain('placeholder={"a\\"b"}');
    expect(code).toContain('strokeWidth="1.8"');
    expect(code).toContain('{"Hello "}');
    expect(code).toContain("{' '}");
    expect(code).toContain('{" now"}');
    expect(code).not.toMatch(/onclick|go\(\)/i);
  });

  it('marks interactive controls and sample data as slots', () => {
    expect(codes.get('v-home')).toContain('{/* SLOT:event button');
    expect(codes.get('v-setup')).toContain('{/* SLOT:data id="k1" */}');
    expect(codes.get('v-setup')).toContain('SLOT:data sample - not a production default');
    expect([...codes.values()].every((code) => code.includes('SLOT:'))).toBe(true);
  });

  it('checks, lists, and generates through the CLI; rejects invalid input', () => {
    const check = cli(['--check']);
    expect(check.status).toBe(0);
    expect(check.stdout).toContain('Prototype view check: PASS');
    expect(cli(['--list']).stdout).toContain('v-home\tHomeView');
    expect(cli(['--view', 'v-home']).stdout).toContain('export function HomeView(');
    expect(cli(['--unknown']).status).toBe(2);
    expect(cli(['--view', 'v-nope']).status).toBe(2);
    expect(cli(['--source']).status).toBe(2);
  });
});
