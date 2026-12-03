// R3: open-space share uses the band's basis (MR55 ข้อ ๓๓ largest floor; MR33 ข้อ ๖ plot for high-rise),
// and the footprint is capped so each design meets it. ย.4 fixture only (tests/fixtures/rules-y4.json).
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import { buildDesigns } from '../src/compute/designs';
import { buildEnvelope } from '../src/compute/envelope';
import type { RulesFile } from '../src/compute/rules';
import type { Design, EdgeInput } from '../src/compute/types';
import rules from './fixtures/rules-y4.json';

const R = rules as unknown as RulesFile;
const EPS = 1e-6;

const edges: EdgeInput[] = [
  { id: 'r', class: 'road', openings: true },
  { id: 's1', class: 'side', openings: true },
  { id: 'b', class: 'rear', openings: true },
  { id: 's2', class: 'side', openings: true },
];

const cases: [string, number, number, number][] = [
  ['50x50 road 10', 10, 50, 50],
  ['60x60 road 10', 10, 60, 60],
  ['60x60 road 12', 12, 60, 60],
  ['40x20 road 12', 12, 40, 20],
  ['80x80 road 12', 12, 80, 80],
];

function designsOf(w: number, a: number, b: number): { ds: Design[]; plotArea: number } {
  const plot: [number, number][] = [[0, 0], [a, 0], [a, b], [0, b]];
  const res = compute({ plot, edges, roadWidth: { value: w, source: 'user' }, buildingType: 'condo', toggles: {} }, R);
  return { ds: res.designs, plotArea: a * b };
}

describe('open-space basis by band (R3)', () => {
  for (const [name, w, a, b] of cases) {
    const { ds, plotArea } = designsOf(w, a, b);

    it(`(a) non-high-rise design keeps the share of its largest floor: ${name}`, () => {
      const low = ds.filter((d) => d.band !== 'highrise');
      for (const d of low) {
        const largest = Math.max(...d.perFloorArea);
        expect(plotArea - d.groundFootprint).toBeGreaterThanOrEqual(R.openSpaceMinShare * largest - EPS);
      }
    });

    it(`(b) high-rise design keeps the share of the plot: ${name}`, () => {
      const hi = ds.filter((d) => d.band === 'highrise');
      for (const d of hi) {
        expect(plotArea - d.groundFootprint).toBeGreaterThanOrEqual(R.openSpaceMinShare * plotArea - EPS);
      }
    });

    it(`(c) per-floor sums equal totalGfa: ${name}`, () => {
      for (const d of ds) {
        const sum = d.perFloorArea.reduce((s, x) => s + x, 0);
        expect(sum).toBeCloseTo(d.totalGfa, 6);
        expect(d.perFloorArea.length).toBe(d.floors);
      }
    });
  }

  it('the high-rise case is exercised on a 40 x 20 plot', () => {
    const { ds } = designsOf(12, 40, 20);
    expect(ds.some((d) => d.band === 'highrise')).toBe(true);
  });
});

describe('footprint cap shrinks the envelope footprint (direct)', () => {
  const ring = (s: number): [number, number][] => [[0, 0], [s, 0], [s, s], [0, s]];
  const A = 40 * 40;
  const envs = () => ({
    low: buildEnvelope(ring(40), [1, 1, 1, 1]),
    mid: buildEnvelope(ring(40), [1, 1, 1, 1]),
    highrise: buildEnvelope(ring(40), [1, 1, 1, 1]),
  });

  it('largestFloor tier: footprint <= plot / (1 + share) and open space beside it meets the share', () => {
    const { designs } = buildDesigns(envs(), 10, R, undefined, undefined, A);
    expect(designs.length).toBeGreaterThan(0);
    for (const d of designs) {
      expect(d.band).not.toBe('highrise');
      expect(d.groundFootprint).toBeLessThanOrEqual(A / (1 + R.openSpaceMinShare) + EPS);
      expect(A - d.groundFootprint).toBeGreaterThanOrEqual(R.openSpaceMinShare * d.groundFootprint - EPS);
    }
  });

  it('high-rise tier: footprint <= plot x (1 - share)', () => {
    const { designs } = buildDesigns(envs(), 30, R, undefined, undefined, A);
    const hi = designs.filter((d) => d.band === 'highrise');
    expect(hi.length).toBeGreaterThan(0);
    for (const d of hi) {
      expect(d.groundFootprint).toBeLessThanOrEqual(A * (1 - R.openSpaceMinShare) + EPS);
      expect(A - d.groundFootprint).toBeGreaterThanOrEqual(R.openSpaceMinShare * A - EPS);
    }
  });
});
