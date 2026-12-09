// Lance l'API (port 3000) et le front Vite (port 5173) en parallèle ; Ctrl+C arrête les deux.
import { spawn } from 'node:child_process';

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const apps = [
  { name: 'api  ', dir: 'backend' },
  { name: 'front', dir: 'frontend' },
];

const children = apps.map(({ name, dir }) => {
  const child = spawn(npm, ['--prefix', dir, 'run', 'dev'], { shell: process.platform === 'win32' });
  const prefix = (chunk) =>
    chunk
      .toString()
      .split('\n')
      .filter(Boolean)
      .map((line) => `[${name}] ${line}`)
      .join('\n');
  child.stdout.on('data', (d) => console.log(prefix(d)));
  child.stderr.on('data', (d) => console.error(prefix(d)));
  child.on('exit', (code) => {
    console.log(`[${name}] arrêté (code ${code})`);
    shutdown();
  });
  return child;
});

let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
console.log('TaskFlow : http://localhost:5173  (API sur http://localhost:3000/api)');
