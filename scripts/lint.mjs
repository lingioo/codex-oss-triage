import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDirs = ['bin', 'src', 'test', 'scripts'];

function collect(directory) {
  const out = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) out.push(...collect(target));
    else if (/\.(?:m?js)$/.test(entry.name)) out.push(target);
  }
  return out;
}

const files = sourceDirs.flatMap(directory => {
  const target = path.join(root, directory);
  return fs.existsSync(target) ? collect(target) : [];
});

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(`syntax error in ${path.relative(root, file)}\n${result.stderr}`);
    process.exit(1);
  }
}

const required = ['README.md', 'LICENSE', 'CHANGELOG.md', 'CONTRIBUTING.md', 'SECURITY.md', 'CODE_OF_CONDUCT.md'];
const missing = required.filter(name => !fs.existsSync(path.join(root, name)));
if (missing.length > 0) {
  console.error(`missing required files: ${missing.join(', ')}`);
  process.exit(1);
}

const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (!packageJson.name || !packageJson.version || packageJson.type !== 'module') {
  console.error('package.json is missing required metadata.');
  process.exit(1);
}

console.log(`lint ok (${files.length} JavaScript files checked)`);
