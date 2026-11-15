import { readFileSync } from 'node:fs';
import { URL, fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const css = readFileSync(
  fileURLToPath(new URL('../apps/desktop/renderer/prototype-inline.css', import.meta.url)),
  'utf8',
);

it('scopes every extracted inline style to the production shell', () => {
  const rules = css.split('\n').filter((line) => line.trim().length > 0);
  expect(rules.length).toBeGreaterThan(0);
  expect(rules.every((rule) => rule.includes('#shell'))).toBe(true);
});
