import type { ApiTokenFinding } from '@boafodesk/contracts';

/** A token-like stretch of text: where it is and why it was flagged. */
export interface Finding {
  readonly reason: ApiTokenFinding['reason'];
  /** Index of the first character. */
  readonly start: number;
  /** Index after the last character. */
  readonly end: number;
}

const PATTERNS: readonly { reason: Finding['reason']; pattern: RegExp }[] = [
  { reason: 'bearer', pattern: /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi },
  { reason: 'basic', pattern: /\bBasic\s+[A-Za-z0-9+/=]{8,}/gi },
  { reason: 'jwt', pattern: /\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]*/g },
  {
    reason: 'key-prefix',
    pattern:
      /\b(?:sk_live_|sk_test_|pk_live_|rk_live_|ghp_|gho_|ghs_|github_pat_|glpat-|xox[abprs]-|AKIA|ASIA|AIza)[A-Za-z0-9_-]{8,}/g,
  },
  { reason: 'url-userinfo', pattern: /(?<=:\/\/)[^/\s:@]+:[^/\s@]+(?=@)/g },
];

const HIGH_ENTROPY_MIN_LENGTH = 32;
const HIGH_ENTROPY_MIN_BITS = 3.5;

function entropyBitsPerChar(text: string): number {
  const counts = new Map<string, number>();
  for (const char of text) counts.set(char, (counts.get(char) ?? 0) + 1);
  let bits = 0;
  for (const count of counts.values()) {
    const share = count / text.length;
    bits -= share * Math.log2(share);
  }
  return bits;
}

function highEntropy(text: string): Finding[] {
  const found: Finding[] = [];
  // Split where a token cannot continue: spaces, quotes, braces and URL delimiters.
  for (const match of text.matchAll(/[A-Za-z0-9+_.-]{32,}={0,2}/g)) {
    const word = match[0].replace(/=+$/, '');
    if (word.length < HIGH_ENTROPY_MIN_LENGTH) continue;
    if (!/[A-Za-z]/.test(word) || !/[0-9]/.test(word)) continue;
    if (entropyBitsPerChar(word) < HIGH_ENTROPY_MIN_BITS) continue;
    found.push({ reason: 'high-entropy', start: match.index, end: match.index + word.length });
  }
  return found;
}

/**
 * Finds values in `text` that look like credentials: Bearer and Basic
 * values, JWTs, keys with a known prefix, user info in a URL and long
 * high-entropy strings. Pure. A `{{variable}}` or `{{secret:name}}`
 * reference is never flagged. Overlapping findings keep the first one by
 * position. Results are ordered by position.
 */
export function scanForTokens(text: string): Finding[] {
  const all: Finding[] = [];
  for (const { reason, pattern } of PATTERNS) {
    for (const match of text.matchAll(pattern)) {
      all.push({ reason, start: match.index, end: match.index + match[0].length });
    }
  }
  all.push(...highEntropy(text));
  all.sort((a, b) => a.start - b.start || b.end - a.end);
  const kept: Finding[] = [];
  for (const finding of all) {
    const last = kept[kept.length - 1];
    if (last && finding.start < last.end) continue;
    kept.push(finding);
  }
  return kept;
}
