import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { Profile, Role, Snapshot, Stories } from './data';

export interface SiteData {
  work: { roles: Role[] };
  profile: Profile;
  stories: Stories;
  gh: Snapshot;
}

const EMPTY_SNAPSHOT: Snapshot = {
  fetchedAt: '1970-01-01T00:00:00Z', lastChecked: '1970-01-01T00:00:00Z', user: 'arif-banai',
  repos: [], releases: {}, latestPush: null, activity: { window: null, byRepo: {} },
};

const cache = new Map<string, SiteData>();

export function loadSite(root = process.cwd()): SiteData {
  const hit = cache.get(root);
  if (hit) return hit;
  const dir = join(root, 'src', 'data');
  const y = (f: string) => parse(readFileSync(join(dir, f), 'utf8'));
  const ghPath = join(dir, 'github.json');
  const data: SiteData = {
    work: y('work.yaml'),
    profile: y('profile.yaml'),
    stories: y('stories.yaml'),
    gh: existsSync(ghPath) ? JSON.parse(readFileSync(ghPath, 'utf8')) : EMPTY_SNAPSHOT,
  };
  cache.set(root, data);
  return data;
}
