import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyItem, priorityBand, scoreItem } from '../src/score.js';

const now = new Date('2026-12-18T00:00:00Z');

function issue(overrides = {}) {
  return {
    number: 1,
    title: 'Something happens',
    body: '',
    labels: [],
    comments: 0,
    reactions: { total_count: 0 },
    created_at: '2026-12-17T00:00:00Z',
    assignees: [],
    ...overrides,
  };
}

test('classifyItem detects security and bug labels', () => {
  assert.equal(classifyItem(issue({ labels: [{ name: 'security' }] })).type, 'security');
  assert.equal(classifyItem(issue({ title: 'Crash on empty input', labels: [{ name: 'bug' }] })).type, 'bug');
  assert.equal(classifyItem(issue({ title: 'Allow custom output folder' })).type, 'feature');
  assert.equal(classifyItem(issue({ labels: [{ name: 'documentation' }] })).type, 'docs');
  assert.equal(classifyItem(issue({ pull_request: { url: 'x' } })).kind, 'pull');
});

test('scoreItem prefers old, confirmed bugs with priority labels', () => {
  const oldBug = issue({
    title: 'Bug: crash after parse',
    labels: [{ name: 'bug' }, { name: 'high' }, { name: 'confirmed' }],
    comments: 6,
    reactions: { total_count: 3 },
    created_at: '2026-01-01T00:00:00Z',
  });
  const newFeature = issue({
    title: 'Feature: add an option',
    labels: [{ name: 'enhancement' }],
    created_at: '2026-12-15T00:00:00Z',
  });
  const oldScore = scoreItem(oldBug, { now });
  const newScore = scoreItem(newFeature, { now });

  assert.ok(oldScore.score > newScore.score);
  assert.equal(oldScore.type, 'bug');
  assert.ok(oldScore.reasons.some(reason => reason.code === 'age'));
  assert.ok(oldScore.reasons.some(reason => reason.code === 'high-label'));
  assert.ok(oldScore.score <= 100);
});

test('scoreItem gives security issues extra weight', () => {
  const security = scoreItem(issue({
    title: 'Potential token leak in error path',
    labels: [{ name: 'security' }, { name: 'high' }],
    created_at: '2026-09-01T00:00:00Z',
  }), { now });
  assert.equal(security.type, 'security');
  assert.equal(security.priority, 'high');
  assert.ok(security.reasons.some(reason => reason.code === 'security'));
});

test('draft pull requests score lower than review-ready pull requests', () => {
  const base = {
    title: 'Fix parser',
    pull_request: { url: 'x' },
    created_at: '2026-12-01T00:00:00Z',
    labels: [{ name: 'needs review' }],
    requested_reviewers: [{ login: 'reviewer' }],
  };
  const draft = scoreItem(issue({ ...base, draft: true }), { now });
  const ready = scoreItem(issue({ ...base, draft: false }), { now });
  assert.ok(ready.score > draft.score);
  assert.ok(draft.reasons.some(reason => reason.code === 'draft' && reason.points < 0));
});

test('priorityBand maps score boundaries', () => {
  assert.equal(priorityBand(80), 'critical');
  assert.equal(priorityBand(60), 'high');
  assert.equal(priorityBand(40), 'medium');
  assert.equal(priorityBand(10), 'low');
});
