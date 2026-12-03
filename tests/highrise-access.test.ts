// High-rise access test (MR33 ข้อ ๒) on the ย.4 fixture: a plot side >= 12 m on a road with ROW >= 10 m,
// or >= 18 m when the plot is above 30,000 m2. The width W is one value applied to every ticked road edge,
// and frontage is the summed length of those ticked edges.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import rules from './fixtures/rules-y4.json';
import type { RulesFile } from '../src/compute/rules';
import type { EdgeInput, Input } from '../src/compute/types';

const R = rules as unknown as RulesFile;

const edgesFor = (roadIdx: number[] = [0]): EdgeInput[] =>
  [0, 1, 2, 3].map((i) => ({
    id: ['r', 's1', 'b', 's2'][i],
    class: roadIdx.includes(i) ? 'road' : (i === 2 ? 'rear' : 'side'),
    openings: true,
  }) as EdgeInput);

const input = (plot: [number, number][], W: number, roadIdx?: number[]): Input =>
  ({ plot, edges: edgesFor(roadIdx), roadWidth: { value: W, source: 'user' }, buildingType: 'condo', toggles: {} });

describe('high-rise access test (MR33 ข้อ ๒)', () => {
  it('8 m road with 50 m frontage: height capped below 23 m and no highrise design', () => {
    const plot: [number, number][] = [[0, 0], [50, 0], [50, 50], [0, 50]];
    const res = compute(input(plot, 8), R);
    expect(res.heightCap).not.toBeNull();
    expect(res.heightCap!).toBeLessThan(23);
    expect(res.heightCap!).toBeLessThanOrEqual(22.99 + 1e-9);
    for (const d of res.designs) {
      expect(d.band).not.toBe('highrise');
      expect(d.floors * d.floorHeight).toBeLessThan(23);
    }
    expect(res.notes.some((n) => n.includes('High-rise access test failed') && n.includes('below 23 m'))).toBe(true);
  });

  it('12 m road with 12 m frontage: passes and does not cap the height', () => {
    const plot: [number, number][] = [[0, 0], [12, 0], [12, 50], [0, 50]];
    const res = compute(input(plot, 12), R);
    expect(res.frontageLength).toBeCloseTo(12, 9);
    expect(res.heightCap!).toBeGreaterThanOrEqual(23);
    expect(res.notes.some((n) => n.includes('High-rise access test failed'))).toBe(false);
    const row = res.checklist.find((c) => c.ruleId === 'highrise-access');
    expect(row?.numbers).toContain('would pass');
  });

  it('frontage sums every ticked road edge, width W applies to each', () => {
    const plot: [number, number][] = [[0, 0], [12, 0], [12, 50], [0, 50]];
    const res = compute(input(plot, 12, [0, 2]), R);
    expect(res.frontageLength).toBeCloseTo(12 + 12, 9);
    const row = res.checklist.find((c) => c.ruleId === 'highrise-access');
    expect(row?.numbers).toContain('frontage 24.0 m vs 12 m');
    expect(row?.numbers).toContain('road 12 m vs 10 m');
  });

  it('checklist contains the access row with result unverified', () => {
    const plot: [number, number][] = [[0, 0], [50, 0], [50, 50], [0, 50]];
    const res = compute(input(plot, 8), R);
    const row = res.checklist.find((c) => c.label === 'High-rise access (MR33 ข้อ ๒)');
    expect(row).toBeDefined();
    expect(row!.ruleId).toBe('highrise-access');
    expect(row!.result).toBe('unverified');
    expect(row!.numbers).toContain('frontage 50.0 m vs 12 m');
    expect(row!.numbers).toContain('road 8 m vs 10 m');
    expect(row!.numbers).toContain('would fail');
  });

  it('plot above 30,000 m2 needs an 18 m road: 12 m fails, 18 m passes the width part', () => {
    const plot: [number, number][] = [[0, 0], [200, 0], [200, 200], [0, 200]];
    const fail = compute(input(plot, 12), R);
    const failRow = fail.checklist.find((c) => c.ruleId === 'highrise-access');
    expect(failRow?.numbers).toContain('road 12 m vs 18 m');
    expect(failRow?.numbers).toContain('would fail');
    expect(fail.notes.some((n) => n.includes('High-rise access test failed'))).toBe(true);

    const pass = compute(input(plot, 18), R);
    const passRow = pass.checklist.find((c) => c.ruleId === 'highrise-access');
    expect(passRow?.numbers).toContain('road 18 m vs 18 m');
    expect(passRow?.numbers).toContain('would pass');
    expect(pass.notes.some((n) => n.includes('High-rise access test failed'))).toBe(false);
  });
});
