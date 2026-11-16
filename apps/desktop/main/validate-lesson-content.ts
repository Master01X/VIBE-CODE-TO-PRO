import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLessonCatalog } from './lesson-content.js';

const currentDirectory = dirname(fileURLToPath(import.meta.url));
const lessonDirectory = join(currentDirectory, '..', 'content', 'lessons');

void loadLessonCatalog(lessonDirectory)
  .then((lessons) => {
    console.info(`Validated ${lessons.length} local lesson files.`);
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Lesson content validation failed.');
    process.exitCode = 1;
  });
