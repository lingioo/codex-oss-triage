import { normalizeWeights } from './config.js';
import { fetchOpenItems, fetchRepository, parseRepository } from './github.js';
import { rankLikelyFiles, scanRepository } from './scan.js';
import { scoreItem } from './score.js';
import { clip, stripHtmlComments } from './util.js';

const TOOL_VERSION = '0.2.0';

function normalizeLabels(labels) {
  return (labels ?? [])
    .map(label => (typeof label === 'string' ? label : label?.name))
    .filter(Boolean);
}

function normalizeItem(raw, fallbackDate) {
  const kind = raw.pull_request || raw.kind === 'pull' ? 'pull' : 'issue';
  const createdAt = raw.created_at ?? raw.createdAt ?? fallbackDate;
  const updatedAt = raw.updated_at ?? raw.updatedAt ?? createdAt;
  return {
    kind,
    type: raw.type,
    number: Number(raw.number ?? 0),
    title: String(raw.title ?? '(untitled)'),
    body: String(raw.body ?? ''),
    html_url: raw.html_url ?? raw.url ?? '',
    user: raw.user ?? { login: raw.author ?? 'unknown' },
    labels: normalizeLabels(raw.labels).map(name => ({ name })),
    comments: Number(raw.comments ?? 0),
    reactions: raw.reactions ?? { total_count: Number(raw.reactionCount ?? 0) },
    created_at: createdAt,
    updated_at: updatedAt,
    draft: Boolean(raw.draft),
    assignees: raw.assignees ?? [],
    requested_reviewers: raw.requested_reviewers ?? [],
    pull_request: kind === 'pull' ? (raw.pull_request ?? {}) : undefined,
  };
}

function minimalRepository(parsed) {
  return {
    full_name: parsed.fullName,
    html_url: `https://github.com/${parsed.fullName}`,
    description: '',
    default_branch: 'main',
    stargazers_count: null,
    forks_count: null,
    open_issues_count: null,
    language: null,
  };
}

export function fileNameFor(entry) {
  return `${entry.kind === 'pull' ? 'pr' : 'issue'}-${entry.number}.md`;
}

/**
 * Build the complete triage report.
 *
 * @param {object} options
 * @param {string} options.repo
 * @param {string} [options.token]
 * @param {string} [options.localRoot]
 * @param {number} [options.limit]
 * @param {boolean} [options.includePrs]
 * @param {boolean} [options.includeIssues]
 * @param {number} [options.minScore]
 * @param {Date} [options.now]
 * @param {Function} [options.fetchImpl]
 * @param {Array<object>} [options.issueItems] Offline fixture instead of GitHub API.
 * @param {object} [options.repositoryMeta] Offline repository metadata.
 * @param {string[]} [options.extraIgnorePrefixes]
 */
export async function buildReport(options = {}) {
  const {
    repo,
    token,
    localRoot = process.cwd(),
    limit = 20,
    includePrs = true,
    includeIssues = true,
    minScore = 0,
    now = new Date(),
    fetchImpl = globalThis.fetch,
    issueItems = null,
    repositoryMeta = null,
    weights: weightsInput = undefined,
    extraIgnorePrefixes = [],
    maxPages = 5,
  } = options;

  const parsed = parseRepository(repo);
  const nowDate = now instanceof Date ? now : new Date(now);
  const weights = normalizeWeights(weightsInput);
  const offline = Array.isArray(issueItems);
  const meta = repositoryMeta
    ?? (offline ? minimalRepository(parsed) : await fetchRepository(parsed, { token, fetchImpl }));
  const rawItems = offline
    ? issueItems
    : await fetchOpenItems(parsed, { token, fetchImpl, limit, maxPages });

  const index = scanRepository(localRoot, { extraIgnorePrefixes });
  const fetched = Array.isArray(rawItems) ? rawItems : [];
  const entriesAll = [];

  for (const raw of fetched) {
    const normalized = normalizeItem(raw, nowDate.toISOString());
    const isPull = normalized.kind === 'pull';
    if (isPull && !includePrs) continue;
    if (!isPull && !includeIssues) continue;

    const scored = scoreItem(normalized, { now: nowDate, weights });
    if (scored.score < minScore) continue;

    const likelyFiles = rankLikelyFiles({ ...normalized, type: scored.type }, index, { limit: 5 });
    const url = normalized.html_url || `${meta.html_url ?? `https://github.com/${parsed.fullName}`}/${isPull ? 'pull' : 'issues'}/${normalized.number}`;
    const entry = {
      kind: scored.kind,
      type: scored.type,
      number: normalized.number,
      title: normalized.title,
      url,
      author: normalized.user?.login ?? 'unknown',
      createdAt: normalized.created_at,
      updatedAt: normalized.updated_at,
      ageDays: scored.ageDays,
      labels: normalized.labels.map(label => label.name),
      comments: normalized.comments,
      reactions: Number(normalized.reactions?.total_count ?? 0),
      draft: normalized.draft,
      score: scored.score,
      priority: scored.priority,
      reasons: scored.reasons,
      likelyFiles,
      bodyExcerpt: clip(stripHtmlComments(normalized.body), 1400),
      fileName: fileNameFor({ kind: scored.kind, number: normalized.number }),
    };
    entriesAll.push(entry);
  }

  entriesAll.sort((left, right) =>
    right.score - left.score
    || right.ageDays - left.ageDays
    || left.number - right.number);

  const items = limit > 0 ? entriesAll.slice(0, limit) : entriesAll;
  const byType = {};
  const byPriority = {};
  for (const item of items) {
    byType[item.type] = (byType[item.type] ?? 0) + 1;
    byPriority[item.priority] = (byPriority[item.priority] ?? 0) + 1;
  }

  return {
    schemaVersion: 1,
    generatedAt: nowDate.toISOString(),
    tool: { name: 'codex-oss-triage', version: TOOL_VERSION },
    weights,
    repository: {
      fullName: meta.full_name ?? parsed.fullName,
      owner: parsed.owner,
      name: parsed.name,
      url: meta.html_url ?? `https://github.com/${parsed.fullName}`,
      description: meta.description ?? '',
      defaultBranch: meta.default_branch ?? 'main',
      stars: meta.stargazers_count ?? null,
      forks: meta.forks_count ?? null,
      openIssues: meta.open_issues_count ?? null,
      language: meta.language ?? null,
    },
    stats: {
      fetched: fetched.length,
      afterFilters: entriesAll.length,
      included: items.length,
      scannedFiles: index.fileCount,
      byType,
      byPriority,
      pullRequests: items.filter(item => item.kind === 'pull').length,
    },
    items,
  };
}
