import { readFile, mkdir, writeFile } from 'node:fs/promises';
import console from 'node:console';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import process from 'node:process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'reference', 'learn-to-vibe-code-prototype.html');
const outputPath = path.join(root, 'apps', 'desktop', 'renderer', 'prototype.css');
const mode = process.argv[2];

if (mode !== '--check' && mode !== '--write') {
  throw new Error('Usage: node scripts/extract-prototype-main-css.mjs --check|--write');
}

const html = await readFile(sourcePath, 'utf8');
const documentMarkup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
const styleBlocks = [...documentMarkup.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/gi)];

if (styleBlocks.length !== 1) {
  throw new Error(`Expected exactly one prototype <style> block; found ${styleBlocks.length}`);
}

const extractedCss = styleBlocks[0][1];

if (mode === '--write') {
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, extractedCss, 'utf8');
  console.log(`Wrote ${path.relative(root, outputPath)}`);
} else {
  const currentCss = await readFile(outputPath, 'utf8');

  if (currentCss !== extractedCss) {
    throw new Error(
      `${path.relative(root, outputPath)} differs from the prototype stylesheet; run with --write`,
    );
  }

  console.log('Prototype stylesheet matches the source exactly.');
}
