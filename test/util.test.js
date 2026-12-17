import test from 'node:test';
import assert from 'node:assert/strict';
import { clip, slugify, tokenize } from '../src/util.js';

test('tokenize filters stop words and keeps identifiers', () => {
  const tokens = tokenize('The parser fails when parseCsv sees a quoted comma');
  assert.ok(tokens.has('parser'));
  assert.ok(tokens.has('fails'));
  assert.ok(tokens.has('parsecsv'));
  assert.ok(!tokens.has('the'));
  assert.ok(!tokens.has('when'));
});

test('tokenize handles CJK words with bigrams', () => {
  const tokens = tokenize('修复 Windows 路径问题');
  assert.ok(tokens.has('windows'));
  assert.ok(tokens.has('修复'));
  assert.ok(tokens.has('路径'));
  assert.ok(tokens.has('径问'));
});

test('slugify and clip are deterministic', () => {
  assert.equal(slugify('Fix Windows path handling!'), 'fix-windows-path-handling');
  assert.equal(slugify('修复路径'), 'item');
  assert.equal(clip('abcdef', 4), 'abc…');
  assert.equal(clip('abc', 10), 'abc');
});
