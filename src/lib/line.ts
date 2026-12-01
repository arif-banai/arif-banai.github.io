// The Arif Line: stations from the data, laid out as a subway map.
import type { Profile, Role } from './data';
import { currentRole, parseYm, roleSpan, rolesByKind } from './data';

export type LineId = 'school' | 'career' | 'projects';
export interface Station {
  id: string;
  line: LineId;
  name: string;
  sub: string; // e.g. "Boston, 2023 to 2025"
  date: number; // fractional year
  here: boolean;
  url: string | null;
}
export interface Placed extends Station { x: number; y: number; labelAbove: boolean }

export const LINES: Record<LineId, { name: string; color: string; y: number }> = {
  school: { name: 'School line', color: '#2E9E5B', y: 70 },
  career: { name: 'Career line', color: '#0057B8', y: 170 },
  projects: { name: 'Projects line', color: '#E8A200', y: 270 },
};

const frac = (ym: string) => {
  const d = parseYm(ym);
  return d.getUTCFullYear() + d.getUTCMonth() / 12;
};

export function buildStations(roles: Role[], profile: Profile): Station[] {
  const here = currentRole(roles);
  const school: Station[] = [
    ...profile.education.map((e, i) => ({
      id: `edu-${i}`, line: 'school' as const, name: e.school.replace(/ \(CUNY\)$/, ''),
      sub: `${e.city ? `${e.city}, ` : ''}${e.start} to ${e.end}`, date: e.start, here: false, url: null,
    })),
    ...rolesByKind(roles, 'apprenticeship').map((r, i) => ({
      id: `app-${i}`, line: 'school' as const, name: r.company, sub: `${r.city ? `${r.city}, ` : ''}${roleSpan(r)}`,
      date: frac(r.start), here: false, url: null,
    })),
  ];
  const career: Station[] = rolesByKind(roles, 'software').map((r, i) => ({
    id: `job-${i}`, line: 'career', name: r.short, sub: `${r.title}${r.city ? `, ${r.city}` : ''}, ${roleSpan(r)}`,
    date: frac(r.start), here: r === here, url: null,
  }));
  const projects: Station[] = [
    ...profile.featured.map((f) => ({
      id: `p-${f.repo}`, line: 'projects' as const, name: f.title, sub: `Since ${f.since.slice(0, 4)}`,
      date: frac(f.since), here: false, url: `https://github.com/${profile.handle}/${f.repo}`,
    })),
    ...profile.handProjects.map((p, i) => ({
      id: `h-${i}`, line: 'projects' as const, name: p.title, sub: p.years, date: frac(p.since), here: false, url: null,
    })),
  ];
  return [...school, ...career, ...projects].sort((a, b) => a.date - b.date);
}

/**
 * Places stations left to right by date on their line's row, keeping at least `gap`
 * between neighbours on the same line, and alternating labels above and below.
 */
export function layoutLine(stations: Station[], opts = { left: 60, right: 1100, gap: 110 }): { placed: Placed[]; width: number } {
  if (!stations.length) return { placed: [], width: opts.right + 60 };
  const min = Math.min(...stations.map((s) => s.date));
  const max = Math.max(...stations.map((s) => s.date));
  const span = Math.max(1, max - min);
  const scale = (d: number) => opts.left + ((d - min) / span) * (opts.right - opts.left);
  const placed: Placed[] = [];
  const lastX: Partial<Record<LineId, number>> = {};
  const count: Partial<Record<LineId, number>> = {};
  for (const s of [...stations].sort((a, b) => a.date - b.date)) {
    const prev = lastX[s.line];
    const x = Math.round(prev === undefined ? scale(s.date) : Math.max(scale(s.date), prev + opts.gap));
    lastX[s.line] = x;
    const n = (count[s.line] = (count[s.line] ?? 0) + 1);
    placed.push({ ...s, x, y: LINES[s.line].y, labelAbove: n % 2 === 1 });
  }
  const width = Math.max(opts.right, ...placed.map((p) => p.x)) + 90;
  return { placed, width };
}

/** SVG path for a line through its stations, with 45° jogs where it starts from another line. */
export function linePath(points: { x: number; y: number }[]): string {
  if (!points.length) return '';
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y}`).join(' ');
}
