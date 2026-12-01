import { describe, expect, it } from 'vitest';
import {
  currentRole,
  daysBetween,
  featuredProjects,
  latestPush,
  otherRepos,
  rolesByKind,
  sleepStatus,
  totalExperienceYears,
  type Role,
  type Snapshot,
} from '../src/lib/data';
import { fileURLToPath } from 'node:url';
import { loadSite } from '../src/lib/load';

// Frozen copy of the data files, so editing src/data (a new job) never breaks the tests.
const FIXTURES = fileURLToPath(new URL('./fixtures', import.meta.url));

const site = loadSite(FIXTURES);

const role = (o: Partial<Role>): Role => ({
  company: 'X', short: 'X', title: 'T', start: '2020-01', end: null,
  location: null, city: null, mode: null, kind: 'software', blurb: null, ...o,
});

const emptySnap: Snapshot = {
  fetchedAt: '2026-12-01T00:00:00Z', lastChecked: '2026-12-01T00:00:00Z', user: 'arif-banai',
  repos: [], releases: {}, latestPush: null, activity: { window: null, byRepo: {} },
};

describe('roles', () => {
  it('current role is Susquehanna', () => {
    expect(currentRole(site.work.roles).company).toBe('Susquehanna International Group');
  });

  it('picks the newest start when two roles are open-ended', () => {
    const roles = [role({ company: 'Old', start: '2020-01' }), role({ company: 'New', start: '2024-03' })];
    expect(currentRole(roles).company).toBe('New');
  });

  it('rolesByKind returns newest first and filters', () => {
    const sw = rolesByKind(site.work.roles, 'software');
    expect(sw.map((r) => r.short)).toEqual(['SIG', 'DraftKings', 'Lendbuzz', 'Infosys', 'Revature']);
  });

  it('total experience floors the summed software months', () => {
    // SIG 2026-05..2026-12 = 7, DK 2023-11..2025-10 = 23, Lendbuzz 2022-08..2023-11 = 15,
    // Infosys 2021-08..2022-07 = 11, Revature 2021-04..2021-08 = 4  => 60 months => 5 years
    expect(totalExperienceYears(site.work.roles, new Date('2026-12-01T00:00:00Z'))).toBe(5);
  });
});

describe('sleepStatus', () => {
  it('2:30 AM EDT is an outage', () => expect(sleepStatus('2026-07-01T06:30:00Z')).toBe('outage'));
  it('5:30 AM EST is fine', () => expect(sleepStatus('2026-12-01T10:30:00Z')).toBe('ok'));
  it('1:00 AM EST is an outage', () => expect(sleepStatus('2026-12-01T06:00:00Z')).toBe('outage'));
  it('null is unknown', () => expect(sleepStatus(null)).toBe('unknown'));
});

describe('github selectors', () => {
  it('latestPush is null on an empty snapshot', () => expect(latestPush(emptySnap)).toBeNull());

  it('otherRepos excludes forks and featured, sorts by stars then pushed', () => {
    const snap: Snapshot = {
      ...emptySnap,
      repos: [
        { name: 'MusicBot', description: '', stars: 182, language: 'Java', pushedAt: '2026-12-01T00:00:00Z', fork: false, archived: false, url: '' },
        { name: 'JDA', description: '', stars: 0, language: 'Java', pushedAt: '2026-02-01T00:00:00Z', fork: true, archived: false, url: '' },
        { name: 'A', description: '', stars: 1, language: 'Java', pushedAt: '2020-01-01T00:00:00Z', fork: false, archived: false, url: '' },
        { name: 'B', description: '', stars: 0, language: 'Java', pushedAt: '2025-01-01T00:00:00Z', fork: false, archived: false, url: '' },
        { name: 'C', description: '', stars: 0, language: 'Java', pushedAt: '2019-01-01T00:00:00Z', fork: false, archived: false, url: '' },
      ],
    };
    expect(otherRepos(site.profile, snap).map((r) => r.name)).toEqual(['A', 'B', 'C']);
  });

  it('featuredProjects keeps order and appends hand projects without stats', () => {
    const projects = featuredProjects(site.profile, emptySnap);
    expect(projects.map((p) => p.title)).toEqual(['MusicBot', 'EasyPool', 'vShop', 'TruWalks']);
    expect(projects[3].stars).toBeNull();
  });
});

describe('dates', () => {
  it('daysBetween counts whole days', () => {
    expect(daysBetween('2019-08-10', '2019-08-20')).toBe(10);
  });
});
