import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from '../src/cli.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bin = path.join(root, 'bin', 'codex-oss-triage.js');
const sample = path.join(root, 'examples', 'sample-issues.json');

function runCli(args, options = {}) {
  return spawnSync(process.execPath, [bin, ...args], {
    cwd: root,
    encoding: 'utf8',
    ...options,
  });
}

test('parseArgs handles value options, booleans, and validation', () => {
  const options = parseArgs(['--repo=acme/demo', '--limit', '5', '--issues-only', '--format', 'json', '--config', 'weights.json']);
  assert.equal(options.repo, 'acme/demo');
  assert.equal(options.limit, 5);
  assert.equal(options.includePrs, false);
  assert.equal(options.includeIssues, true);
  assert.equal(options.format, 'json');
  assert.equal(options.config, 'weights.json');

  assert.throws(() => parseArgs(['--repo', 'acme/demo', '--limit', '-1']), /non-negative/);
  assert.throws(() => parseArgs(['--repo', 'acme/demo', '--format', 'xml']), /md, json, or both/);
  assert.throws(() => parseArgs(['--repo', 'acme/demo', '--issues-only', '--prs-only']), /At least one/);
  assert.throws(() => parseArgs(['--unknown']), /Unknown option/);
});

test('--version and --help work without network access', () => {
  const version = runCli(['--version']);
  assert.equal(version.status, 0);
  assert.equal(version.stdout.trim(), '0.2.0');

  const help = runCli(['--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage:/);
  assert.match(help.stdout, /--repo/);
});

test('offline demo input generates an index, briefs, and report', t => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'triage-cli-'));
  t.after(() => fs.rmSync(outDir, { recursive: true, force: true }));

  const result = runCli([
    '--repo', 'acme/demo',
    '--local', root,
    '--input', sample,
    '--out', outDir,
    '--limit', '3',
    '--issues-only',
    '--format', 'both',
  ]);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /codex-oss-triage 0\.2\.0/);
  assert.match(result.stdout, /included 3/);
  assert.match(result.stdout, /Top item: #98/);

  const names = fs.readdirSync(outDir).sort();
  assert.deepEqual(names, ['index.md', 'issue-101.md', 'issue-102.md', 'issue-98.md', 'report.json']);
  const report = JSON.parse(fs.readFileSync(path.join(outDir, 'report.json'), 'utf8'));
  assert.equal(report.items.length, 3);
  assert.ok(report.items.every(item => item.kind === 'issue'));
  assert.equal(report.weights.security, 25);
});

test('--config applies custom scoring weights', t => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'triage-cli-config-'));
  t.after(() => fs.rmSync(outDir, { recursive: true, force: true }));

  const result = runCli([
    '--repo', 'acme/demo',
    '--local', root,
    '--input', sample,
    '--out', outDir,
    '--limit', '1',
    '--issues-only',
    '--config', path.join(root, 'examples', 'triage.config.json'),
    '--format', 'json',
  ]);

  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(fs.readFileSync(path.join(outDir, 'report.json'), 'utf8'));
  assert.equal(report.weights.security, 35);
  assert.equal(report.weights.ageMax, 20);
  assert.equal(report.items[0].number, 98);
  assert.ok(report.items[0].score > 69);
});

test('missing --repo fails with a clear message', () => {
  const result = runCli([]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /--repo is required/);
});

test('unknown option fails without a stack trace', () => {
  const result = runCli(['--repo', 'acme/demo', '--wat']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Unknown option/);
  assert.doesNotMatch(result.stderr, /at parseArgs/);
});
