import test from 'node:test';
import assert from 'node:assert/strict';
import { GitHubError, fetchOpenItems, githubRequest, parseRepository } from '../src/github.js';

function jsonResponse(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

test('parseRepository accepts owner/name and github.com URLs', () => {
  assert.deepEqual(parseRepository('lingioo/codex-oss-triage'), {
    owner: 'lingioo',
    name: 'codex-oss-triage',
    fullName: 'lingioo/codex-oss-triage',
  });
  assert.equal(parseRepository('https://github.com/lingioo/codex-oss-triage.git').fullName, 'lingioo/codex-oss-triage');
  assert.throws(() => parseRepository('not a repo'), /Invalid repository/);
});

test('githubRequest sends headers and surfaces API errors with rate-limit hint', async () => {
  const seen = {};
  const fetchImpl = async (url, options) => {
    seen.url = url;
    seen.headers = options.headers;
    return jsonResponse({ message: 'API rate limit exceeded' }, 403, { 'x-ratelimit-remaining': '0' });
  };

  await assert.rejects(
    githubRequest('/repos/acme/demo', { token: 'test-token', fetchImpl, apiBase: 'https://example.test' }),
    error => {
      assert.ok(error instanceof GitHubError);
      assert.equal(error.status, 403);
      assert.match(error.message, /API rate limit/);
      assert.match(error.hint, /GITHUB_TOKEN/);
      return true;
    },
  );
  assert.equal(seen.url, 'https://example.test/repos/acme/demo');
  assert.equal(seen.headers.Authorization, 'Bearer test-token');
  assert.equal(seen.headers.Accept, 'application/vnd.github+json');
});

test('fetchOpenItems paginates until the target is reached', async () => {
  const calls = [];
  const firstPage = Array.from({ length: 100 }, (_, index) => ({ number: index + 1 }));
  const secondPage = Array.from({ length: 20 }, (_, index) => ({ number: 101 + index }));
  const fetchImpl = async url => {
    calls.push(url);
    return jsonResponse(url.includes('page=2') ? secondPage : firstPage);
  };

  const items = await fetchOpenItems({ owner: 'acme', name: 'demo' }, {
    limit: 30,
    fetchImpl,
    apiBase: 'https://example.test',
  });

  assert.equal(items.length, 120);
  assert.equal(calls.length, 2);
  assert.match(calls[0], /page=1/);
  assert.match(calls[1], /page=2/);
});
