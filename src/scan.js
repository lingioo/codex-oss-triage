import fs from 'node:fs';
import path from 'node:path';
import { tokenize } from './util.js';

const SKIP_DIRS = new Set([
  '.git', '.hg', '.svn', '.cache', '.next', '.nuxt', '.output', '.turbo',
  '.venv', 'venv', 'node_modules', 'vendor', 'dist', 'build', 'coverage',
  'target', '__pycache__', '.idea', '.vscode', '.triage', 'triage-out',
  'tmp', 'temp',
]);

const MAX_CONTENT_CHARS = 12_000;

function readTextPreview(absolutePath, maxBytes) {
  let fd;
  try {
    const stats = fs.statSync(absolutePath);
    if (!stats.isFile() || stats.size > maxBytes) return null;
    fd = fs.openSync(absolutePath, 'r');
    const probe = Buffer.alloc(Math.min(8192, stats.size));
    const probeBytes = fs.readSync(fd, probe, 0, probe.length, 0);
    if (probe.subarray(0, probeBytes).includes(0)) return null;
    fs.closeSync(fd);
    fd = undefined;
    return fs.readFileSync(absolutePath, 'utf8').slice(0, MAX_CONTENT_CHARS);
  } catch {
    return null;
  } finally {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch { /* ignore */ }
    }
  }
}

function shouldSkipDirectory(name, relativePath, extraIgnorePrefixes) {
  if (SKIP_DIRS.has(name)) return true;
  if (name.startsWith('.') && name !== '.github') return true;
  return extraIgnorePrefixes.some(prefix => relativePath === prefix || relativePath.startsWith(`${prefix}/`));
}

/**
 * Build a compact, dependency-free keyword index of a local checkout.
 *
 * @param {string} root
 * @param {{ maxFiles?: number, maxFileBytes?: number, extraIgnorePrefixes?: string[] }} options
 */
export function scanRepository(root, options = {}) {
  const { maxFiles = 3000, maxFileBytes = 256 * 1024, extraIgnorePrefixes = [] } = options;
  const absoluteRoot = path.resolve(root || '.');
  const files = [];

  if (!fs.existsSync(absoluteRoot)) {
    return { root: absoluteRoot, files, docFreq: new Map(), fileCount: 0 };
  }

  const normalizedIgnores = extraIgnorePrefixes
    .map(prefix => String(prefix).replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, ''))
    .filter(Boolean);

  const stack = [''];
  while (stack.length > 0 && files.length < maxFiles) {
    const relativeDir = stack.pop();
    const absoluteDir = path.join(absoluteRoot, relativeDir);
    let entries;
    try {
      entries = fs.readdirSync(absoluteDir, { withFileTypes: true });
    } catch {
      continue;
    }
    entries.sort((left, right) => left.name.localeCompare(right.name));

    for (let index = entries.length - 1; index >= 0; index -= 1) {
      const entry = entries[index];
      const relativePath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
      const absolutePath = path.join(absoluteRoot, relativePath);

      if (entry.isDirectory()) {
        if (!shouldSkipDirectory(entry.name, relativePath, normalizedIgnores)) stack.push(relativePath);
        continue;
      }
      if (!entry.isFile() || files.length >= maxFiles) continue;
      if (normalizedIgnores.some(prefix => relativePath === prefix || relativePath.startsWith(`${prefix}/`))) continue;

      const preview = readTextPreview(absolutePath, maxFileBytes);
      if (preview == null) continue;

      const contentTokens = tokenize(preview);
      const pathTokens = tokenize(relativePath);
      const tokens = new Set([...contentTokens, ...pathTokens]);
      if (tokens.size === 0) continue;

      files.push({
        path: relativePath,
        tokens,
        pathTokens,
        bytes: Buffer.byteLength(preview, 'utf8'),
      });
    }
  }

  files.sort((left, right) => left.path.localeCompare(right.path));
  const docFreq = new Map();
  for (const file of files) {
    for (const token of file.tokens) {
      docFreq.set(token, (docFreq.get(token) ?? 0) + 1);
    }
  }

  return { root: absoluteRoot, files, docFreq, fileCount: files.length };
}

/**
 * Rank repository files by lexical overlap with a work item.
 *
 * @param {{ title?: string, body?: string, labels?: Array<{name?: string}|string> }} item
 * @param {ReturnType<typeof scanRepository>} index
 * @param {{ limit?: number }} options
 */
export function rankLikelyFiles(item, index, options = {}) {
  const { limit = 5 } = options;
  if (!index?.files?.length) return [];

  const titleTokens = tokenize(item.title ?? '');
  const bodyTokens = tokenize(item.body ?? '');
  const labelNames = (item.labels ?? [])
    .map(label => (typeof label === 'string' ? label : label?.name ?? ''))
    .filter(Boolean);
  const labelTokens = tokenize(labelNames.join(' '));

  const weights = new Map();
  const addWeights = (tokens, weight) => {
    for (const token of tokens) weights.set(token, Math.max(weights.get(token) ?? 0, weight));
  };
  addWeights(titleTokens, 3);
  addWeights(labelTokens, 2);
  addWeights(bodyTokens, 1);

  const queryTokens = [...weights.keys()];
  if (queryTokens.length === 0) return [];

  const totalFiles = Math.max(1, index.files.length);
  const rawText = `${item.title ?? ''}\n${item.body ?? ''}`.toLowerCase();
  const idf = token => Math.log((totalFiles + 1) / ((index.docFreq.get(token) ?? 0) + 1)) + 1;
  const codeCentric = ['bug', 'security', 'feature', 'maintenance', 'review'].includes(item.type);
  const docsLike = /\.(?:md|mdx|rst|adoc|txt|html?)$/i;

  const results = index.files.map(file => {
    let score = 0;
    let pathScore = 0;
    let explicitlyMentioned = false;
    const matched = [];

    for (const token of queryTokens) {
      const weight = weights.get(token) ?? 0;
      const termScore = weight * idf(token);
      if (file.tokens.has(token)) {
        score += termScore;
        matched.push({ token, score: termScore });
      }
      if (file.pathTokens.has(token)) {
        pathScore += termScore * 1.5;
        score += termScore * 1.5;
      }
    }

    // Explicitly naming a path in the issue is a strong signal.
    const normalizedPath = file.path.toLowerCase();
    if (normalizedPath.length >= 4 && rawText.includes(normalizedPath)) {
      score += 35;
      pathScore += 35;
      explicitlyMentioned = true;
    }

    // Prose-heavy docs files match many words; keep them from crowding out code
    // for code-centric work unless the author explicitly named the file.
    if (codeCentric && !explicitlyMentioned && docsLike.test(file.path)) score *= 0.4;

    if (score <= 0) return null;
    matched.sort((left, right) => right.score - left.score || left.token.localeCompare(right.token));
    return {
      path: file.path,
      score: Math.round(score * 10) / 10,
      pathBoosted: pathScore > 0,
      matched: matched.slice(0, 6).map(entry => entry.token),
    };
  }).filter(Boolean);

  results.sort((left, right) => right.score - left.score || left.path.localeCompare(right.path));
  return results.slice(0, limit);
}
