import { normalizeWeights } from './config.js';
import { daysSince } from './util.js';

const SECURITY_RE = /\b(security|cve-\d+|vulnerabilit(?:y|ies)|xss|csrf|ssrf|sql injection|command injection|path traversal|auth(?:entication|orization)? bypass|leak(?:s|ed|ing)? (?:secrets?|tokens?|credentials?))\b/i;
const BUG_RE = /\b(bug|crash(?:es|ed|ing)?|exception|regression|broken|fails?|failing|incorrect|wrong result|stack trace|traceback)\b/i;
const DOCS_RE = /\b(docs?|documentation|readme|typo|documented)\b/i;
const FEATURE_RE = /\b(feature request|enhancement|add support|support for|would be nice|proposal|new option|allow)\b/i;
const QUESTION_RE = /\b(question|how (?:do|can|to)|is it possible|usage help)\b/i;
const MAINTENANCE_RE = /\b(chore|refactor|dependencies|dependency|upgrade|ci|build|release|cleanup)\b/i;

function labelNames(item) {
  return (item.labels ?? [])
    .map(label => (typeof label === 'string' ? label : label?.name ?? ''))
    .filter(Boolean);
}

function hasLabel(labels, pattern) {
  return labels.some(label => pattern.test(label));
}

export function classifyItem(item) {
  const labels = labelNames(item);
  const title = String(item.title ?? '');
  const body = String(item.body ?? '');
  const text = `${title}\n${body}`;

  if (item.pull_request || item.kind === 'pull' || item.isPullRequest) {
    return { kind: 'pull', type: 'review', labels };
  }

  let type = 'other';
  if (hasLabel(labels, /\bsecurity\b/i) || SECURITY_RE.test(text)) type = 'security';
  else if (hasLabel(labels, /\b(bug|defect|regression)\b/i) || BUG_RE.test(text)) type = 'bug';
  else if (hasLabel(labels, /\b(docs?|documentation)\b/i) || DOCS_RE.test(title)) type = 'docs';
  else if (hasLabel(labels, /\b(enhancement|feature|feature request)\b/i) || FEATURE_RE.test(text)) type = 'feature';
  else if (hasLabel(labels, /\bquestion\b/i) || QUESTION_RE.test(title)) type = 'question';
  else if (hasLabel(labels, /\b(chore|dependencies|maintenance|refactor)\b/i) || MAINTENANCE_RE.test(title)) type = 'maintenance';

  return { kind: 'issue', type, labels };
}

export function priorityBand(score) {
  if (score >= 75) return 'critical';
  if (score >= 55) return 'high';
  if (score >= 35) return 'medium';
  return 'low';
}

/**
 * Transparent heuristic score (0-100) for maintainer attention.
 * The goal is explainability, not a prediction model.
 */
export function scoreItem(item, options = {}) {
  const { now = new Date() } = options;
  const weights = normalizeWeights(options.weights);
  const { kind, type, labels } = classifyItem(item);
  const reasons = [];
  let score = 0;

  const add = (code, label, points) => {
    if (!points) return;
    score += points;
    reasons.push({ code, label, points });
  };

  if (type === 'security') add('security', 'Security-related issue', weights.security);
  else if (type === 'bug') add('bug', 'Bug or regression', weights.bug);
  else if (type === 'docs') add('docs', 'Documentation improvement', weights.docs);
  else if (type === 'feature') add('feature', 'Feature request', weights.feature);
  else if (type === 'maintenance') add('maintenance', 'Maintenance task', weights.maintenance);

  if (hasLabel(labels, /\b(critical|blocker|p0|priority:\s*critical)\b/i)) {
    add('critical-label', 'Critical / blocker label', weights.criticalLabel);
  } else if (hasLabel(labels, /\b(high|p1|priority:\s*high|important)\b/i)) {
    add('high-label', 'High-priority label', weights.highLabel);
  }
  if (hasLabel(labels, /\bregression\b/i) && type !== 'bug') add('regression-label', 'Regression label', weights.regressionLabel);
  if (hasLabel(labels, /\bconfirmed\b|\breproduced\b/i)) add('confirmed', 'Confirmed or reproduced', weights.confirmed);
  if (hasLabel(labels, /\bhelp wanted\b/i)) add('help-wanted', 'Help wanted', weights.helpWanted);
  if (hasLabel(labels, /\b(needs[- ]triage|untriaged|triage)\b/i)) add('needs-triage', 'Needs triage', weights.needsTriage);
  if (hasLabel(labels, /\bbreaking\b/i)) add('breaking', 'Potentially breaking change', weights.breaking);

  const ageDays = daysSince(item.created_at, now);
  const agePoints = Math.min(weights.ageMax, Math.floor((ageDays / 6) * (weights.ageMax / 30)));
  add('age', `Open for ${ageDays} day${ageDays === 1 ? '' : 's'}`, agePoints);

  const reactions = Number(item.reactions?.total_count ?? 0);
  if (reactions > 0) {
    add('reactions', `${reactions} reaction${reactions === 1 ? '' : 's'}`, Math.min(weights.reactionsMax, reactions * 2));
  }

  const comments = Number(item.comments ?? 0);
  if (comments >= 2) {
    add('discussion', `${comments} comments`, Math.min(weights.commentsMax, Math.floor(comments / 2)));
  }

  if (kind === 'pull') {
    add('open-pr', 'Open pull request', weights.openPr);
    if (item.draft) add('draft', 'Draft pull request', weights.draftPr);
    const reviewers = item.requested_reviewers?.length ?? 0;
    if (reviewers > 0) add('review-requested', 'Review requested', weights.reviewRequested);
    if (hasLabel(labels, /\bneeds[- ]review\b|\breview\b/i)) add('needs-review', 'Needs review label', weights.needsReview);
  } else if ((item.assignees?.length ?? 0) === 0) {
    add('unassigned', 'No assignee yet', weights.unassigned);
  }

  const bounded = Math.max(0, Math.min(100, Math.round(score)));
  return {
    ...classifyItem(item),
    score: bounded,
    priority: priorityBand(bounded),
    reasons,
    ageDays,
  };
}
