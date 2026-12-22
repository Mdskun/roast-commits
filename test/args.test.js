import test from 'node:test';
import assert from 'node:assert/strict';
import { parseOptions, shellJoin, isKnownFlag } from '../src/args.js';

test('parseOptions consumes known flags and leaves command intact', () => {
  const r = parseOptions(['--no-ai', '-i', 'savage', 'npm', 'install', '-g', 'foo']);
  assert.deepEqual(r.flags, { 'no-ai': true, intensity: 'savage' });
  assert.deepEqual(r.rest, ['npm', 'install', '-g', 'foo']);
});

test('parseOptions supports --key=value and short flags', () => {
  const r = parseOptions(['--intensity=mild', '-p', 'gemini', 'git', 'push', '-f']);
  assert.deepEqual(r.flags, { intensity: 'mild', provider: 'gemini' });
  assert.deepEqual(r.rest, ['git', 'push', '-f']);
});

test('parseOptions treats unknown flags as part of the command', () => {
  const r = parseOptions(['--force', 'rm', '-rf', '/tmp/x']);
  assert.deepEqual(r.flags, {});
  assert.deepEqual(r.rest, ['--force', 'rm', '-rf', '/tmp/x']);
});

test('parseOptions honors -- separator', () => {
  const r = parseOptions(['--no-ai', '--', '--intensity', 'savage']);
  assert.deepEqual(r.flags, { 'no-ai': true });
  assert.deepEqual(r.rest, ['--intensity', 'savage']);
});

test('parseOptions merges base flags', () => {
  const r = parseOptions(['-n', '5'], { 'no-ai': true });
  assert.equal(r.flags['no-ai'], true);
  assert.equal(r.flags.count, '5');
});

test('isKnownFlag', () => {
  assert.equal(isKnownFlag('intensity'), true);
  assert.equal(isKnownFlag('force'), false);
});

test('shellJoin quotes unsafe arguments', () => {
  assert.equal(shellJoin(['echo', 'hello world']), "echo 'hello world'");
  assert.equal(shellJoin(['sh', '-c', 'echo hi; exit 3']), "sh -c 'echo hi; exit 3'");
  assert.equal(shellJoin(["it's", 'fine']), "'it'\\''s' fine");
  assert.equal(shellJoin(['git', 'push', '--force']), 'git push --force');
});

test('parseOptions rejects missing values and flag-like values', () => {
  assert.throws(() => parseOptions(['--intensity']), /option --intensity requires a value/);
  assert.throws(() => parseOptions(['-i']), /option --intensity requires a value/);
  assert.throws(() => parseOptions(['--intensity', '--no-ai']), /option --intensity requires a value/);
  assert.throws(() => parseOptions(['--intensity=']), /option --intensity requires a value/);
  assert.equal(parseOptions(['--intensity', '-5']).flags.intensity, '-5');
});

test('parseOptions validates inline booleans', () => {
  assert.equal(parseOptions(['--no-ai=false']).flags['no-ai'], false);
  assert.equal(parseOptions(['--no-ai=TRUE']).flags['no-ai'], true);
  assert.throws(() => parseOptions(['--no-ai=maybe']), /--no-ai expects true or false/);
});
