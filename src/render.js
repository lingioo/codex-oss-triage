import fs from 'node:fs';
import path from 'node:path';
import { clip, escapeTable, isoDate, isoDateTime, pluralize } from './util.js';

function metaLabels(labels) {
  return labels.length > 0 ? labels.join(', ') : 'none';
}

function typeTitle(entry) {
  const names = {
    security: 'SECURITY',
    bug: 'BUG',
    docs: 'DOCS',
    feature: 'FEATURE',
    question: 'QUESTION',
    maintenance: 'MAINTENANCE',
    review: 'PR REVIEW',
    other: 'TRIAGE',
  };
  return names[entry.type] ?? 'TRIAGE';
}

export function acceptanceCriteria(entry) {
  if (entry.kind === 'pull') {
    return [
      'Review the diff against the stated goal and list blocking issues with file and line references.',
      'Check whether tests cover the changed behavior and call out missing edge cases.',
      'Flag backwards-incompatible changes and suggest the smallest safe alternative.',
      'End with a clear recommendation: approve, request changes, or comment only.',
    ];
  }

  const common = [
    'Reproduce or confirm the reported behavior and record the result.',
    'Make the smallest coherent change that addresses the request without unrelated refactors.',
    'Add or update a regression test that fails before the change and passes after it where practical.',
    'Run the repository\'s documented checks and update user-facing docs when behavior changes.',
  ];

  if (entry.type === 'security') {
    return [
      'Confirm the reported security impact without publishing exploit details.',
      ...common,
      'Note any disclosure, backport, or release coordination needed before merge.',
    ];
  }
  if (entry.type === 'docs') {
    return [
      'Verify the current behavior or existing wording that the report refers to.',
      'Update the smallest relevant section and add one concrete, copy-pasteable example.',
      ...common.slice(2),
    ];
  }
  if (entry.type === 'feature') {
    return [
      'Clarify the user-facing behavior and the smallest API or CLI surface that solves it.',
      ...common,
      'Document the new behavior with one complete example.',
    ];
  }
  if (entry.type === 'question') {
    return [
      'Answer the question with links to the relevant code, docs, or examples.',
      'If the question exposes a real gap, suggest a minimal docs or bug follow-up.',
      'Avoid changing production code unless the answer proves a defect.',
    ];
  }
  if (entry.type === 'maintenance') {
    return [
      'Confirm the change preserves behavior and keeps the public surface stable.',
      ...common,
    ];
  }
  return common;
}

function suggestedPrompt(entry, report) {
  const repo = report.repository.fullName;
  const likely = entry.likelyFiles.length > 0
    ? entry.likelyFiles.map(file => `- ${file.path}`).join('\n')
    : '- No strong file match was found. Start by locating the relevant modules and tests.';
  const excerpt = clip(entry.bodyExcerpt, 700)
    .split('\n')
    .map(line => `> ${line}`)
    .join('\n') || '> No description was provided.';

  return [
    `You are contributing to ${repo}. Work from the checked-out repository root and inspect the code before editing.`,
    '',
    `Task: #${entry.number} — ${entry.title}`,
    `Link: ${entry.url}`,
    `Type: ${entry.type}`,
    '',
    'Problem / request excerpt:',
    excerpt,
    '',
    'Likely files to inspect first:',
    likely,
    '',
    'Requirements:',
    ...acceptanceCriteria(entry).map(criterion => `- ${criterion}`),
    '- Keep the patch focused and consistent with the existing architecture.',
    '- Run the documented tests and report the exact commands and results.',
    '- If the task is already fixed or ambiguous, stop and explain what you found instead of guessing.',
    '',
  ].join('\n');
}

export function renderItemBrief(entry, report) {
  const heading = `# [${typeTitle(entry)}] ${entry.title.replace(/\s+/g, ' ').trim()}`;
  const reasonLines = entry.reasons.length > 0
    ? entry.reasons.map(reason => `- ${reason.label} (${reason.points >= 0 ? '+' : ''}${reason.points})`)
    : ['- No scoring signals were available.'];

  const fileTable = entry.likelyFiles.length > 0
    ? [
        '| File | Match | Score |',
        '| --- | --- | ---: |',
        ...entry.likelyFiles.map(file =>
          `| \`${escapeTable(file.path)}\` | ${escapeTable(file.matched.join(', ') || 'path reference')}${file.pathBoosted ? ' · path boost' : ''} | ${file.score.toFixed(1)} |`),
      ].join('\n')
    : 'No strong lexical match was found in the local checkout. The prompt below tells Codex to locate the relevant files first.';

  const excerpt = entry.bodyExcerpt
    ? entry.bodyExcerpt.split('\n').map(line => `> ${line}`).join('\n')
    : '> No description was provided.';

  return `${heading}

> **Item:** [#${entry.number}](${entry.url}) · **Priority:** ${entry.score}/100 (${entry.priority}) · **Opened:** ${isoDate(entry.createdAt)} (${entry.ageDays}d ago)  
> **Author:** @${entry.author} · **Comments:** ${entry.comments} · **Reactions:** ${entry.reactions} · **Labels:** ${metaLabels(entry.labels)}

[Back to triage index](index.md)

## Why it surfaced

${reasonLines.join('\n')}

## Likely files

${fileTable}

## Original report excerpt

${excerpt}

## Acceptance criteria

${acceptanceCriteria(entry).map(item => `- [ ] ${item}`).join('\n')}

## Suggested Codex prompt

\`\`\`\`text
${suggestedPrompt(entry, report)}
\`\`\`\`
`;
}

