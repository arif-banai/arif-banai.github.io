// Pure helpers for the GitHub snapshot. Tested in tests/github.test.ts.

const DAY = 86_400_000;

export function normalizeRepos(raw) {
  return raw
    .filter((r) => !r.private)
    .map((r) => ({
      name: r.name,
      description: r.description ?? null,
      stars: r.stargazers_count ?? 0,
      language: r.language ?? null,
      pushedAt: r.pushed_at,
      fork: Boolean(r.fork),
      archived: Boolean(r.archived),
      url: r.html_url,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function normalizeReleases(raw) {
  return raw
    .filter((r) => !r.draft && !r.prerelease)
    .map((r) => ({ tag: r.tag_name, name: r.name ?? null, date: r.published_at, url: r.html_url }))
    .slice(0, 10);
}

/** GraphQL commitContributionsByRepository -> { repo: { 'YYYY-MM-DD': count } } */
export function normalizeActivity(byRepoRaw) {
  const out = {};
  for (const entry of byRepoRaw ?? []) {
    const name = entry.repository?.name;
    if (!name) continue;
    const days = (out[name] ??= {});
    for (const n of entry.contributions?.nodes ?? []) {
      const d = String(n.occurredAt).slice(0, 10);
      days[d] = (days[d] ?? 0) + (n.commitCount ?? 0);
    }
  }
  return out;
}

/** Returns a list of problems; empty means the snapshot is usable. */
export function validateSnapshot(s) {
  const errors = [];
  if (!s || typeof s !== 'object') return ['snapshot is not an object'];
  if (!s.fetchedAt) errors.push('missing fetchedAt');
  if (!Array.isArray(s.repos) || s.repos.length === 0) errors.push('repo list is empty');
  else if (s.repos.some((r) => !r.name || !r.url)) errors.push('a repo is missing name or url');
  return errors;
}

/** The data part of a snapshot: everything except timestamps of the fetch itself. */
export function dataOf(s) {
  if (!s) return null;
  const { fetchedAt, lastChecked, activity, ...rest } = s;
  return { ...rest, activity: activity?.byRepo ?? {} };
}

/**
 * The fresh snapshot is always written (the build uses it), but `changed` says whether it is
 * worth committing: true when the data changed, or when lastChecked is 30+ days old
 * (a keepalive commit so GitHub doesn't disable the scheduled workflow).
 * Returns { snapshot, changed }.
 */
export function mergeKeepalive(prev, next, now = new Date()) {
  const same = Boolean(prev) && JSON.stringify(dataOf(prev)) === JSON.stringify(dataOf(next));
  const stale = !prev?.lastChecked || now.getTime() - Date.parse(prev.lastChecked) >= 30 * DAY;
  const stamp = now.toISOString();
  if (same && !stale) {
    return { snapshot: { ...next, fetchedAt: prev.fetchedAt, lastChecked: prev.lastChecked }, changed: false };
  }
  return { snapshot: { ...next, fetchedAt: same ? prev.fetchedAt : stamp, lastChecked: stamp }, changed: true };
}

/** A REST commit object authored by `user` (not a bot, not another contributor). */
export function isOwnCommit(c, user) {
  const login = c?.author?.login ?? '';
  return login.toLowerCase() === String(user).toLowerCase() && !/\[bot\]$/i.test(login);
}
