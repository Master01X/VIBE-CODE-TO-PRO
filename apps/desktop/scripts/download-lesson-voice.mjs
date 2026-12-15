/**
 * Downloads the lesson voice outside the app, with the app's own pinned and checked file list.
 * Used where the packs are recorded:  node apps/desktop/scripts/download-lesson-voice.mjs <dir>
 * Run after `corepack pnpm build`.
 */
import { log } from 'node:console';
import { argv, exit } from 'node:process';
import { setTimeout } from 'node:timers/promises';
import { LessonVoiceStore } from '../dist/main/lesson-voice-store.js';

const rootDirectory = argv[2];
if (!rootDirectory) {
  log('Usage: download-lesson-voice.mjs <dir>');
  exit(1);
}
const store = new LessonVoiceStore({ rootDirectory, fetch: globalThis.fetch });
let status = await store.startDownload();
while (status.state === 'downloading') {
  await setTimeout(1000);
  status = await store.status();
}
if (status.state !== 'ready') {
  log(`The lesson voice could not be downloaded (${status.error}).`);
  exit(1);
}
log('Lesson voice ready.');
