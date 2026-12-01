// Pure selectors over the site data. No I/O here; see load.ts.

export type Copy = { text: string; draft?: boolean } | null;
export type Kind = 'software' | 'apprenticeship' | 'early';

export interface Role {
  company: string;
  short: string;
  title: string;
  start: string; // YYYY-MM
  end: string | null; // YYYY-MM or null (current)
  location: string | null;
  city: string | null;
  mode: string | null;
  kind: Kind;
  blurb: Copy;
}

export interface Repo {
  name: string;
  description: string | null;
  stars: number;
  language: string | null;
  pushedAt: string;
  fork: boolean;
  archived: boolean;
  url: string;
}

export interface Release { tag: string; name: string | null; date: string; url: string }
export interface Push { repo: string; message: string; date: string; url: string }

export interface Snapshot {
  fetchedAt: string;
  lastChecked: string;
  user: string;
  repos: Repo[];
  releases: Record<string, Release[]>;
  latestPush: Push | null;
  activity: { window: { from: string; to: string } | null; byRepo: Record<string, Record<string, number>> };
}

export interface Profile {
  name: string;
  handle: string;
  headline: string;
  city: string;
  region: string;
  teamShort: string;
  photo: string | null;
  bio: Copy;
  bio1999: Copy;
  links: { label: string; url: string }[];
  education: { school: string; degree: string; start: number; end: number; note: string | null; city: string | null }[];
  certifications: { name: string; date: string }[];
  languages: string[];
  hobbies: string[];
  featured: { repo: string; title: string; since: string; blurb: Copy }[];
  handProjects: { title: string; years: string; since: string; blurb: Copy }[];
  siteSince: string;
  giscus: { repo: string; repoId: string | null; category: string; categoryId: string | null };
}

export interface Stories {
  incidents: { title: string; date: string; body: string; draft?: boolean }[];
  facts: { text: string; draft?: boolean }[];
  card: { tagline: Copy };
  bot: { about: Copy; hobbies: Copy };
}

export interface Project {
  title: string;
  repo: string | null;
  url: string | null;
  blurb: Copy;
  stars: number | null;
  language: string | null;
  pushedAt: string | null;
  latestRelease: Release | null;
  years: string | null;
}

// ---------- dates ----------

export function parseYm(s: string): Date {
  const [y, m] = String(s).split('-').map(Number);
  return new Date(Date.UTC(y, (m ?? 1) - 1, 1));
}

export function monthsBetween(a: Date, b: Date): number {
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
}

export function daysBetween(aIso: string, bIso: string): number {
  const a = Date.parse(aIso);
  const b = Date.parse(bIso);
  return Math.floor((b - a) / 86_400_000);
}

/** Hour of day (0-23) in America/New_York for an ISO timestamp. */
export function nyHour(iso: string): number {
  const h = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' })
    .format(new Date(iso));
  return Number(h);
}

export function nyTime(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  }).format(new Date(iso));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function fmtYm(s: string | null): string {
  if (!s) return 'now';
  const d = parseYm(s);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export function yearOf(s: string | null): string {
  return s ? String(parseYm(s).getUTCFullYear()) : 'now';
}
export function roleSpan(r: Role): string {
  const a = yearOf(r.start);
  const b = r.end ? yearOf(r.end) : 'now';
  return a === b ? a : `${a} to ${b}`;
}

// ---------- roles ----------

const byStartDesc = (a: Role, b: Role) => parseYm(b.start).getTime() - parseYm(a.start).getTime();

export function currentRole(roles: Role[]): Role {
  const open = roles.filter((r) => r.end === null).sort(byStartDesc);
  return open[0] ?? [...roles].sort(byStartDesc)[0];
}

export function rolesByKind(roles: Role[], ...kinds: Kind[]): Role[] {
  return roles.filter((r) => kinds.includes(r.kind)).sort(byStartDesc);
}

export function roleMonths(r: Role, now: Date): number {
  const end = r.end ? parseYm(r.end) : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return Math.max(0, monthsBetween(parseYm(r.start), end));
}

export function totalExperienceYears(roles: Role[], now: Date): number {
  const months = rolesByKind(roles, 'software').reduce((sum, r) => sum + roleMonths(r, now), 0);
  return Math.floor(months / 12);
}

// ---------- github ----------

export type SleepStatus = 'outage' | 'ok' | 'unknown';
export function sleepStatus(iso: string | null): SleepStatus {
  if (!iso) return 'unknown';
  const h = nyHour(iso);
  return h >= 1 && h < 5 ? 'outage' : 'ok';
}

export function latestPush(gh: Snapshot): Push | null {
  return gh.latestPush ?? null;
}

export function repoByName(gh: Snapshot, name: string): Repo | undefined {
  return gh.repos.find((r) => r.name.toLowerCase() === name.toLowerCase());
}

export function featuredProjects(profile: Profile, gh: Snapshot): Project[] {
  const live: Project[] = profile.featured.map((f) => {
    const r = repoByName(gh, f.repo);
    return {
      title: f.title,
      repo: f.repo,
      url: r?.url ?? `https://github.com/${profile.handle}/${f.repo}`,
      blurb: f.blurb,
      stars: r ? r.stars : null,
      language: r?.language ?? null,
      pushedAt: r?.pushedAt ?? null,
      latestRelease: gh.releases[f.repo]?.[0] ?? null,
      years: null,
    };
  });
  const hand: Project[] = profile.handProjects.map((p) => ({
    title: p.title, repo: null, url: null, blurb: p.blurb, stars: null,
    language: null, pushedAt: null, latestRelease: null, years: p.years,
  }));
  return [...live, ...hand];
}

export function otherRepos(profile: Profile, gh: Snapshot): Repo[] {
  const featured = new Set(profile.featured.map((f) => f.repo.toLowerCase()));
  return gh.repos
    .filter((r) => !r.fork && !featured.has(r.name.toLowerCase()) && r.name.toLowerCase() !== `${profile.handle}.github.io`)
    .sort((a, b) => b.stars - a.stars || Date.parse(b.pushedAt) - Date.parse(a.pushedAt));
}

/** Daily activity for a set of repos over the snapshot window, oldest first. */
export function activityDays(gh: Snapshot, include: (repo: string) => boolean): { date: string; count: number }[] {
  const w = gh.activity.window;
  if (!w) return [];
  const totals: Record<string, number> = {};
  for (const [repo, days] of Object.entries(gh.activity.byRepo)) {
    if (!include(repo)) continue;
    for (const [d, c] of Object.entries(days)) totals[d] = (totals[d] ?? 0) + c;
  }
  const out: { date: string; count: number }[] = [];
  const start = Date.parse(w.from.slice(0, 10));
  const end = Date.parse(w.to.slice(0, 10));
  for (let t = start; t <= end; t += 86_400_000) {
    const d = new Date(t).toISOString().slice(0, 10);
    out.push({ date: d, count: totals[d] ?? 0 });
  }
  return out;
}

export function relTime(iso: string, now: Date): string {
  const mins = Math.round((now.getTime() - Date.parse(iso)) / 60000);
  if (mins < 60) return `${Math.max(1, mins)} minute${mins === 1 ? '' : 's'} ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.round(hrs / 24);
  return `${days} days ago`;
}

export const txt = (c: Copy | undefined): string => c?.text ?? '';
