// Hand-written copy carries `draft: true` until Arif approves it.
// With STRICT_COPY=1 (master deploys) a page that renders draft copy fails the build.

export function findDrafts(obj: unknown, path = ''): string[] {
  if (obj === null || typeof obj !== 'object') return [];
  if (Array.isArray(obj)) return obj.flatMap((v, i) => findDrafts(v, `${path}[${i}]`));
  const rec = obj as Record<string, unknown>;
  const here = rec.draft === true ? [path || '(root)'] : [];
  const nested = Object.entries(rec)
    .filter(([k]) => k !== 'draft')
    .flatMap(([k, v]) => findDrafts(v, path ? `${path}.${k}` : k));
  return [...here, ...nested];
}

export function assertNoDrafts(obj: unknown, label: string): void {
  if (process.env.STRICT_COPY !== '1') return;
  const drafts = findDrafts(obj);
  if (drafts.length) {
    throw new Error(`[strict copy] ${label} renders unapproved draft copy: ${drafts.join(', ')}`);
  }
}
