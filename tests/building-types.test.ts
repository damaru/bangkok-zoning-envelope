// FR4: each building type changes the computed output versus condo on the ย.4 fixture.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import { BUILDING_TYPES } from '../src/compute/buildingTypes';
import type { Input, Result } from '../src/compute/types';
import rules from './fixtures/rules-y4.json';
import type { RulesFile } from '../src/compute/rules';

const R = rules as unknown as RulesFile;
const plot: [number, number][] = [[0, 0], [50, 0], [50, 50], [0, 50]];
const edges = [
  { id: 'r', class: 'road' as const, openings: true },
  { id: 's1', class: 'side' as const, openings: true },
  { id: 'b', class: 'rear' as const, openings: true },
  { id: 's2', class: 'side' as const, openings: true },
];
const run = (buildingType: string): Result =>
  compute({ plot, edges, roadWidth: { value: 10, source: 'user' }, buildingType, toggles: {} } as Input, R);

const sig = (res: Result) => ({
  ids: res.checklist.map((c) => c.ruleId),
  nums: res.checklist.map((c) => c.numbers),
  heightCap: res.heightCap,
  totals: res.designs.map((d) => d.totalGfa),
});

describe('building types', () => {
  const condo = run('condo');

  it('condo keeps the pre-FR4 values: height cap 22 m, two designs of 3 floors and 5670 m2', () => {
    expect(condo.heightCap).toBe(22);
    expect(condo.designs.map((d) => d.id)).toEqual(['slab-midrise', 'tower-on-podium']);
    for (const d of condo.designs) {
      expect(d.floors).toBe(3);
      expect(d.totalGfa).toBeCloseTo(5670, 6);
    }
  });

  it('condo has no type-specific rows', () => {
    expect(condo.checklist.some((c) => /hotel|utility|residence|office/.test(c.ruleId))).toBe(false);
  });

  for (const t of ['office', 'hotel', 'residence', 'utility'] as const) {
    it(`${t} differs from condo in a checklist id or numeric value`, () => {
      const res = run(t);
      const a = sig(condo);
      const b = sig(res);
      expect(JSON.stringify(b)).not.toBe(JSON.stringify(a));
    });
  }

  it('hotel adds an unverified max-height row', () => {
    const rows = run('hotel').checklist.filter((c) => c.ruleId.endsWith('hotel-max-height'));
    expect(rows.length).toBe(2);
    for (const row of rows) expect(row.result).toBe('unverified');
  });

  it('utility adds an unverified FAR cap row', () => {
    const rows = run('utility').checklist.filter((c) => c.ruleId.endsWith('utility-far-cap'));
    expect(rows.length).toBe(2);
    for (const row of rows) expect(row.result).toBe('unverified');
  });

  it('residence uses 3.0 m floors', () => {
    const res = run('residence');
    for (const d of res.designs) expect(d.floorHeight).toBe(3.0);
  });

  it('every type parameter is unverified with the prototype note', () => {
    for (const bt of Object.values(BUILDING_TYPES)) {
      const params = [
        ...Object.values(bt.rules),
        ...(bt.maxHeight ? [bt.maxHeight] : []),
        ...(bt.farCap ? [bt.farCap] : []),
      ];
      for (const p of params) {
        expect(p.status).toBe('unverified');
        expect(p.note).toBe('prototype value, not verified against a clause');
      }
    }
  });
});
