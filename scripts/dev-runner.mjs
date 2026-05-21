import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const rootDir = process.cwd();
const backendDir = path.join(rootDir, 'motor_health_backend');
const frontendDir = path.join(rootDir, 'motor-health-dashboard');
const bootstrapScript = path.join(rootDir, 'scripts', 'bootstrap.mjs');

function ensureEnvironment() {
  const backendPython = resolveVenvPython();
  const frontendNodeModules = path.join(frontendDir, 'node_modules');
  if (!existsSync(backendPython) || !existsSync(frontendNodeModules)) {
    const nodeCommand = process.execPath;
    const result = spawnSync(nodeCommand, [bootstrapScript], { cwd: rootDir, stdio: 'inherit', shell: false });
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }
  }
}

function resolveVenvPython() {
  const windowsPath = path.join(backendDir, 'venv', 'Scripts', 'python.exe');
  const unixPath = path.join(backendDir, 'venv', 'bin', 'python');
  return existsSync(windowsPath) ? windowsPath : unixPath;
}

function prefixedSpawn(label, command, args, cwd) {
  const isWindowsCmd = process.platform === 'win32' && /\.(cmd|bat)$/i.test(command);
  const child = spawn(isWindowsCmd ? 'cmd.exe' : command, isWindowsCmd ? ['/d', '/s', '/c', command, ...args] : args, {
    cwd,
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: false,
  });

  child.stdout.on('data', (chunk) => {
    process.stdout.write(`[${label}] ${chunk}`);
  });
  child.stderr.on('data', (chunk) => {
    process.stderr.write(`[${label}] ${chunk}`);
  });
  child.on('exit', (code) => {
    if (code && code !== 0) {
      process.stderr.write(`[${label}] exited with code ${code}\n`);
    }
  });

  return child;
}

ensureEnvironment();

const backendPython = resolveVenvPython();
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const backend = prefixedSpawn(
  'backend',
  backendPython,
  ['-m', 'uvicorn', 'app:app', '--reload', '--host', '0.0.0.0', '--port', '8000', '--ws-ping-interval', '600', '--ws-ping-timeout', '60'],
  backendDir,
);

const frontend = prefixedSpawn(
  'frontend',
  npmCommand,
  ['run', 'dev', '--', '--host', '0.0.0.0', '--port', '5173'],
  frontendDir,
);

function shutdown() {
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

process.stdout.write('Starting USB Motor Health Analysis Workstation...\n');
process.stdout.write('Frontend: http://localhost:5173\n');
process.stdout.write('Backend:  http://localhost:8000\n');
