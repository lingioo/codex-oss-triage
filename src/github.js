export const DEFAULT_API_BASE = 'https://api.github.com';

export class GitHubError extends Error {
  constructor(message, { status, url, hint } = {}) {
    super(message);
    this.name = 'GitHubError';
    this.status = status;
    this.url = url;
    this.hint = hint;
  }
}

/**
 * Accept "owner/repo", a github.com URL, or a URL ending in .git.
 * @param {string} input
 * @returns {{ owner: string, name: string, fullName: string }}
 */
export function parseRepository(input) {
  const value = String(input ?? '').trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  const match = value.match(/^(?:https?:\/\/github\.com\/)?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/i);
  if (!match) {
    throw new Error(`Invalid repository "${input}". Use the form owner/repo or https://github.com/owner/repo.`);
  }
  const [, owner, name] = match;
  return { owner, name, fullName: `${owner}/${name}` };
}

export async function githubRequest(path, options = {}) {
  const {
    token,
    fetchImpl = globalThis.fetch,
    apiBase = process.env.GITHUB_API_URL || DEFAULT_API_BASE,
    accept = 'application/vnd.github+json',
  } = options;

  if (typeof fetchImpl !== 'function') {
    throw new GitHubError('No fetch implementation is available. Node.js 20 or newer is required.');
  }

  const url = /^https?:\/\//i.test(path) ? path : `${apiBase.replace(/\/$/, '')}${path}`;
  const headers = {
    Accept: accept,
    'User-Agent': 'codex-oss-triage/0.1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetchImpl(url, { headers });
  } catch (error) {
    throw new GitHubError(`Network error while requesting GitHub: ${error.message}`, { url });
  }

  if (!response.ok) {
    let detail = '';
    try {
      const body = await response.json();
      detail = body?.message ? `: ${body.message}` : '';
    } catch {
      // Ignore unreadable error bodies.
    }
    const remaining = response.headers?.get?.('x-ratelimit-remaining');
    const hint = remaining === '0'
      ? 'GitHub API rate limit reached. Set GITHUB_TOKEN to a token with public_repo read access.'
      : undefined;
    throw new GitHubError(`GitHub API ${response.status} for ${url}${detail}`, {
      status: response.status,
      url,
      hint,
    });
  }

  return response.json();
}

export async function fetchRepository(repository, options = {}) {
  const { owner, name, fullName } = typeof repository === 'string'
    ? parseRepository(repository)
    : repository;
  return githubRequest(`/repos/${owner}/${name}`, options);
}

export async function fetchOpenItems(repository, options = {}) {
  const { owner, name } = typeof repository === 'string'
    ? parseRepository(repository)
    : repository;
  const { limit = 20, maxPages = 5 } = options;
  const target = limit > 0 ? Math.max(limit * 4, 100) : 500;
  const collected = [];

  for (let page = 1; page <= maxPages && collected.length < target; page += 1) {
    const batch = await githubRequest(
      `/repos/${owner}/${name}/issues?state=open&sort=updated&direction=desc&per_page=100&page=${page}`,
      options,
    );
    if (!Array.isArray(batch)) throw new GitHubError('Unexpected GitHub issues response.');
    collected.push(...batch);
    if (batch.length < 100) break;
  }

  return collected;
}
