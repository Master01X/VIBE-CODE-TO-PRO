import console from 'node:console';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'reference', 'learn-to-vibe-code-prototype.html');
const outputPath = path.join(root, 'apps', 'desktop', 'renderer', 'prototype-player.css');
const mode = process.argv[2];

if (mode !== '--check' && mode !== '--write') {
  throw new Error('Usage: node scripts/extract-prototype-player-css.mjs --check|--write');
}

const prototype = await readFile(sourcePath, 'utf8');
const playerStrings = [...prototype.matchAll(/\bconst\s+CSSTXT\s*=\s*("(?:\\.|[^"\\])*")/g)];

if (playerStrings.length !== 1) {
  throw new Error(`Expected exactly one player CSSTXT string; found ${playerStrings.length}`);
}

let playerCss;

try {
  playerCss = JSON.parse(playerStrings[0][1]);
} catch (error) {
  throw new Error('Could not decode the player CSSTXT string literal.', {
    cause: error,
  });
}

if (!playerCss.startsWith(':host{') || (playerCss.match(/:host\b/g) ?? []).length !== 1) {
  throw new Error('Expected one leading :host rule in player CSSTXT.');
}

const scopedCss = playerCss.replace(/^:host\b/, '.lesson-player');
const extractedCss = `@scope (.lesson-player) {\n${scopedCss.replace(/\n+$/, '')}\n}\n`;

if (mode === '--write') {
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, extractedCss, 'utf8');
  console.log(`Wrote ${path.relative(root, outputPath)}`);
} else {
  let currentCss;

  try {
    currentCss = await readFile(outputPath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`${path.relative(root, outputPath)} is missing; run with --write first.`, {
        cause: error,
      });
    }

    throw error;
  }

  if (currentCss !== extractedCss) {
    throw new Error(
      `${path.relative(root, outputPath)} differs from scoped player CSSTXT; run with --write`,
    );
  }

  console.log('Scoped player stylesheet matches the source exactly.');
}
