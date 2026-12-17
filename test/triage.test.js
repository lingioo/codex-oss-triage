import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildReport } from '../src/triage.js';

const now = new Date('2026-12-18T00:00:00Z');

function makeRepo(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'triage-report-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src', 'parser.js'), 'export function parseCsv() {}\n');
  fs.writeFileSync(path.join(root, 'README.md'), '# Demo\n');
  return root;
}

const issue = {
  number: 7,
  title: 'Bug: parser crashes on quoted commas',
  body: '`parseCsv` in `src/parser.js` fails on quoted input.',
  html_url: 'https://github.com/acme/demo/issues/7',
  user: { login: 'reporter' },
  labels: [{ name: 'bug' }, { name: 'high' }],
  comments: 3,
  reactions: { total_count: 2 },
  created_at: '2026-10-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  assignees: [],
};

const pull = {
  number: 8,
  title: 'Add CSV fixture',
  body: 'Adds a quoted-comma fixture.',
  html_url: 'https://github.com/acme/demo/pull/8',
  user: { login: 'builder' },
  labels: [{ name: 'needs review' }],
  comments: 1,
  reactions: { total_count: 0 },
  created_at: '2026-12-10T00:00:00Z',
  updated_at: '2026-12-17T00:00:00Z',
  draft: false,
  assignees: [],
  requested_reviewers: [{ login: 'maintainer' }],
  pull_request: { url: 'https://api.github.com/repos/acme/demo/pulls/8' },
};

test('buildReport combines GitHub data, scoring, and local file suggestions', async t => {
  const localRoot = makeRepo(t);
  let calls = 0;
  const fetchImpl = async url => {
    calls += 1;
    const body = url.includes('/issues?') ? [issue, pull] : {
      full_name: 'acme/demo',
      html_url: 'https://github.com/acme/demo',
      description: 'Tiny demo',
      default_branch: 'main',
      stargazers_count: 12,
      forks_count: 3,
      open_issues_count: 2,
      language: 'JavaScript',
    };
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  };

  const report = await buildReport({ repo: 'acme/demo', localRoot, now, fetchImpl });
  assert.equal(calls, 2);
  assert.equal(report.repository.fullName, 'acme/demo');
  assert.equal(report.repository.stars, 12);
  assert.equal(report.items.length, 2);
  assert.equal(report.items[0].number, 7);
  assert.equal(report.items[0].kind, 'issue');
  assert.equal(report.items[0].likelyFiles[0].path, 'src/parser.js');
  assert.equal(report.items[1].kind, 'pull');
  assert.equal(report.stats.pullRequests, 1);
  assert.equal(report.stats.scannedFiles, 2);
});

test('buildReport filters pull requests and limits results', async t => {
  const localRoot = makeRepo(t);
  const report = await buildReport({
    repo: 'acme/demo',
    localRoot,
    now,
    issueItems: [issue, pull],
    includePrs: false,
    limit: 1,
  });
  assert.equal(report.stats.fetched, 2);
  assert.equal(report.stats.included, 1);
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].kind, 'issue');
});

test('offline input does not call fetch', async t => {
  const localRoot = makeRepo(t);
  const report = await buildReport({
    repo: 'acme/demo',
    localRoot,
    now,
    issueItems: [issue],
    fetchImpl: async () => { throw new Error('network should not be called'); },
  });
  assert.equal(report.items.length, 1);
  assert.equal(report.repository.fullName, 'acme/demo');
});

test('minScore removes low-priority entries', async t => {
  const localRoot = makeRepo(t);
  const low = { ...issue, number: 9, title: 'Docs typo', body: '', labels: [{ name: 'documentation' }], comments: 0, reactions: { total_count: 0 }, created_at: '2026-12-15T00:00:00Z' };
  const report = await buildReport({
    repo: 'acme/demo',
    localRoot,
    now,
    issueItems: [issue, low],
    minScore: 20,
  });
  assert.equal(report.stats.fetched, 2);
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].number, 7);
});
