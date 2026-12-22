import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dirs = ['bin', 'src', 'src/commands', 'scripts', 'test'];
let count = 0;

for (const dir of dirs) {
  for (const name of fs.readdirSync(path.join(root, dir))) {
    if (!name.endsWith('.js')) continue;
    execFileSync(process.execPath, ['--check', path.join(root, dir, name)], { stdio: 'inherit' });
    count += 1;
  }
}
console.log(`Syntax OK (${count} files)`);
