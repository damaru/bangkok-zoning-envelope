// A square plot must yield designs, or a note that explains why none were built.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import prod from '../src/rules/bkk-residential-condo.json';
import yfix from './fixtures/rules-y4.json';
import type { RulesFile } from '../src/compute/rules';
import { openSpaceBasisFor, tierOfHeight } from '../src/compute/rules';
import type { Input } from '../src/compute/types';

const rulesets: Array<[string, RulesFile]> = [
  ['production', prod as unknown as RulesFile],
  ['y4 fixture', yfix as unknown as RulesFile],
];

function squareInput(s: number, W: number): Input {
  return {
    plot: [[0, 0], [s, 0], [s, s], [0, s]],
    edges: [
      { id: 'r', class: 'road', openings: true },
      { id: 's1', class: 'side', openings: true },
      { id: 'b', class: 'rear', openings: true },
      { id: 's2', class: 'side', openings: true },
    ],
    roadWidth: { value: W, source: 'user' },
    buildingType: 'condo',
    toggles: {},
  };
}

const grid: Array<[number, number]> = [];
for (const s of [50, 70]) for (const W of [10, 12, 16]) grid.push([s, W]);

describe('no silent design drop', () => {
  for (const [name, R] of rulesets) {
    for (const [s, W] of grid) {
      it(`${name}: ${s}x${s} m, W=${W} m gives designs or a design note`, () => {
        const res = compute(squareInput(s, W), R);
        const reason = /^(slab-midrise|tower-on-podium) (dropped: no floor fits the FAR\/OSR\/size-class GFA cap|not built: (band did not settle|no buildable (low|mid|highrise) envelope for \d+ floors))$|^no design built: (height cap or maxFloors allows no floor|no envelope fits)$|^Tower-on-podium needs more than \d+ floors to differ from the slab at this height; shown slab only\.$/;
        const explained = res.notes.some((n) => reason.test(n));
        expect(res.designs.length >= 2 || explained).toBe(true);
      });
    }
  }
});

describe('floor reduction fallback (production rules)', () => {
  const cases: Array<[number, number]> = [[50, 12], [50, 16], [70, 10]];
  for (const [s, W] of cases) {
    it(`${s}x${s} m, W=${W} m: reduced-floors design or explicit not-built note`, () => {
      const res = compute(squareInput(s, W), prod as unknown as RulesFile);
      const reduced = res.notes.some((n) => /reduced from \d+ to \d+ floors to fit the band/.test(n));
      const notBuilt = res.notes.some((n) => /not built|dropped|no design built/.test(n));
      expect(res.designs.length >= 1 && reduced || notBuilt).toBe(true);
      for (const d of res.designs) {
        expect(d.band).toBe(tierOfHeight(d.floors * d.floorHeight, prod as unknown as RulesFile));
        const per = d.perFloorArea.reduce((a, x) => a + x, 0);
        expect(per).toBeCloseTo(d.totalGfa, 6);
      }
    });
  }
});

describe('design band and footprint invariants', () => {
  for (const [name, R] of rulesets) {
    for (const [s, W] of grid) {
      it(`${name}: ${s}x${s} m, W=${W} m: band = tierOfHeight(height), footprint <= band envelope`, () => {
        const res = compute(squareInput(s, W), R);
        const plotArea = res.plotArea;
        const sh = R.openSpaceMinShare;
        for (const d of res.designs) {
          expect(d.band).toBe(tierOfHeight(d.floors * d.floorHeight, R));
          const limit = openSpaceBasisFor(d.band, R) === 'plot'
            ? plotArea * (1 - sh)
            : plotArea / (1 + sh);
          expect(d.groundFootprint).toBeLessThanOrEqual(limit * (1 + 1e-9));
        }
      });
    }
  }
});
