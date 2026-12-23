/**
 * Fills the recorder's cache from finished week packs, so build-companion-audio.mjs only records
 * chapters whose text changed:  node apps/desktop/scripts/seed-companion-cache.mjs <packs dir>
 * [<cache dir>]
 */
import { log } from 'node:console';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { argv } from 'node:process';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [, , packs, cache = join(here, '..', '..', '..', 'companion-audio', 'cache')] = argv;
await mkdir(cache, { recursive: true });
let count = 0;
for (const file of (await readdir(packs)).filter((name) => name.endsWith('.vlp'))) {
  const pack = await readFile(join(packs, file));
  if (pack.toString('ascii', 0, 4) !== 'VLP1') throw new Error(`${file} is not a week pack.`);
  const clips = 8 + pack.readUInt32LE(4);
  const { lessons } = JSON.parse(pack.toString('utf8', 8, clips));
  for (const { chapters } of Object.values(lessons)) {
    for (const { offset, length, hash, seconds, starts, levels } of Object.values(chapters)) {
      const start = clips + offset;
      await writeFile(join(cache, `${hash}.ogg`), pack.subarray(start, start + length));
      await writeFile(join(cache, `${hash}.json`), JSON.stringify({ seconds, starts, levels }));
      count += 1;
    }
  }
}
log(`${count} recorded chapters can be used again.`);
