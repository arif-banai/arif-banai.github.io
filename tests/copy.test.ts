import { afterEach, describe, expect, it } from 'vitest';
import { assertNoDrafts, findDrafts } from '../src/lib/copy';

describe('findDrafts', () => {
  it('finds a nested draft', () => {
    expect(findDrafts({ a: { draft: true, text: 'x' } })).toEqual(['a']);
  });
  it('finds drafts inside arrays', () => {
    expect(findDrafts({ facts: [{ text: 'ok', draft: false }, { text: 'x', draft: true }] })).toEqual(['facts[1]']);
  });
  it('ignores approved copy', () => {
    expect(findDrafts({ a: { draft: false, text: 'x' }, b: null })).toEqual([]);
  });
});

describe('assertNoDrafts', () => {
  const prev = process.env.STRICT_COPY;
  afterEach(() => { process.env.STRICT_COPY = prev; });

  it('throws in strict mode when drafts exist', () => {
    process.env.STRICT_COPY = '1';
    expect(() => assertNoDrafts({ bio: { text: 'x', draft: true } }, 'home')).toThrow(/home.*bio/);
  });
  it('passes outside strict mode', () => {
    delete process.env.STRICT_COPY;
    expect(() => assertNoDrafts({ bio: { text: 'x', draft: true } }, 'home')).not.toThrow();
  });
});
