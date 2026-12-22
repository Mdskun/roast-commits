import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCommit, analyzeHistory } from '../src/analyze.js';
import { localCommandRoast, localHistoryRoast } from '../src/local.js';

const commit = (over = {}) => ({
  hash: 'abcdef1234567',
  short: 'abcdef1',
  author: 'dev',
  email: 'dev@example.com',
  date: new Date('2026-06-06T14:00:00'),
  subject: 'feat: add feature',
  body: '',
  files: 1,
  insertions: 10,
  deletions: 2,
  ...over,
});

test('analyzeCommit flags lazy messages and giant tiny diffs', () => {
  const r = analyzeCommit(commit({ subject: 'fix', files: 30, insertions: 900, deletions: 0 }));
  assert.ok(r.flags.includes('lazy'));
  assert.ok(r.flags.includes('giantTiny'));
  assert.ok(r.score >= 6);
});

test('analyzeCommit leaves clean commits unflagged', () => {
  const r = analyzeCommit(commit({ date: new Date('2026-06-08T14:00:00') }));
  assert.deepEqual(r.flags, []);
  assert.equal(r.score, 0);
});

test('analyzeHistory computes duplicates, streaks and score', () => {
  const a = analyzeHistory([
    commit({ hash: '1', subject: 'fix', date: new Date('2026-06-08T10:00:00') }),
    commit({ hash: '2', subject: 'fix', date: new Date('2026-06-08T10:00:30') }),
    commit({ hash: '3', subject: 'wip', date: new Date('2026-06-08T02:00:00') }),
  ]);
  assert.equal(a.total, 3);
  assert.equal(a.duplicates[0].count, 2);
  assert.equal(a.lazyStreak, 3);
  assert.equal(a.rapid, 1);
  assert.ok(a.score > 0);
});

test('localCommandRoast returns a string and reacts to exit codes', () => {
  const ok = localCommandRoast('git push --force', 0);
  const bad = localCommandRoast('git push --force', 1);
  assert.match(ok, /force push/i);
  assert.match(bad, /exited 1/);
});

test('localHistoryRoast handles clean history', () => {
  const clean = analyzeHistory([commit({ date: new Date('2026-06-08T14:00:00') })]);
  assert.match(localHistoryRoast(clean), /clean history/i);
});
