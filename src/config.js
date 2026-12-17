export const DEFAULT_WEIGHTS = Object.freeze({
  security: 25,
  bug: 12,
  feature: 5,
  docs: 4,
  maintenance: 4,
  criticalLabel: 18,
  highLabel: 10,
  regressionLabel: 8,
  confirmed: 4,
  helpWanted: 4,
  needsTriage: 5,
  breaking: 8,
  ageMax: 30,
  reactionsMax: 10,
  commentsMax: 6,
  openPr: 8,
  draftPr: -15,
  reviewRequested: 8,
  needsReview: 6,
  unassigned: 4,
});

const NON_NEGATIVE_KEYS = new Set([
  'security', 'bug', 'feature', 'docs', 'maintenance',
  'criticalLabel', 'highLabel', 'regressionLabel', 'confirmed',
  'helpWanted', 'needsTriage', 'breaking',
  'ageMax', 'reactionsMax', 'commentsMax',
  'openPr', 'draftPr', 'reviewRequested', 'needsReview', 'unassigned',
]);

/**
 * Merge partial custom weights over the defaults and validate every value.
 * Only additive weights may be negative; caps and positive bonuses must be >= 0.
 *
 * @param {Record<string, number>} [input]
 * @returns {Record<string, number>}
 */
export function normalizeWeights(input = {}) {
  if (input == null || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Weights must be a JSON object.');
  }
  const merged = { ...DEFAULT_WEIGHTS };

  for (const [key, value] of Object.entries(input)) {
    if (!(key in DEFAULT_WEIGHTS)) {
      throw new Error(`Unknown weight "${key}". Valid keys: ${Object.keys(DEFAULT_WEIGHTS).join(', ')}.`);
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`Weight "${key}" must be a finite number.`);
    }
    if (key !== 'draftPr' && NON_NEGATIVE_KEYS.has(key) && value < 0) {
      throw new Error(`Weight "${key}" must be zero or greater. Only "draftPr" may be negative.`);
    }
    merged[key] = value;
  }

  return merged;
}

/**
 * Read a JSON config file with a top-level "weights" object (or a bare weights object).
 *
 * @param {string} filePath
 * @returns {Promise<{ weights: Record<string, number>, path: string }>}
 */
export async function loadConfig(filePath) {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const absolute = path.resolve(filePath);
  let parsed;
  try {
    parsed = JSON.parse(await fs.readFile(absolute, 'utf8'));
  } catch (error) {
    throw new Error(`Could not read config ${filePath}: ${error.message}`);
  }

  if (parsed == null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Config must be a JSON object with a "weights" object.');
  }

  const weightsInput = parsed.weights ?? parsed;
  return { weights: normalizeWeights(weightsInput), path: absolute };
}
