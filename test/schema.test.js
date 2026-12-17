import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReport } from '../src/triage.js';
import { validateInstance } from '../scripts/validate-schema.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schema = JSON.parse(fs.readFileSync(path.join(root, 'schema', 'report.schema.json'), 'utf8'));

async function sampleReport(t) {
  const localRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'triage-schema-'));
  t.after(() => fs.rmSync(localRoot, { recursive: true, force: true }));
  fs.mkdirSync(path.join(localRoot, 'src'), { recursive: true });
  fs.writeFileSync(path.join(localRoot, 'src', 'parser.js'), 'export function parseCsv() {}\n');
  return buildReport({
    repo: 'acme/demo',
    localRoot,
    now: new Date('2026-12-18T00:00:00Z'),
    issueItems: [{
      number: 1,
      title: 'Bug: parser fails',
      body: 'Inspect src/parser.js.',
      labels: [{ name: 'bug' }],
      comments: 1,
      reactions: { total_count: 0 },
      created_at: '2026-12-01T00:00:00Z',
      assignees: [],
    }],
  });
}

test('generated report validates against the published v1 JSON Schema', async t => {
  const report = await sampleReport(t);
  assert.deepEqual(validateInstance(report, schema), []);
});

test('schema validator reports missing required fields and bad enum values', async t => {
  const report = await sampleReport(t);
  delete report.repository.fullName;
  report.items[0].priority = 'urgent';
  const errors = validateInstance(report, schema);
  assert.ok(errors.some(error => /missing required property "fullName"/.test(error)));
  assert.ok(errors.some(error => /not one of/.test(error)));
});

test('checked-in demo report matches the schema', () => {
  const demo = JSON.parse(fs.readFileSync(path.join(root, 'examples', 'demo-output', 'report.json'), 'utf8'));
  assert.deepEqual(validateInstance(demo, schema), []);
});
