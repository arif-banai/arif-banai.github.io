import type { SiteData } from './load';
import { currentRole, featuredProjects, latestPush, otherRepos, rolesByKind, sleepStatus, txt, type Role } from './data';

const roleJson = (r: Role) => ({
  company: r.company,
  role: r.title,
  start: r.start,
  end: r.end,
  current: r.end === null,
  location: r.location,
  ...(r.blurb ? { summary: txt(r.blurb) } : {}),
});

/** Every GET endpoint of the "Arif API", built from the same data as the pages. */
export function apiPayloads(site: SiteData): Record<string, unknown> {
  const { work, profile, gh } = site;
  const push = latestPush(gh);
  const current = currentRole(work.roles);
  return {
    experience: rolesByKind(work.roles, 'software').map(roleJson),
    'experience-all': rolesByKind(work.roles, 'software', 'apprenticeship', 'early').map((r) => ({ ...roleJson(r), kind: r.kind })),
    projects: {
      featured: featuredProjects(profile, gh).map((p) => ({
        name: p.title,
        url: p.url,
        stars: p.stars,
        language: p.language,
        latestRelease: p.latestRelease?.tag ?? null,
        summary: txt(p.blurb),
      })),
      other: otherRepos(profile, gh).map((r) => ({ name: r.name, url: r.url, stars: r.stars, language: r.language })),
      snapshotTakenAt: gh.fetchedAt,
    },
    status: {
      overall: sleepStatus(push?.date ?? null) === 'outage' ? 'partial_outage' : 'operational',
      dayJob: { employer: current.company, status: 'operational' },
      latestPush: push,
      sleepSchedule: sleepStatus(push?.date ?? null),
    },
    hobbies: { hobbies: profile.hobbies, languages: profile.languages },
    education: profile.education.map((e) => ({ school: e.school, degree: e.degree, start: e.start, end: e.end })),
  };
}

export const API_ENDPOINTS = ['experience', 'experience-all', 'projects', 'status', 'hobbies', 'education'] as const;
