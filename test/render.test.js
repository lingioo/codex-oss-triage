import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildReport } from '../src/triage.js';
import { renderIndex, renderItemBrief, renderJson, writeReport } from '../src/render.js';

const now = new Date('2026-12-18T00:00:00Z');

function makeReport(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'triage-render-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src', 'parser.js'), 'export function parseCsv() {}\n');
  fs.writeFileSync(path.join(root, 'README.md'), '# Demo\n');
  return buildReport({
    repo: 'acme/demo',
    localRoot: root,
    now,
    issueItems: [{
      number: 7,
      title: 'Bug: parser crashes on quoted commas',
      body: '`parseCsv` in `src/parser.js` fails on quoted input.\n\n```js\nparseCsv("a,b")\n```',
      html_url: 'https://github.com/acme/demo/issues/7',
      user: { login: 'reporter' },
      labels: [{ name: 'bug' }, { name: 'high' }],
      comments: 3,
      reactions: { total_count: 2 },
      created_at: '2026-10-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
      assignees: [],
    }],
  });
}

test('brief includes score reasons, likely files, acceptance criteria, and prompt', async t => {
  const report = await makeReport(t);
  const entry = report.items[0];
  const markdown = renderItemBrief(entry, report);
  assert.match(markdown, /^# \[BUG\]/);
  assert.match(markdown, /Priority:\*\* \d+\/100/);
  assert.match(markdown, /src\/parser\.js/);
  assert.match(markdown, /Acceptance criteria/);
  assert.match(markdown, /Suggested Codex prompt/);
  assert.match(markdown, /Likely files to inspect first/);
  assert.match(markdown, /\[Back to triage index\]\(index\.md\)/);
});

test('index links to each brief and summarizes the queue', async t => {
  const report = await makeReport(t);
  const markdown = renderIndex(report);
  assert.match(markdown, /# Maintainer triage — acme\/demo/);
  assert.match(markdown, /\[Issue #7: Bug: parser crashes on quoted commas\]\(issue-7\.md\)/);
  assert.match(markdown, /How to use these briefs with Codex/);
});

test('writeReport writes Markdown briefs and JSON report', async t => {
  const report = await makeReport(t);
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'triage-out-'));
  t.after(() => fs.rmSync(outDir, { recursive: true, force: true }));

  const result = await writeReport(report, { outDir, format: 'both' });
  const names = result.files.map(file => path.basename(file)).sort();
  assert.deepEqual(names, ['index.md', 'issue-7.md', 'report.json']);

  const parsed = JSON.parse(fs.readFileSync(path.join(outDir, 'report.json'), 'utf8'));
  assert.equal(parsed.schemaVersion, 1);
  assert.equal(parsed.items[0].number, 7);
  assert.equal(renderJson(report), fs.readFileSync(path.join(outDir, 'report.json'), 'utf8'));
});

test('writeReport can emit JSON only', async t => {
  const report = await makeReport(t);
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'triage-out-'));
  t.after(() => fs.rmSync(outDir, { recursive: true, force: true }));

  const result = await writeReport(report, { outDir, format: 'json' });
  assert.deepEqual(result.files.map(file => path.basename(file)), ['report.json']);
  assert.ok(fs.existsSync(path.join(outDir, 'report.json')));
  assert.ok(!fs.existsSync(path.join(outDir, 'index.md')));
});
