// compute() prototype tests on the mock fixture (tests/fixtures/rules-mock.json). Fixture-only.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import type { Input } from '../src/compute/types';
import rules from './fixtures/rules-mock.json';
import type { RulesFile } from '../src/compute/rules';
import { deriveFrontageLength } from '../src/compute/sizeclass';

const R = rules as unknown as RulesFile;
// Rectangle plot 40 m x 30 m, road on the bottom edge (edge 'r'), others side/rear.
const plot: [number, number][] = [[0, 0], [40, 0], [40, 30], [0, 30]];
const edges = [
  { id: 'r', class: 'road' as const, openings: true },
  { id: 's1', class: 'side' as const, openings: true },
  { id: 'b', class: 'rear' as const, openings: true },
  { id: 's2', class: 'side' as const, openings: true },
];
const input = (w: number, p = plot): Input => ({
  plot: p, edges, roadWidth: { value: w, source: 'user' }, buildingType: 'condo', toggles: {},
});

describe('compute prototype (mock rules)', () => {
  it('reports plot area from the engine: 40 x 30 rectangle is 1200 m2', () => {
    const res = compute(input(12), R);
    expect(res.plotArea).toBeCloseTo(1200, 6);
  });

  it('12 m road: the tower collapses to the podium (E3), so the slab is shown alone with the note', () => {
    const res = compute(input(12), R);
    expect(res.designs.map((d) => d.id)).toEqual(['slab-midrise']);
    expect(res.notes.some((n) => /Tower-on-podium needs more than 3 floors/.test(n))).toBe(true);
    expect(res.sizeClass).toBe('large');
    expect(res.heightCap).not.toBeNull();
  });

  it('per-floor areas sum to the total for both designs', () => {
    const res = compute(input(12), R);
    for (const d of res.designs) {
      const sum = d.perFloorArea.reduce((s, x) => s + x, 0);
      expect(Math.abs(sum - d.totalGfa)).toBeLessThan(1);
      expect(d.perFloorArea.length).toBe(d.floors);
    }
  });

  it('checklist rows are unverified, never pass or fail, under mock rules', () => {
    const res = compute(input(12), R);
    expect(res.checklist.length).toBeGreaterThan(0);
    for (const row of res.checklist) expect(row.result).toBe('unverified');
  });

  it('blocks designs when the road is below the minimum width', () => {
    const res = compute(input(4), R);
    expect(res.designs.length).toBe(0);
    expect(res.checklist[0].result).toBe('fail');
  });

  it('flags a self-intersecting plot and returns no envelope', () => {
    const bow: [number, number][] = [[0, 0], [40, 30], [40, 0], [0, 30]];
    const res = compute(input(12, bow), R);
    expect(res.envelopes.low).toBeNull();
    expect(res.designs.length).toBe(0);
    expect(res.checklist[0].ruleId).toBe('invalid-plot');
  });

  it('is deterministic: same input gives the same output', () => {
    const a = compute(input(12), R);
    const b = compute(input(12), R);
    expect(a.designs.map((d) => d.totalGfa)).toEqual(b.designs.map((d) => d.totalGfa));
    expect(a.heightCap).toBe(b.heightCap);
  });
});

describe('multiple road edges', () => {
  const two = [
    { id: 'r', class: 'road' as const, openings: true },
    { id: 's1', class: 'side' as const, openings: true },
    { id: 'b', class: 'road' as const, openings: true },
    { id: 's2', class: 'side' as const, openings: true },
  ];
  it('derives frontage as the sum of both road edge lengths (40 + 40)', () => {
    expect(deriveFrontageLength(plot, ['road', 'side', 'road', 'side'])).toBeCloseTo(80, 6);
  });
  it('compute accepts two road edges: frontage 80 m, no road-frontage fail', () => {
    const res = compute({ ...input(12), edges: two }, R);
    expect(res.frontageLength).toBeCloseTo(80, 6);
    expect(res.checklist.some((r) => r.ruleId === 'road-frontage')).toBe(false);
    expect(res.sizeClass).not.toBeNull();
  });
});
