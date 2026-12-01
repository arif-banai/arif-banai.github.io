import { describe, expect, it } from 'vitest';
import { safeJson } from '../src/lib/json';

describe('safeJson', () => {
  it('cannot close the surrounding script tag', () => {
    const out = safeJson({ message: '</script><img src=x onerror=alert(1)>' });
    expect(out).not.toContain('<');
    expect(JSON.parse(out).message).toBe('</script><img src=x onerror=alert(1)>');
  });
});
