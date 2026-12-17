import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from './config.js';
import { buildReport } from './triage.js';
import { writeReport } from './render.js';

export const VERSION = '0.2.0';

const HELP = `codex-oss-triage ${VERSION}
Turn an open-source backlog into Codex-ready, repository-grounded work briefs.

Usage:
  codex-oss-triage --repo owner/name [options]

Options:
  -r, --repo <owner/name>   GitHub repository (owner/name or github.com URL)
      --token <token>       GitHub token (default: GITHUB_TOKEN or GH_TOKEN)
  -l, --local <path>        Local checkout to index (default: current directory)
  -o, --out <directory>     Output directory (default: triage)
      --limit <number>      Maximum items to include; 0 means all (default: 20)
      --min-score <number>  Minimum priority score from 0 to 100 (default: 0)
      --issues-only         Exclude pull requests
      --prs-only            Exclude issues
      --format <mode>       md, json, or both (default: both)
  -i, --input <file>        Read a GitHub issues JSON fixture instead of the API
  -c, --config <file>       JSON file with custom scoring weights
      --max-pages <number>  Maximum GitHub issue pages to scan (default: 5)
  -h, --help                Show this help
  -v, --version             Print the version

Environment:
  GITHUB_TOKEN or GH_TOKEN  Optional token for higher rate limits

Examples:
  codex-oss-triage --repo lingioo/codex-oss-triage --issues-only --limit 10
  GITHUB_TOKEN=... codex-oss-triage --repo owner/project --local . --out triage
  codex-oss-triage --repo owner/project --input issues.json --local . --out demo
`;

/**
 * @param {string[]} argv
 */
export function parseArgs(argv) {
  const options = {
    repo: undefined,
    token: process.env.GITHUB_TOKEN || process.env.GH_TOKEN || undefined,
    local: process.cwd(),
    out: 'triage',
    limit: 20,
    minScore: 0,
    format: 'both',
    includePrs: true,
    includeIssues: true,
    input: undefined,
    config: undefined,
    maxPages: 5,
    help: false,
    version: false,
  };

  const valueOf = (flag, index, inline) => {
    if (inline !== undefined) return [inline, index];
    if (index + 1 >= argv.length) throw new Error(`Option ${flag} needs a value.`);
    return [argv[index + 1], index + 1];
  };

  for (let index = 0; index < argv.length; index += 1) {
    const raw = argv[index];
    const equals = raw.indexOf('=');
    const flag = equals > 0 ? raw.slice(0, equals) : raw;
    const inline = equals > 0 ? raw.slice(equals + 1) : undefined;

    switch (flag) {
      case '-h':
      case '--help':
        options.help = true;
        break;
      case '-v':
      case '--version':
        options.version = true;
        break;
      case '-r':
      case '--repo': {
        const [value, next] = valueOf(flag, index, inline);
        options.repo = value;
        index = next;
        break;
      }
      case '--token': {
        const [value, next] = valueOf(flag, index, inline);
        options.token = value;
        index = next;
        break;
      }
      case '-l':
      case '--local': {
        const [value, next] = valueOf(flag, index, inline);
        options.local = value;
        index = next;
        break;
      }
      case '-o':
      case '--out': {
        const [value, next] = valueOf(flag, index, inline);
        options.out = value;
        index = next;
        break;
      }
      case '--limit': {
        const [value, next] = valueOf(flag, index, inline);
        options.limit = Number(value);
        index = next;
        break;
      }
      case '--min-score': {
        const [value, next] = valueOf(flag, index, inline);
        options.minScore = Number(value);
        index = next;
        break;
      }
      case '--format': {
        const [value, next] = valueOf(flag, index, inline);
        options.format = value;
        index = next;
        break;
      }
      case '-i':
      case '--input': {
        const [value, next] = valueOf(flag, index, inline);
        options.input = value;
        index = next;
        break;
      }
      case '-c':
      case '--config': {
        const [value, next] = valueOf(flag, index, inline);
        options.config = value;
        index = next;
        break;
      }
      case '--max-pages': {
        const [value, next] = valueOf(flag, index, inline);
        options.maxPages = Number(value);
        index = next;
        break;
      }
      case '--issues-only':
        options.includePrs = false;
        break;
      case '--prs-only':
        options.includeIssues = false;
        break;
      case '--no-prs':
        options.includePrs = false;
        break;
      case '--no-issues':
        options.includeIssues = false;
        break;
      default:
        throw new Error(`Unknown option "${raw}". Run with --help to see supported options.`);
    }
  }

  if (!Number.isInteger(options.limit) || options.limit < 0) throw new Error('--limit must be a non-negative integer.');
  if (!Number.isFinite(options.minScore) || options.minScore < 0 || options.minScore > 100) {
    throw new Error('--min-score must be between 0 and 100.');
  }
  if (!Number.isInteger(options.maxPages) || options.maxPages < 1) throw new Error('--max-pages must be at least 1.');
  if (!['md', 'json', 'both'].includes(options.format)) throw new Error('--format must be md, json, or both.');
  if (!options.includePrs && !options.includeIssues) throw new Error('At least one of issues or pull requests must be enabled.');

  return options;
}