export function renderIndex(report) {
  const { repository, stats, items } = report;
  const typeSummary = Object.entries(stats.byType)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([type, count]) => `${type}: ${count}`)
    .join(' · ') || 'none';
  const prioritySummary = Object.entries(stats.byPriority)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([priority, count]) => `${priority}: ${count}`)
    .join(' · ') || 'none';

  const rows = items.map(entry => {
    const title = escapeTable(entry.title).replace(/\[/g, '\\[').replace(/\]/g, '\\]');
    const files = entry.likelyFiles.slice(0, 2).map(file => `\`${escapeTable(file.path)}\``).join(', ') || '—';
    return `| **${entry.score}** ${entry.priority} | [${entry.kind === 'pull' ? 'PR' : 'Issue'} #${entry.number}: ${title}](${entry.fileName}) | ${entry.type} | ${entry.ageDays}d | ${files} |`;
  });

  const queue = rows.length > 0
    ? [
        '| Priority | Work item | Type | Age | Likely files |',
        '| --- | --- | --- | ---: | --- |',
        ...rows,
      ].join('\n')
    : 'No open issues or pull requests matched the current filters.';

  return `# Maintainer triage — ${repository.fullName}

> Generated by **codex-oss-triage** on ${isoDateTime(report.generatedAt)}.  
> ${pluralize(stats.included, 'work item')} included from ${stats.fetched} open items · ${pluralize(stats.scannedFiles, 'local file')} scanned.

${repository.description ? `**Repository:** [${repository.fullName}](${repository.url}) — ${repository.description.replace(/\s+/g, ' ').trim()}\n\n` : ''}**Types:** ${typeSummary}  
**Priority bands:** ${prioritySummary}  
${stats.pullRequests > 0 ? `**Pull requests:** ${stats.pullRequests} ready for attention\n` : ''}
## Priority queue

${queue}

## How to use these briefs with Codex

1. Open the highest-priority brief above.
2. Skim **Likely files** and **Acceptance criteria**; correct anything that looks off.
3. Give the repository checkout and the **Suggested Codex prompt** to Codex.
4. Review the resulting diff, run the tests it reports, and resolve or update the linked issue.

The briefs are intentionally deterministic and dependency-free. They organize context; a maintainer still decides what should be built and merged.

## Generated files

- \`index.md\` — this queue
- \`issue-<number>.md\` / \`pr-<number>.md\` — one brief per work item
- \`report.json\` — machine-readable report (when JSON output is enabled)
`;
}

export function renderJson(report) {
  return `${JSON.stringify(report, null, 2)}\n`;
}

/**
 * Write the report to disk.
 * @param {ReturnType<typeof import('./triage.js').buildReport>} report
 * @param {{ outDir?: string, format?: 'md'|'json'|'both' }} options
 */
export async function writeReport(report, options = {}) {
  const { outDir = 'triage', format = 'both' } = options;
  if (!['md', 'json', 'both'].includes(format)) {
    throw new Error(`Unknown output format "${format}". Use md, json, or both.`);
  }

  const absoluteOut = path.resolve(outDir);
  await fs.promises.mkdir(absoluteOut, { recursive: true });
  const written = [];

  if (format === 'md' || format === 'both') {
    for (const entry of report.items) {
      const target = path.join(absoluteOut, entry.fileName);
      await fs.promises.writeFile(target, renderItemBrief(entry, report), 'utf8');
      written.push(target);
    }
    const indexPath = path.join(absoluteOut, 'index.md');
    await fs.promises.writeFile(indexPath, renderIndex(report), 'utf8');
    written.push(indexPath);
  }

  if (format === 'json' || format === 'both') {
    const jsonPath = path.join(absoluteOut, 'report.json');
    await fs.promises.writeFile(jsonPath, renderJson(report), 'utf8');
    written.push(jsonPath);
  }

  return { directory: absoluteOut, files: written };
}
