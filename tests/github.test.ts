import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs module
import { mergeKeepalive, normalizeActivity, normalizeRepos, validateSnapshot } from '../scripts/github-lib.mjs';

const repo = { name: 'MusicBot', url: 'https://github.com/arif-banai/MusicBot', stars: 182 };
const base = {
  fetchedAt: '2026-11-01T00:00:00.000Z', lastChecked: '2026-11-01T00:00:00.000Z', user: 'arif-banai',
  repos: [repo], releases: {}, latestPush: null, activity: { window: null, byRepo: {} },
};

describe('validateSnapshot', () => {
  it('rejects an empty repo list', () => {
    expect(validateSnapshot({ ...base, repos: [] })).toContain('repo list is empty');
  });
  it('rejects a missing fetchedAt', () => {
    expect(validateSnapshot({ ...base, fetchedAt: undefined })).toContain('missing fetchedAt');
  });
  it('accepts a good snapshot', () => {
    expect(validateSnapshot(base)).toEqual([]);
  });
});

describe('mergeKeepalive', () => {
  it('keeps previous timestamps when data is unchanged and fresh', () => {
    const now = new Date('2026-11-20T00:00:00Z');
    const { snapshot, changed } = mergeKeepalive(base, { ...base, fetchedAt: 'x', lastChecked: 'x' }, now);
    expect(changed).toBe(false);
    expect(snapshot.lastChecked).toBe(base.lastChecked);
  });
  it('refreshes lastChecked after 30 days even when data is unchanged', () => {
    const now = new Date('2026-12-01T00:00:00Z');
    const { snapshot, changed } = mergeKeepalive(base, { ...base }, now);
    expect(changed).toBe(true);
    expect(snapshot.lastChecked).toBe(now.toISOString());
    expect(snapshot.fetchedAt).toBe(base.fetchedAt);
  });
  it('marks changed data with a new fetchedAt', () => {
    const now = new Date('2026-11-02T00:00:00Z');
    const next = { ...base, repos: [{ ...repo, stars: 183 }] };
    const { snapshot, changed } = mergeKeepalive(base, next, now);
    expect(changed).toBe(true);
    expect(snapshot.fetchedAt).toBe(now.toISOString());
  });
});

describe('normalizers', () => {
  it('drops private repos and maps fields', () => {
    const out = normalizeRepos([
      { name: 'b', private: true },
      { name: 'a', stargazers_count: 2, pushed_at: 'p', html_url: 'u', fork: false },
    ]);
    expect(out).toEqual([{ name: 'a', description: null, stars: 2, language: null, pushedAt: 'p', fork: false, archived: false, url: 'u' }]);
  });
  it('sums commits per repo per day', () => {
    const out = normalizeActivity([
      { repository: { name: 'MusicBot' }, contributions: { nodes: [
        { occurredAt: '2026-11-30T05:00:00Z', commitCount: 2 },
        { occurredAt: '2026-11-30T09:00:00Z', commitCount: 1 },
      ] } },
    ]);
    expect(out).toEqual({ MusicBot: { '2026-11-30': 3 } });
  });
});

describe('isOwnCommit', () => {
  it('accepts the owner and rejects bots and other contributors', async () => {
    // @ts-expect-error plain .mjs module
    const { isOwnCommit } = await import('../scripts/github-lib.mjs');
    expect(isOwnCommit({ author: { login: 'arif-banai' } }, 'arif-banai')).toBe(true);
    expect(isOwnCommit({ author: { login: 'github-actions[bot]' } }, 'arif-banai')).toBe(false);
    expect(isOwnCommit({ author: { login: 'mwessman' } }, 'arif-banai')).toBe(false);
    expect(isOwnCommit({ author: null }, 'arif-banai')).toBe(false);
  });
});
