#!/usr/bin/env node
// Fetches public GitHub data for the site and writes src/data/github.json.
// On any problem it leaves the existing snapshot untouched and exits 1,
// so the build falls back to the last good data.
//
// Token: GH_TOKEN or GITHUB_TOKEN (optional locally; needed for the activity calendar).

import { appendFileSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { isOwnCommit, mergeKeepalive, normalizeActivity, normalizeReleases, normalizeRepos, validateSnapshot } from './github-lib.mjs';

const root = process.cwd();
const OUT = join(root, 'src', 'data', 'github.json');
const profile = parse(readFileSync(join(root, 'src', 'data', 'profile.yaml'), 'utf8'));
const USER = profile.handle;
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '';
const WINDOW_DAYS = 90;

const headers = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'personal-site-refresh',
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

async function rest(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`GET ${path} -> ${res.status} ${await res.text().catch(() => '')}`.slice(0, 300));
  return res.json();
}

async function graphql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (!res.ok || body.errors) throw new Error(`GraphQL -> ${res.status} ${JSON.stringify(body.errors ?? body).slice(0, 300)}`);
  return body.data;
}

async function main() {
  const repos = normalizeRepos(await rest(`/users/${USER}/repos?type=owner&per_page=100&sort=pushed`));

  const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;

  // Releases for featured repos. On an error, keep that repo's previous releases.
  const releases = {};
  for (const f of profile.featured) {
    try {
      const rel = normalizeReleases(await rest(`/repos/${USER}/${f.repo}/releases?per_page=10`));
      if (rel.length) releases[f.repo] = rel;
    } catch (e) {
      console.warn(`releases for ${f.repo} failed, keeping previous: ${e.message}`);
      if (prev?.releases?.[f.repo]) releases[f.repo] = prev.releases[f.repo];
    }
  }

  // Latest public push by Arif (not bots or other contributors): newest commit
  // authored by USER across the most recently pushed non-fork repos.
  let latestPush = null;
  let pushFailed = false;
  const recent = repos.filter((r) => !r.fork && r.name !== `${USER}.github.io`)
    .sort((a, b) => Date.parse(b.pushedAt) - Date.parse(a.pushedAt)).slice(0, 5);
  for (const r of recent) {
    try {
      const commits = await rest(`/repos/${USER}/${r.name}/commits?author=${USER}&per_page=5`);
      const c = commits.find((x) => isOwnCommit(x, USER));
      if (!c) continue;
      const date = c.commit?.committer?.date ?? c.commit?.author?.date;
      if (!latestPush || Date.parse(date) > Date.parse(latestPush.date)) {
        latestPush = { repo: r.name, message: String(c.commit?.message ?? '').split('\n')[0].slice(0, 120), date, url: c.html_url };
      }
    } catch (e) {
      pushFailed = true;
      console.warn(`commits for ${r.name} failed: ${e.message}`);
    }
  }
  if (pushFailed && prev?.latestPush && (!latestPush || Date.parse(prev.latestPush.date) > Date.parse(latestPush.date))) {
    latestPush = prev.latestPush;
  }

  // Daily commit activity per repo (public contributions to USER's own repos), last WINDOW_DAYS days. Needs a token.
  const to = new Date();
  const from = new Date(to.getTime() - (WINDOW_DAYS - 1) * 86_400_000);
  let activity = { window: null, byRepo: {} };
  if (TOKEN) {
    try {
      const data = await graphql(
        `query($login:String!,$from:DateTime!,$to:DateTime!){
          user(login:$login){ contributionsCollection(from:$from,to:$to){
            commitContributionsByRepository(maxRepositories:25){
              repository{ name isPrivate owner{ login } }
              contributions(first:100){ nodes{ occurredAt commitCount } }
            } } } }`,
        { login: USER, from: from.toISOString(), to: to.toISOString() },
      );
      const raw = data.user.contributionsCollection.commitContributionsByRepository
        .filter((e) => !e.repository.isPrivate && e.repository.owner?.login?.toLowerCase() === USER.toLowerCase());
      activity = {
        window: { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) },
        byRepo: normalizeActivity(raw),
      };
    } catch (e) {
      console.warn(`activity skipped: ${e.message}`);
    }
  } else {
    console.warn('no token: activity calendar skipped');
  }

  const next = { fetchedAt: to.toISOString(), lastChecked: to.toISOString(), user: USER, repos, releases, latestPush, activity };
  const errors = validateSnapshot(next);
  if (errors.length) {
    console.error(`snapshot rejected, keeping the last good one: ${errors.join('; ')}`);
    process.exit(1);
  }

  // Don't let a failed or token-less activity fetch wipe the calendar from a good snapshot.
  if (!activity.window && prev?.activity?.window) next.activity = prev.activity;

  const { snapshot, changed } = mergeKeepalive(prev, next, to);
  writeFileSync(OUT, JSON.stringify(snapshot, null, 2) + '\n');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
  console.log(`wrote ${OUT} (${changed ? 'worth committing' : 'no data change'}): ${repos.length} repos, latest push ${latestPush?.repo ?? 'none'}`);
}

main().catch((e) => {
  console.error(`fetch failed, keeping the last good snapshot: ${e.message}`);
  process.exit(1);
});
