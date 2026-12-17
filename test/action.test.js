import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const action = fs.readFileSync(path.join(root, 'action.yml'), 'utf8');

test('composite action exposes the documented inputs and artifact upload', () => {
  assert.match(action, /runs:\n  using: composite/);
  for (const input of ['repo', 'local', 'out', 'limit', 'min-score', 'include-prs', 'config', 'token', 'upload-artifact', 'artifact-name']) {
    assert.match(action, new RegExp(`\\n  ${input}:\\n`), `missing input ${input}`);
  }
  assert.match(action, /actions\/upload-artifact@v4/);
  assert.match(action, /--config "\$INPUT_CONFIG"/);
  assert.match(action, /--issues-only/);
});