function inputShape(parsed) {
  if (Array.isArray(parsed)) return { items: parsed, repositoryMeta: null };
  if (parsed && Array.isArray(parsed.items)) {
    return { items: parsed.items, repositoryMeta: parsed.repository ?? null };
  }
  throw new Error('--input must contain a JSON array of GitHub issues or an object with an "items" array.');
}

function relativeInside(root, target) {
  const relative = path.relative(path.resolve(root), path.resolve(target)).replace(/\\/g, '/');
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return relative.replace(/\/+$/, '');
}

/**
 * @param {string[]} argv
 */
export async function run(argv = process.argv.slice(2)) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`error: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  if (options.help) {
    console.log(HELP);
    return;
  }
  if (options.version) {
    console.log(VERSION);
    return;
  }

  let input = null;
  if (options.input) {
    try {
      input = JSON.parse(await fs.promises.readFile(path.resolve(options.input), 'utf8'));
    } catch (error) {
      console.error(`error: could not read --input ${options.input}: ${error.message}`);
      process.exitCode = 1;
      return;
    }
  }

  let weights;
  if (options.config) {
    try {
      weights = (await loadConfig(options.config)).weights;
    } catch (error) {
      console.error(`error: ${error.message}`);
      process.exitCode = 1;
      return;
    }
  }

  const shaped = input ? inputShape(input) : { items: null, repositoryMeta: null };
  if (!options.repo && shaped.repositoryMeta?.full_name) options.repo = shaped.repositoryMeta.full_name;
  if (!options.repo) {
    console.error('error: --repo is required (for example --repo owner/project).');
    process.exitCode = 1;
    return;
  }

  try {
    const extraIgnorePrefixes = [];
    const relativeOut = relativeInside(options.local, options.out);
    if (relativeOut) extraIgnorePrefixes.push(relativeOut);
    if (options.input) {
      const relativeInput = relativeInside(options.local, options.input);
      if (relativeInput) extraIgnorePrefixes.push(relativeInput);
    }

    const report = await buildReport({
      repo: options.repo,
      token: options.token,
      localRoot: options.local,
      limit: options.limit,
      includePrs: options.includePrs,
      includeIssues: options.includeIssues,
      minScore: options.minScore,
      issueItems: shaped.items,
      repositoryMeta: shaped.repositoryMeta,
      weights,
      maxPages: options.maxPages,
      extraIgnorePrefixes,
      fetchImpl: globalThis.fetch,
    });

    const result = await writeReport(report, { outDir: options.out, format: options.format });
    const top = report.items[0];
    console.log(`codex-oss-triage ${VERSION}`);
    console.log(`Repository: ${report.repository.fullName}`);
    console.log(`Indexed ${report.stats.scannedFiles} local files; fetched ${report.stats.fetched} open items; included ${report.stats.included}.`);
    if (top) console.log(`Top item: #${top.number} ${top.title} (priority ${top.score}/100, ${top.priority})`);
    console.log(`Wrote ${result.files.length} files to ${result.directory}`);
  } catch (error) {
    console.error(`error: ${error.message}`);
    if (error.hint) console.error(`hint: ${error.hint}`);
    process.exitCode = 1;
  }
}
