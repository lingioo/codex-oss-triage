const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'also', 'am', 'an',
  'and', 'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being',
  'below', 'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does',
  'doing', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had',
  'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'herself', 'him',
  'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself',
  'just', 'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of',
  'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out',
  'over', 'own', 'same', 'she', 'should', 'so', 'some', 'such', 'than', 'that',
  'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these',
  'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up',
  'very', 'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who',
  'whom', 'why', 'will', 'with', 'would', 'you', 'your', 'yours', 'yourself',
  'yourselves', 'get', 'got', 'make', 'made', 'use', 'used', 'using', 'please',
  'thanks', 'thank', 'hello', 'hi', 'issue', 'bug', 'feature', 'request',
  'currently', 'expected', 'actual', 'would', 'like', 'need', 'needs', 'way',
  'work', 'working', 'doesnt', 'dont', 'cant', 'wont', 'isnt', 'arent',
]);

/**
 * Extract searchable terms from prose or a file path.
 * Handles ASCII tokens and CJK text (whole runs plus bigrams).
 *
 * @param {string} text
 * @returns {Set<string>}
 */
export function tokenize(text = '') {
  const tokens = new Set();
  const normalized = String(text).toLowerCase().normalize('NFKC');
  const matches = normalized.match(/[a-z0-9_]+|[\p{Script=Han}]+/gu) ?? [];

  for (const raw of matches) {
    if (/^[\p{Script=Han}]+$/u.test(raw)) {
      if (raw.length >= 2) tokens.add(raw);
      for (let index = 0; index < raw.length - 1; index += 1) {
        tokens.add(raw.slice(index, index + 2));
      }
      continue;
    }

    if (raw.length >= 3 && !STOP_WORDS.has(raw)) tokens.add(raw);
    if (raw.includes('_')) {
      for (const part of raw.split('_')) {
        if (part.length >= 3 && !STOP_WORDS.has(part)) tokens.add(part);
      }
    }
  }

  return tokens;
}

export function slugify(value, fallback = 'item') {
  const slug = String(value)
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  return slug || fallback;
}

export function daysSince(value, now = new Date()) {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return 0;
  return Math.max(0, Math.floor((now.getTime() - time) / 86_400_000));
}

export function isoDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'unknown' : date.toISOString().slice(0, 10);
}

export function isoDateTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'unknown' : date.toISOString().replace('.000Z', 'Z');
}

export function clip(value, max = 600) {
  const text = String(value ?? '').replace(/\r\n/g, '\n').trim();
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

export function escapeTable(value) {
  return String(value ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/\|/g, '\\|')
    .trim();
}

export function stripHtmlComments(value) {
  return String(value ?? '').replace(/<!--[\s\S]*?-->/g, '').trim();
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function toArray(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}
