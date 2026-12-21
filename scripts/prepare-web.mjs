import { cp, mkdir, access } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const output = join(root, 'www');
const files = [
  'index.html',
  'local-core.html',
  'knowledge.js',
  'manifest.webmanifest',
  'icon.svg',
  'sw.js'
];

await mkdir(output, { recursive: true });

for (const file of files) {
  const source = join(root, file);
  try {
    await access(source);
  } catch {
    throw new Error(`Required PULSE AI web asset is missing: ${file}`);
  }
  await cp(source, join(output, file));
}

console.log('Prepared the existing PULSE AI interface for iOS. No UI files were modified.');
