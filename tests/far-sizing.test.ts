// FAR and OSR caps on every design (FR11, BMA2556 ข้อ ๑๑). ย.4 fixture only (tests/fixtures/rules-y4.json).
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import { designGfaCap } from '../src/compute/designs';
import rules from './fixtures/rules-y4.json';
import type { RulesFile } from '../src/compute/rules';
import type { EdgeInput } from '../src/compute/types';

const R = rules as unknown as RulesFile;
const EPS = 1e-6;

const edges: EdgeInput[] = [
  { id: 'r', class: 'road', openings: true },
  { id: 's1', class: 'side', openings: true },
  { id: 'b', class: 'rear', openings: true },
  { id: 's2', class: 'side', openings: true },
];

function run(w: number, a: number, b: number, rules: RulesFile = R) {
  const plot: [number, number][] = [[0, 0], [a, 0], [a, b], [0, b]];
  const res = compute({ plot, edges, roadWidth: { value: w, source: 'user' }, buildingType: 'condo', toggles: {} }, rules);
  return { res, plotArea: a * b };
}

const plots: [string, number, number, number][] = [
  ['50x50 road 10', 10, 50, 50],
  ['60x60 road 10', 10, 60, 60],
  ['60x60 road 12', 12, 60, 60],
  ['40x20 road 12', 12, 40, 20],
  ['65x65 road 10', 10, 65, 65],
];

describe('FAR and OSR caps on ย.4', () => {
  for (const [name, w, a, b] of plots) {
    it(`${name}: every design has totalGfa <= 3 x plot area (a)`, () => {
      const { res, plotArea } = run(w, a, b);
      expect(res.designs.length).toBeGreaterThan(0);
      for (const d of res.designs) expect(d.totalGfa).toBeLessThanOrEqual(R.far * plotArea + EPS);
    });

    it(`${name}: open space >= 0.1 x totalGfa for every design (b)`, () => {
      const { res, plotArea } = run(w, a, b);
      for (const d of res.designs) {
        expect(plotArea - d.groundFootprint).toBeGreaterThanOrEqual(R.osr * d.totalGfa - EPS);
      }
    });

    it(`${name}: per-floor areas sum to totalGfa within 1 m2 (d)`, () => {
      const { res } = run(w, a, b);
      for (const d of res.designs) {
        const sum = d.perFloorArea.reduce((s, x) => s + x, 0);
        expect(Math.abs(sum - d.totalGfa)).toBeLessThan(1);
        expect(d.perFloorArea.length).toBe(d.floors);
      }
    });
  }

  it('OSR binds before FAR on a large-footprint plot (c)', () => {
    const { res, plotArea } = run(10, 60, 60);
    const slab = res.designs.find((d) => d.id === 'slab-midrise')!;
    const osrCap = designGfaCap(slab.groundFootprint, plotArea, R);
    expect(osrCap).toBeLessThan(R.far * plotArea);
    expect(slab.totalGfa).toBeLessThanOrEqual(osrCap + EPS);
    expect(plotArea - slab.groundFootprint).toBeGreaterThanOrEqual(R.osr * slab.totalGfa - EPS);
  });

  it('a design with zero floors fitting the cap is dropped with a note (e)', () => {
    const tiny: RulesFile = { ...R, sizeClasses: R.sizeClasses.map((c) => ({ ...c, maxGfa: 1 })) };
    const { res } = run(10, 60, 60, tiny);
    expect(res.designs.find((d) => d.id === 'slab-midrise')).toBeUndefined();
    expect(res.notes.some((n) => n.startsWith('slab-midrise dropped'))).toBe(true);
  });
});

describe('designGfaCap', () => {
  it('is the lower of FAR x plot and open space / osr', () => {
    expect(designGfaCap(800, 1000, R)).toBeCloseTo(Math.min(3000, 200 / 0.1), 9);
    expect(designGfaCap(100, 1000, R)).toBeCloseTo(3000, 9);
  });

  it('uses only the FAR cap when osr is 0 or not finite', () => {
    expect(designGfaCap(800, 1000, { ...R, osr: 0 })).toBeCloseTo(3000, 9);
    expect(designGfaCap(800, 1000, { ...R, osr: NaN })).toBeCloseTo(3000, 9);
    expect(designGfaCap(800, 1000, { ...R, osr: Infinity })).toBeCloseTo(3000, 9);
  });
});
