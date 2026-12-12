import { describe, expect, it } from 'vitest';
import { scanForTokens } from './token-scan';

const reasons = (text: string): string[] => scanForTokens(text).map((finding) => finding.reason);

describe('scanForTokens', () => {
  it('finds Bearer and Basic values', () => {
    expect(reasons('Bearer abcdefghijklmnop')).toEqual(['bearer']);
    expect(reasons('Basic dXNlcjpwYXNzd29yZA==')).toEqual(['basic']);
  });

  it('finds a JWT and keys with a known prefix', () => {
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghij';
    expect(reasons(`token=${jwt}`)).toEqual(['jwt']);
    expect(reasons('key ghp_abcdefghijklmnopqrstuvwxyz0123456789')).toEqual(['key-prefix']);
    expect(reasons('sk_live_abcdefgh12345678')).toEqual(['key-prefix']);
  });

  it('finds user info in a URL', () => {
    const [finding] = scanForTokens('https://bob:hunter22@example.com/x');
    expect(finding?.reason).toBe('url-userinfo');
    expect('https://bob:hunter22@example.com/x'.slice(finding?.start, finding?.end)).toBe(
      'bob:hunter22',
    );
  });

  it('finds a long random string but not words or plain numbers', () => {
    expect(reasons('x=Zk3Jd9QpLm2Vx8Rt5Nb7Hc4Ws6Yf1Ga0Ue')).toEqual(['high-entropy']);
    expect(reasons('the quick brown fox jumps over the lazy dog')).toEqual([]);
    expect(reasons('12345678901234567890123456789012345')).toEqual([]);
    expect(reasons('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa1')).toEqual([]);
  });

  it('never flags variable and secret references', () => {
    expect(scanForTokens('Bearer {{secret:token}}')).toEqual([]);
    expect(scanForTokens('{{baseUrl}}/pets/{petId}')).toEqual([]);
  });

  it('returns ordered findings that do not overlap', () => {
    const text = 'a Bearer abcdefghijklmnop b ghp_abcdefghijklmnopqrstuvwxyz0123';
    const found = scanForTokens(text);
    expect(found.map((f) => f.reason)).toEqual(['bearer', 'key-prefix']);
    expect(found[0]!.end).toBeLessThanOrEqual(found[1]!.start);
  });
});
