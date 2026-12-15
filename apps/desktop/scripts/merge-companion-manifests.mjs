/**
 * Joins week packs that were recorded on separate machines into one release folder:
 *   node apps/desktop/scripts/merge-companion-manifests.mjs <dir with one folder per week> <out>
 *     [manifest.json of the release]   keeps the weeks that were not recorded this time
 * Every pack is checked against its manifest before it is copied.
 */
import { log } from 'node:console';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { argv } from 'node:process';

const [, , source, output, released] = argv;
await mkdir(output, { recursive: true });
let merged;
for (const folder of await readdir(source)) {
  const manifest = JSON.parse(await readFile(join(source, folder, 'manifest.json'), 'utf8'));
  merged ??= { ...manifest, weeks: [] };
  if (manifest.fingerprint !== merged.fingerprint) throw new Error(`${folder}: other course.`);
  for (const week of manifest.weeks) {
    const pack = await readFile(join(source, folder, week.file));
    const sha256 = createHash('sha256').update(pack).digest('hex');
    if (sha256 !== week.sha256) throw new Error(`${week.file} is damaged.`);
    await writeFile(join(output, week.file), pack);
    merged.weeks.push(week);
  }
}
if (released) {
  const before = JSON.parse(await readFile(released, 'utf8'));
  if (before.fingerprint !== merged.fingerprint) throw new Error('The release is another course.');
  const recorded = new Set(merged.weeks.map(({ week }) => week));
  merged.weeks.push(...before.weeks.filter(({ week }) => !recorded.has(week)));
}
merged.weeks.sort((a, b) => a.week - b.week);
await writeFile(join(output, 'manifest.json'), `${JSON.stringify(merged, null, 2)}\n`);
log(`${merged.weeks.length} weeks: ${merged.weeks.map(({ week }) => week).join(', ')}`);
