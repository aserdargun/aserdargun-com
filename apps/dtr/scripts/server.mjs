import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const statePath = path.join(root, '.codex/server.json');
const port = 8057;
function listeners() {
  try {
    return execFileSync('lsof', ['-tiTCP:' + port, '-sTCP:LISTEN'], { encoding: 'utf8' })
      .trim()
      .split('\n')
      .filter(Boolean)
      .map(Number);
  } catch {
    return [];
  }
}
function cwd(pid) {
  try {
    const output = execFileSync('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'], {
      encoding: 'utf8',
    });
    return output
      .split('\n')
      .find((x) => x.startsWith('n'))
      ?.slice(1);
  } catch {
    return undefined;
  }
}
function command(pid) {
  try {
    return execFileSync('ps', ['-p', String(pid), '-o', 'command='], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}
const operation = process.argv[2];
const pids = listeners();
if (operation === 'status') {
  console.log(
    pids.length ? pids.map((pid) => ({ pid, cwd: cwd(pid), owned: cwd(pid) === root })) : 'Stopped',
  );
} else if (operation === 'stop') {
  if (!fs.existsSync(statePath)) {
    console.log('No managed DTR server. No process stopped.');
    process.exit(0);
  }
  const record = JSON.parse(fs.readFileSync(statePath, 'utf8'));
  const managed =
    record.root === root &&
    cwd(record.pid) === root &&
    command(record.pid).includes(path.join(root, 'node_modules/vite/bin/vite.js'));
  if (!managed) {
    console.log('Saved process not owned by this checkout; no process stopped.');
    process.exitCode = 1;
  } else {
    process.kill(record.pid, 'SIGTERM');
    fs.unlinkSync(statePath);
    console.log('Stopped DTR PID ' + record.pid);
  }
} else if (operation === 'start') {
  if (pids.length) {
    if (pids.every((pid) => cwd(pid) === root)) {
      console.log('DTR already running: http://127.0.0.1:' + port);
      process.exit(0);
    }
    throw new Error('Port ' + port + ' belongs to another process. Nothing was stopped.');
  }
  fs.mkdirSync(path.join(root, '.codex'), { recursive: true });
  const fd = fs.openSync(path.join(root, '.codex/server.log'), 'a');
  const child = spawn(
    process.execPath,
    [
      path.join(root, 'node_modules/vite/bin/vite.js'),
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
    ],
    { cwd: root, detached: true, stdio: ['ignore', fd, fd] },
  );
  child.unref();
  fs.closeSync(fd);
  fs.writeFileSync(statePath, JSON.stringify({ pid: child.pid, root, port }));
  let ready = false;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 100));
    try {
      const response = await fetch('http://127.0.0.1:' + port);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      // the preview is not listening yet; keep polling
    }
  }
  if (!ready) throw new Error('DTR did not become ready. Inspect .codex/server.log.');
  console.log('DTR ready: http://127.0.0.1:' + port + ' (PID ' + child.pid + ')');
} else throw new Error('Usage: node scripts/server.mjs start|stop|status');
