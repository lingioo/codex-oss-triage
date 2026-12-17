import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { rankLikelyFiles, scanRepository } from '../src/scan.js';

test('scanRepository skips dependencies, git internals, dot directories, and binary files', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'triage-scan-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  fs.mkdirSync(path.join(root, 'test'), { recursive: true });
  fs.mkdirSync(path.join(root, 'node_modules', 'left-pad'), { recursive: true });
  fs.mkdirSync(path.join(root, '.git'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src', 'parser.js'), 'export function parseCsv(input) { return input.split(","); }\n');
  fs.writeFileSync(path.join(root, 'test', 'parser.test.js'), '// parseCsv tests\n');
  fs.writeFileSync(path.join(root, 'README.md'), '# CSV parser\n');
  fs.writeFileSync(path.join(root, 'node_modules', 'left-pad', 'index.js'), 'parseCsv csv parser\n');
  fs.writeFileSync(path.join(root, '.git', 'config'), '[core]\n');
  fs.writeFileSync(path.join(root, 'logo.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x00]));

  const index = scanRepository(root);
  const paths = index.files.map(file => file.path);
  assert.ok(paths.includes('src/parser.js'));
  assert.ok(paths.includes('test/parser.test.js'));
  assert.ok(paths.includes('README.md'));
  assert.ok(!paths.some(file => file.startsWith('node_modules/')));
  assert.ok(!paths.some(file => file.startsWith('.git/')));
  assert.ok(!paths.includes('logo.png'));
});

test('rankLikelyFiles puts an explicitly mentioned path first', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'triage-rank-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src', 'parser.js'), 'export function parseCsv(text) { return text.split(","); }\n');
  fs.writeFileSync(path.join(root, 'src', 'render.js'), 'export function renderReport(report) { return JSON.stringify(report); }\n');
  fs.writeFileSync(path.join(root, 'README.md'), '# Demo\n\nDocumentation for the CSV parser and reporter.\n');

  const index = scanRepository(root);
  const ranked = rankLikelyFiles({
    title: 'CSV parser fails on quoted commas',
    body: 'Please inspect `src/parser.js` and add a regression test.',
    labels: [{ name: 'bug' }],
  }, index);

  assert.equal(ranked[0].path, 'src/parser.js');
  assert.ok(ranked[0].matched.length > 0);
});

test('rankLikelyFiles downweights prose docs for code-centric work', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'triage-rank-docs-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));

  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src', 'parser.js'), 'export function parseCsv(text) { return text.split(","); }\n');
  fs.writeFileSync(path.join(root, 'README.md'), 'The parseCsv parser has a bug with quoted commas and crashes during CSV parsing. Mention parser, csv, quoted, commas, crash.\n');

  const index = scanRepository(root);
  const ranked = rankLikelyFiles({
    type: 'bug',
    title: 'Bug: parser crashes on quoted commas',
    body: 'The CSV parser crashes with quoted commas. Please fix parseCsv.',
  }, index);

  assert.equal(ranked[0].path, 'src/parser.js');
});

test('rankLikelyFiles handles empty queries and missing roots', () => {
  assert.deepEqual(rankLikelyFiles({ title: '', body: '' }, scanRepository('/definitely/not/here')), []);
  const index = { files: [], docFreq: new Map() };
  assert.deepEqual(rankLikelyFiles({ title: 'anything' }, index), []);
});
