import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const rootDir = process.cwd();
const backendDir = path.join(rootDir, 'motor_health_backend');
const frontendDir = path.join(rootDir, 'motor-health-dashboard');
const quiet = process.argv.includes('--quiet');

function log(message) {
  if (!quiet) {
    process.stdout.write(`${message}\n`);
  }
}

function run(command, args, options = {}) {
  const isWindowsCmd = process.platform === 'win32' && /\.(cmd|bat)$/i.test(command);
  const result = spawnSync(isWindowsCmd ? 'cmd.exe' : command, isWindowsCmd ? ['/d', '/s', '/c', command, ...args] : args, {
    cwd: options.cwd ?? rootDir,
    stdio: options.stdio ?? 'inherit',
    shell: false,
  });
  if (result.status !== 0) {
    throw new Error(`Command failed: ${command} ${args.join(' ')}`);
  }
}

function resolvePythonLauncher() {
  const candidates = process.platform === 'win32'
    ? [
        ['py', ['-3']],
        ['python', []],
      ]
    : [
        ['python3', []],
        ['python', []],
      ];

  for (const [command, prefixArgs] of candidates) {
    const probe = spawnSync(command, [...prefixArgs, '--version'], { stdio: 'ignore', shell: false });
    if (probe.status === 0) {
      return { command, prefixArgs };
    }
  }

  throw new Error('No Python launcher was found. Install Python 3 before running this workspace.');
}

function resolveVenvPython() {
  const windowsPath = path.join(backendDir, 'venv', 'Scripts', 'python.exe');
  const unixPath = path.join(backendDir, 'venv', 'bin', 'python');
  return existsSync(windowsPath) ? windowsPath : unixPath;
}

function ensureBackendEnvironment() {
  const venvPython = resolveVenvPython();
  if (!existsSync(venvPython)) {
    const launcher = resolvePythonLauncher();
    log('Creating backend virtual environment...');
    run(launcher.command, [...launcher.prefixArgs, '-m', 'venv', 'venv'], { cwd: backendDir });
  }

  const backendPython = resolveVenvPython();
  log('Installing backend dependencies...');
  run(backendPython, ['-m', 'pip', 'install', '-r', 'requirements.txt'], { cwd: backendDir });
}

function ensureFrontendEnvironment() {
  const nodeModulesPath = path.join(frontendDir, 'node_modules');
  if (!existsSync(nodeModulesPath)) {
    log('Installing frontend dependencies...');
    const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    run(npmCommand, ['install'], { cwd: frontendDir });
  }
}

try {
  ensureBackendEnvironment();
  ensureFrontendEnvironment();
  log('Workspace bootstrap complete.');
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}
