import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const cli = path.join(root, 'bin/roast.js');
const run = (args, opts = {}) =>
  spawnSync(process.execPath, [cli, ...args], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ROAST_NO_AI: '1', NO_COLOR: '1' },
    ...opts,
  });

test('--version prints package version', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(run(['--version']).stdout.trim(), pkg.version);
});

test('--help documents command and git modes', () => {
  const out = run(['--help']).stdout;
  assert.match(out, /roast run/);
  assert.match(out, /roast git history/);
  assert.match(out, /roast init/);
});

test('roast <command> roasts without running it', () => {
  const r = run(['touch', 'should-not-exist.txt']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /touch should-not-exist\.txt/);
  assert.equal(fs.existsSync(path.join(root, 'should-not-exist.txt')), false);
});

test('unknown-command flags are preserved', () => {
  const r = run(['git', 'push', '--force', 'origin', 'main']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /git push --force origin main/);
  assert.match(r.stdout, /force push/i);
});

test('roast this preserves command flags', () => {
  const r = run(['this', 'npm', 'install', '-g', 'foo']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /npm install -g foo/);
});

test('roast run executes command, then roasts after output', () => {
  const r = run(['run', '--', 'sh', '-c', 'echo FIRST; echo SECOND; exit 4']);
  assert.equal(r.status, 4);
  const out = r.stdout;
  assert.ok(out.indexOf('FIRST') < out.indexOf('SECOND'));
  assert.ok(out.indexOf('SECOND') < out.indexOf('🔥'));
  assert.match(out, /exit 4/);
  assert.match(out, /exited 4/);
});

test('roast git history works with legacy history alias', () => {
  const r = run(['git', 'history', '-n', '3']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /history mode/);
  assert.match(r.stdout, /shame score/);
  const legacy = run(['history', '-n', '3']);
  assert.equal(legacy.status, 0);
  assert.match(legacy.stdout, /history mode/);
});

test('roast git live start/status/stop round-trip', () => {
  const start = run(['git', 'live', 'start', '--no-ai']);
  assert.equal(start.status, 0);
  assert.match(start.stdout, /Started background watcher/);
  const status = run(['git', 'live', 'status']);
  assert.equal(status.status, 0);
  assert.match(status.stdout, /running \(pid/);
  const stop = run(['git', 'live', 'stop']);
  assert.equal(stop.status, 0);
  assert.match(stop.stdout, /Stopped/);
});

test('roast init prints valid-looking bash and zsh hooks', () => {
  const bash = run(['init', 'bash']).stdout;
  const zsh = run(['init', 'zsh']).stdout;
  assert.match(bash, /PROMPT_COMMAND/);
  assert.match(bash, /ROAST_EXIT/);
  assert.match(zsh, /add-zsh-hook precmd/);
  assert.match(zsh, /ROAST_SILENT/);
});

test('roast config show and path work', () => {
  const show = run(['config', 'show']);
  assert.equal(show.status, 0);
  assert.match(show.stdout, /intensity:/);
  assert.equal(run(['config', 'path']).status, 0);
});

test('parse errors exit cleanly', () => {
  const r = run(['--intensity']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /✖ option --intensity requires a value/);
  const b = run(['--no-ai=maybe']);
  assert.equal(b.status, 1);
  assert.match(b.stderr, /✖ --no-ai expects true or false/);
});

test('config and init --help print help', () => {
  const c = run(['config', '--help']);
  assert.equal(c.status, 0);
  assert.match(c.stdout, /roast run/);
  const i = run(['init', '-h']);
  assert.equal(i.status, 0);
  assert.match(i.stdout, /roast init/);
});

test('corrupted config does not block config repair', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'roast-test-'));
  fs.writeFileSync(path.join(home, 'config.json'), JSON.stringify({ intensity: 'bogus' }));
  const env = { ...process.env, ROAST_HOME: home };
  const set = run(['config', 'set', 'intensity', 'mild'], { env });
  assert.equal(set.status, 0);
  const show = run(['config', 'show'], { env });
  assert.equal(show.status, 0);
  assert.match(show.stdout, /intensity: mild/);
  fs.rmSync(home, { recursive: true, force: true });
});

test('roast run propagates signal exit codes', () => {
  const r = run(['run', '--', 'sh', '-c', 'kill -TERM $$']);
  assert.equal(r.status, 143);
  assert.match(r.stdout, /exit 143/);
});

test('ANSI/control bytes are stripped from roasts', () => {
  const r = run(['this', 'echo', '\x1b[31mRED\x1b[0m\nsecret']);
  assert.equal(r.status, 0);
  assert.equal(r.stdout.includes('\x1b'), false);
  assert.match(r.stdout, /secret/);
});

test('bash hook is idempotent and roasts once', () => {
  const script = [
    `source <(${process.execPath} ${cli} init bash)`,
    `source <(${process.execPath} ${cli} init bash)`,
    'echo hello',
    'exit',
  ].join('\n');
  const r = spawnSync('bash', ['-i'], {
    input: `${script}\n`,
    encoding: 'utf8',
    env: { ...process.env, ROAST_BIN: cli, ROAST_NO_AI: '1' },
  });
  assert.equal((r.stdout.match(/🔥 'echo hello'/g) || []).length, 1);
});
