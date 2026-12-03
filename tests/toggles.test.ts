// Rule toggles (spec FR7): switching a rule off drops its cap in compute; default toggles change nothing.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import type { Input } from '../src/compute/types';
import rules from './fixtures/rules-y4.json';
import type { RulesFile } from '../src/compute/rules';

const R = rules as unknown as RulesFile;
const edges = [
  { id: 'r', class: 'road' as const, openings: true },
  { id: 's1', class: 'side' as const, openings: true },
  { id: 'b', class: 'rear' as const, openings: true },
  { id: 's2', class: 'side' as const, openings: true },
];
// 50 m x 50 m plot (2500 m2), road on the bottom edge, 10 m road: FAR cap 7500 m2, large class.
const plot: [number, number][] = [[0, 0], [50, 0], [50, 50], [0, 50]];
const run = (toggles: Record<string, boolean> | undefined, maxFloors?: number) =>
  compute({ plot, edges, roadWidth: { value: 10, source: 'user' }, buildingType: 'condo', maxFloors,
    ...(toggles === undefined ? {} : { toggles }) } as Input, R);
const maxGfa = (res: ReturnType<typeof run>) => Math.max(...res.designs.map((d) => d.totalGfa));
const switchedOff = (res: ReturnType<typeof run>, rule: string) =>
  res.notes.filter((n) => n === `${rule} switched off by the user`).length;

describe('default toggles', () => {
  it('toggles omitted, {} and all true give identical results', () => {
    const omitted = run(undefined, 30);
    const empty = run({}, 30);
    const allOn = run({ far: true, osr: true, height: true, size: true }, 30);
    expect(empty).toEqual(omitted);
    expect(allOn).toEqual(omitted);
    expect(omitted.notes.some((n) => n.includes('switched off'))).toBe(false);
  });
});

describe('switching rules off', () => {
  it('FAR off lets the design exceed the FAR cap; FAR on keeps it under', () => {
    const base = { height: false, osr: false, size: false };
    const farOn = run({ ...base, far: true }, 30);
    const farOff = run({ ...base, far: false }, 30);
    expect(maxGfa(farOn)).toBeLessThanOrEqual(R.far * 2500 + 1e-6);
    expect(maxGfa(farOff)).toBeGreaterThan(R.far * 2500);
    expect(farOff.designs.map((d) => d.totalGfa)).not.toEqual(farOn.designs.map((d) => d.totalGfa));
  });

  it('height off drops the road-plane cap: heightCap null and more floors are usable', () => {
    const base = { far: false, osr: false, size: false };
    const hOn = run({ ...base, height: true }, 30);
    const hOff = run({ ...base, height: false }, 30);
    expect(hOn.heightCap).toBeCloseTo(22, 6);
    expect(hOn.designs.every((d) => d.floors <= Math.floor(22 / R.floorHeight))).toBe(true);
    expect(hOff.heightCap).toBeNull();
    expect(Math.max(...hOff.designs.map((d) => d.floors))).toBeGreaterThan(Math.floor(22 / R.floorHeight));
  });

  it('height off with no maxFloors builds nothing and says why', () => {
    const res = run({ height: false });
    expect(res.heightCap).toBeNull();
    expect(res.designs).toEqual([]);
    expect(res.notes).toContain('no design built: no height limit and no maxFloors; set maxFloors');
  });

  it('size-class off drops the large-class 10,000 m2 GFA cap', () => {
    const base = { far: false, osr: false, height: false };
    expect(maxGfa(run({ ...base, size: true }, 30))).toBeLessThanOrEqual(10000 + 1e-6);
    expect(maxGfa(run({ ...base, size: false }, 30))).toBeGreaterThan(10000);
    expect(run({ ...base, size: false }, 30).sizeClass).toBe('large');
  });

  it('each switched-off rule adds its note exactly once', () => {
    const res = run({ far: false, osr: false, height: false, size: false }, 30);
    expect(switchedOff(res, 'FAR cap')).toBe(1);
    expect(switchedOff(res, 'OSR cap')).toBe(1);
    expect(switchedOff(res, 'Height cap')).toBe(1);
    expect(switchedOff(res, 'Size-class cap')).toBe(1);
    expect(res.notes).toContain('FAR cap switched off by the user');
  });

  it('only the switched-off rule is noted', () => {
    const res = run({ far: true, osr: true, height: false, size: true }, 30);
    expect(res.notes).toContain('Height cap switched off by the user');
    expect(res.notes.filter((n) => n.includes('switched off'))).toHaveLength(1);
  });
});
