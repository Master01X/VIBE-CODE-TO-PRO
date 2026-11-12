import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const rendererDirectory = new URL('../renderer/', import.meta.url);
const rendererHtml = readFileSync(new URL('index.html', rendererDirectory), 'utf8');
const rendererScript = readFileSync(new URL('index.js', rendererDirectory), 'utf8');

describe('renderer isolation', () => {
  it('runs without Node or Electron globals and fails closed if one appears', () => {
    const status = { textContent: '' };
    runInNewContext(rendererScript, { document: { querySelector: () => status } });
    expect(status.textContent).toBe('Isolated renderer ready.');

    expect(() =>
      runInNewContext(rendererScript, {
        document: { querySelector: () => status },
        process: {},
      }),
    ).toThrow('The renderer must not have direct Node.js or Electron access.');
    expect(rendererScript).not.toMatch(/\b(?:require|ipcRenderer)\s*\(/);
    expect(rendererScript).not.toMatch(/from\s+['"](?:node:|electron)/);
  });

  it('keeps CSP strict in the local renderer entry point', () => {
    const contentPolicy = rendererHtml.match(
      /Content-Security-Policy"[^>]+content="([^"]+)"/i,
    )?.[1];

    expect(contentPolicy).toBeDefined();
    expect(contentPolicy).toContain("default-src 'none'");
    expect(contentPolicy).toContain("script-src 'self'");
    expect(contentPolicy).toContain("object-src 'none'");
    expect(contentPolicy).not.toMatch(/unsafe-(?:eval|inline)/);
    expect(contentPolicy).not.toMatch(/\bhttps?:/);
    expect(rendererHtml).toContain('<script defer src="./index.js"></script>');
    expect(fileURLToPath(new URL('index.html', rendererDirectory))).toContain('renderer');
  });
});
