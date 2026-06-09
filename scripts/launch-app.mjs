import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const executable = path.join(projectRoot, 'release', 'win-unpacked', 'ED Mining Assistant.exe');

if (!fs.existsSync(executable)) {
  throw new Error('Packaged app not found. Run npm run package first.');
}

const child = spawn(executable, [], {
  cwd: path.dirname(executable),
  detached: true,
  stdio: 'ignore'
});
child.unref();
