import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const consoleRoot = path.resolve(projectRoot, '..', 'ed-mining-assistant');
const source = path.join(consoleRoot, 'dist');
const destination = path.join(projectRoot, 'vendor', 'core');

if (!fs.existsSync(path.join(source, 'index.js'))) {
  throw new Error(`Console build not found at ${source}. Run npm run build in ed-mining-assistant first.`);
}

fs.rmSync(destination, { recursive: true, force: true });
fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.cpSync(source, destination, { recursive: true });
console.log(`Prepared console core from ${source}`);
