// The two concept designs differ on the ย.4 fixture, and the user floor cap is honoured.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import rules from './fixtures/rules-y4.json';
import type { RulesFile } from '../src/compute/rules';
import type { Design, Input } from '../src/compute/types';

const R = rules as unknown as RulesFile;

function plotInput(s: number, extra: Partial<Input> = {}): Input {
  return {
    plot: [[0, 0], [s, 0], [s, s], [0, s]],
    edges: [
      { id: 'r', class: 'road', openings: true },
      { id: 's1', class: 'side', openings: true },
      { id: 'b', class: 'rear', openings: true },
      { id: 's2', class: 'side', openings: true },
    ],
    roadWidth: { value: 10, source: 'user' },
    buildingType: 'condo',
    toggles: {},
    ...extra,
  };
}

const byId = (ds: Design[], id: string) => ds.find((d) => d.id === id);

describe('slab-midrise and tower-on-podium differ on ย.4', () => {
  // On a 40 m square the OSR cap leaves 3 floors (= podium count), so the tower has no floors above
  // the podium and equals the slab (the E3 collapse, still open in docs/architecture.md section 9).
  // A 14 x 80 m plot keeps 4 floors, so the inset shows up: 1 tower floor of 140 m2 above a 608 m2 podium.
  it('have different totalGfa when the tower inset is non-zero', () => {
    const res = compute(plotInput(14, { plot: [[0, 0], [14, 0], [14, 80], [0, 80]], maxFloors: 4 }), R);
    const slab = byId(res.designs, 'slab-midrise');
    const tower = byId(res.designs, 'tower-on-podium');
    expect(R.towerInset).toBeGreaterThan(0);
    expect(slab).toBeDefined();
    expect(tower).toBeDefined();
    expect(slab!.floors).toBe(4);
    expect(tower!.floors).toBe(4);
    expect(tower!.perFloorArea[R.podiumFloors]).toBeLessThan(tower!.perFloorArea[0]);
    expect(slab!.totalGfa).not.toBeCloseTo(tower!.totalGfa, 3);
    expect(tower!.totalGfa).toBeLessThan(slab!.totalGfa);
  });

  it('maxFloors = 2 gives a 2-floor slab and no tower (2 <= podium count)', () => {
    const res = compute(plotInput(40, { maxFloors: 2 }), R);
    expect(byId(res.designs, 'slab-midrise')?.floors).toBe(2);
    expect(byId(res.designs, 'tower-on-podium')).toBeUndefined();
  });

  it('per-floor areas sum to totalGfa for every design', () => {
    for (const s of [40, 60]) {
      const res = compute(plotInput(s), R);
      expect(res.designs.length).toBeGreaterThan(0);
      for (const d of res.designs) {
        const sum = d.perFloorArea.reduce((acc, x) => acc + x, 0);
        expect(sum).toBeCloseTo(d.totalGfa, 6);
        expect(d.perFloorArea.length).toBe(d.floors);
      }
    }
  });

  it('without maxFloors the result is unchanged from the height-cap floor count', () => {
    const a = compute(plotInput(40), R);
    const b = compute(plotInput(40, { maxFloors: 999 }), R);
    expect(b.designs).toEqual(a.designs);
  });

  it('tower-on-podium is absent when floors <= podium count and present above it', () => {
    expect(R.podiumFloors).toBe(3);
    for (const n of [1, 3]) {
      const res = compute(plotInput(40, { maxFloors: n }), R);
      expect(byId(res.designs, 'tower-on-podium')).toBeUndefined();
    }
    // 40 m square: maxFloors 4 is cut to 3 by the OSR cap, so the tower collapses (E3). Use a 14 x 80 m
    // plot, where 4 floors survive the caps, to check that a tower above the podium is produced.
    const up = compute(plotInput(14, { plot: [[0, 0], [14, 0], [14, 80], [0, 80]], maxFloors: 4 }), R);
    expect(byId(up.designs, 'tower-on-podium')?.floors).toBe(4);
  });
});
