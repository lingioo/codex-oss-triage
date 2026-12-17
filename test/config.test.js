import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DEFAULT_WEIGHTS, loadConfig, normalizeWeights } from '../src/config.js';
import { scoreItem } from '../src/score.js';

test('normalizeWeights merges partial overrides over defaults', () => {
  const weights = normalizeWeights({ security: 40, ageMax: 12 });
  assert.equal(weights.security, 40);
  assert.equal(weights.ageMax, 12);
  assert.equal(weights.bug, DEFAULT_WEIGHTS.bug);
  assert.equal(weights.draftPr, DEFAULT_WEIGHTS.draftPr);
  assert.equal(DEFAULT_WEIGHTS.security, 25, 'defaults must not be mutated');
});

test('normalizeWeights rejects unknown and invalid values', () => {
  assert.throws(() => normalizeWeights({ nope: 1 }), /Unknown weight/);
  assert.throws(() => normalizeWeights({ bug: 'high' }), /finite number/);
  assert.throws(() => normalizeWeights({ ageMax: -1 }), /zero or greater/);
  assert.equal(normalizeWeights({ draftPr: -20 }).draftPr, -20);
});

test('custom weights change scores and are reflected in reasons', () => {
  const item = {
    title: 'Security issue with a token leak',
    labels: [{ name: 'security' }, { name: 'high' }],
    comments: 2,
    reactions: { total_count: 1 },
    created_at: '2026-09-01T00:00:00Z',
    assignees: [],
  };
  const now = new Date('2026-12-18T00:00:00Z');
  const base = scoreItem(item, { now });
  const custom = scoreItem(item, { now, weights: { security: 40, highLabel: 15, ageMax: 0 } });
  assert.ok(custom.score > base.score);
  assert.equal(custom.reasons.find(reason => reason.code === 'security').points, 40);
  assert.equal(custom.reasons.find(reason => reason.code === 'high-label').points, 15);
  assert.ok(!custom.reasons.some(reason => reason.code === 'age'));
});

test('loadConfig reads a weights file and reports clear errors', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'triage-config-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'config.json');
  fs.writeFileSync(file, JSON.stringify({ weights: { bug: 20 } }));

  const loaded = await loadConfig(file);
  assert.equal(loaded.weights.bug, 20);
  assert.equal(loaded.weights.security, 25);

  fs.writeFileSync(file, '{bad json');
  await assert.rejects(() => loadConfig(file), /Could not read config/);
});
