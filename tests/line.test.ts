import { describe, expect, it } from 'vitest';
import { buildStations, layoutLine } from '../src/lib/line';
import { fileURLToPath } from 'node:url';
import { loadSite } from '../src/lib/load';

// Frozen copy of the data files, so editing src/data (a new job) never breaks the tests.
const FIXTURES = fileURLToPath(new URL('./fixtures', import.meta.url));

const { work, profile } = loadSite(FIXTURES);

describe('the Arif Line', () => {
  const stations = buildStations(work.roles, profile);

  it('marks only the current job as "you are here"', () => {
    const here = stations.filter((s) => s.here);
    expect(here.map((s) => s.name)).toEqual(['SIG']);
  });

  it('puts CUNY Tech Prep on the school line only', () => {
    expect(stations.filter((s) => s.name === 'CUNY Tech Prep').map((s) => s.line)).toEqual(['school']);
  });

  it('keeps early jobs off the map', () => {
    expect(stations.some((s) => s.name === 'Subway' || s.name === 'URI')).toBe(false);
  });

  it('a new job adds a station with no hand layout', () => {
    const roles = [{ ...work.roles[0], company: 'NewCo', short: 'NewCo', start: '2027-03', end: null }, ...work.roles.map((r) => (r.end === null ? { ...r, end: '2027-02' } : r))];
    const next = buildStations(roles, profile);
    expect(next.filter((s) => s.line === 'career').length).toBe(stations.filter((s) => s.line === 'career').length + 1);
    expect(next.find((s) => s.here)?.name).toBe('NewCo');
  });

  it('keeps the minimum gap between neighbours on a line', () => {
    const { placed } = layoutLine(stations);
    const career = placed.filter((p) => p.line === 'career').map((p) => p.x);
    for (let i = 1; i < career.length; i++) expect(career[i] - career[i - 1]).toBeGreaterThanOrEqual(110);
  });
});
