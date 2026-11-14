import { cp, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageDirectory = dirname(fileURLToPath(import.meta.url));
const source = join(packageDirectory, 'src', 'migrations');
const destination = join(packageDirectory, 'dist', 'src', 'migrations');

await mkdir(destination, { recursive: true });
await cp(source, destination, { recursive: true, force: true });
