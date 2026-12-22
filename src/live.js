import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CONFIG_DIR } from './config.js';
import { getHead, lastReflogAction, getCommits, gitDir } from './git.js';
import { roastLive } from './roast.js';
import { clean } from './print.js';
import * as ui from './print.js';

const LIVE_DIR = path.join(CONFIG_DIR, 'live');
const CLI = fileURLToPath(new URL('../bin/roast.js', import.meta.url));

export function statePaths(root) {
  const id = crypto.createHash('sha1').update(root).digest('hex').slice(0, 10);
  return {
    id,
    pidFile: path.join(LIVE_DIR, `${id}.pid`),
    logFile: path.join(LIVE_DIR, `${id}.log`),
    lockFile: path.join(LIVE_DIR, `${id}.lock`),
  };
}

function startToken(pid = process.pid) {
  if (process.platform !== 'linux') return '';
  try {
    const stat = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
    return stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19] || '';
  } catch {
    return '';
  }
}

function readPidFile(file) {
  try {
    const [line, token] = fs.readFileSync(file, 'utf8').trim().split('\n');
    const pid = Number(line);
    return pid > 0 ? { pid, token: token || '' } : null;
  } catch {
    return null;
  }
}

function alive(pid, token) {
  try {
    process.kill(pid, 0);
    if (token && process.platform === 'linux') return startToken(pid) === token;
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

export function status(root) {
  const paths = statePaths(root);
  const entry = readPidFile(paths.pidFile);
  const pid = entry?.pid ?? null;
  return { ...paths, pid, running: Boolean(pid) && alive(pid, entry.token) };
}

export async function start(root, flags) {
  let s = status(root);
  if (s.running) return { already: true, ...s };

  fs.mkdirSync(LIVE_DIR, { recursive: true });
  let lockFd;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      if (fs.existsSync(s.lockFile) && Date.now() - fs.statSync(s.lockFile).mtimeMs > 10_000) {
        fs.unlinkSync(s.lockFile);
      }
      lockFd = fs.openSync(s.lockFile, 'wx');
      break;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      if (attempt === 1) return { locked: true, ...s };
      await new Promise((r) => setTimeout(r, 100));
      s = status(root);
      if (s.running) return { already: true, ...s };
    }
  }

  try {
    const out = fs.openSync(s.logFile, 'a');
    const args = [CLI, 'git', 'live', '--daemon', '--repo', root];
    for (const k of ['intensity', 'provider', 'model']) if (flags[k]) args.push(`--${k}`, String(flags[k]));
    for (const k of ['no-ai', 'no-notify']) if (flags[k]) args.push(`--${k}`);

    let exited = false;
    const child = spawn(process.execPath, args, {
      detached: true,
      stdio: ['ignore', out, out],
      cwd: root,
      windowsHide: true,
    });
    child.on('exit', () => {
      exited = true;
    });
    child.unref();
    fs.closeSync(out);

    for (let i = 0; i < 100; i++) {
      const entry = readPidFile(s.pidFile);
      if (entry?.pid === child.pid) {
        return { already: false, ...status(root), pid: child.pid };
      }
      if (exited) return { failed: true, ...s, pid: child.pid };
      await new Promise((r) => setTimeout(r, 50));
    }
    return { failed: true, ...s, pid: child.pid };
  } finally {
    try {
      fs.closeSync(lockFd);
      fs.unlinkSync(s.lockFile);
    } catch {}
  }
}

export function stop(root) {
  const s = status(root);
  try {
    fs.unlinkSync(s.pidFile);
  } catch {}
  if (!s.running) return false;
  try {
    process.kill(s.pid, 'SIGTERM');
  } catch {}
  return true;
}

export function tailLog(root, { lines = 40, follow = false } = {}) {
  const { logFile } = statePaths(root);
  if (!fs.existsSync(logFile)) return ui.warn('No log yet. Start the watcher with: roast git live start');

  const content = fs.readFileSync(logFile, 'utf8');
  process.stdout.write(content.split('\n').slice(-lines - 1).join('\n'));
  if (!follow) return;

  let pos = Buffer.byteLength(content);
  setInterval(() => {
    try {
      const size = fs.statSync(logFile).size;
      if (size < pos) pos = 0;
      if (size === pos) return;
      const fd = fs.openSync(logFile, 'r');
      const buf = Buffer.alloc(size - pos);
      try {
        fs.readSync(fd, buf, 0, buf.length, pos);
      } finally {
        fs.closeSync(fd);
      }
      pos = size;
      process.stdout.write(buf.toString('utf8'));
    } catch (e) {
      ui.warn(`log follow: ${e.message}`);
    }
  }, 500);
}

function notify(title, body) {
  const safe = (s) => clean(s).replace(/\r?\n/g, ' ').slice(0, 400);
  const t = safe(title);
  const text = safe(body);
  const done = () => {};
  if (process.platform === 'linux') {
    execFile('notify-send', ['-a', 'roast-commits', t, text], done);
  } else if (process.platform === 'darwin') {
    const esc = (s) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    execFile('osascript', ['-e', `display notification "${esc(text)}" with title "${esc(t)}"`], done);
  } else if (process.platform === 'win32') {
    const script = [
      '[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null',
      '$t = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)',
      '$n = $t.GetElementsByTagName("text")',
      '$n.Item(0).AppendChild($t.CreateTextNode($env:ROAST_TITLE)) | Out-Null',
      '$n.Item(1).AppendChild($t.CreateTextNode($env:ROAST_BODY)) | Out-Null',
      "$id = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe'",
      '[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($id).Show([Windows.UI.Notifications.ToastNotification]::new($t))',
    ].join('; ');
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { env: { ...process.env, ROAST_TITLE: t, ROAST_BODY: text }, windowsHide: true },
      done,
    );
  }
}

export function watch({ root, flags, daemon, opts }) {
  const { pidFile } = statePaths(root);

  let last = getHead(root);

  if (daemon) {
    fs.mkdirSync(LIVE_DIR, { recursive: true });
    fs.writeFileSync(pidFile, `${process.pid}\n${startToken()}`);
    const cleanup = () => {
      try {
        const entry = readPidFile(pidFile);
        if (entry?.pid === process.pid) fs.unlinkSync(pidFile);
      } catch {}
      process.exit(0);
    };
    process.on('SIGTERM', cleanup);
    process.on('SIGINT', cleanup);
  } else {
    process.on('SIGINT', () => process.exit(0));
  }

  let busy = false;
  let again = false;

  async function handle(head) {
    const [commit] = getCommits({ cwd: root, count: 1, rev: head, noMerges: false });
    if (!commit) return;
    const context = getCommits({ cwd: root, count: 6 });
    const result = await roastLive({ commit, context, ...opts });
    ui.printLiveRoast(commit, result);
    if (daemon && !flags['no-notify']) notify(`🔥 ${commit.short} ${ui.trunc(commit.subject, 50)}`, result.text);
  }

  async function check() {
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    try {
      do {
        again = false;
        const head = getHead(root);
        if (!head || head === last) continue;
        last = head;
        if (!(lastReflogAction(root) || '').startsWith('commit')) continue;
        await handle(head);
      } while (again);
    } catch (err) {
      console.error(`watcher error: ${clean(err.message)}`);
    } finally {
      busy = false;
    }
  }

  try {
    fs.watch(path.join(gitDir(root), 'logs'), (_event, name) => {
      if (!name || name === 'HEAD') check();
    });
  } catch {}
  setInterval(check, 2000);

  console.log(`${ui.dim(`[${new Date().toLocaleTimeString()}]`)} watching ${root}`);
}
