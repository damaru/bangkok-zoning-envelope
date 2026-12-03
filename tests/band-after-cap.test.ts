// E1: the band must follow the height that is actually built, after GFA/FAR/OSR and height caps.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import { buildDesigns } from '../src/compute/designs';
import { buildEnvelope } from '../src/compute/envelope';
import { capDesign } from '../src/compute/sizeclass';
import { tierOfHeight, type RulesFile } from '../src/compute/rules';
import type { Tier } from '../src/compute/types';
import rules from './fixtures/rules-y4.json';

const R = rules as unknown as RulesFile;
const ring: [number, number][] = [[0, 0], [60, 0], [60, 60], [0, 60]];
const plot: [number, number][] = ring;
const edges = [
  { id: 'r', class: 'road' as const, openings: true },
  { id: 's1', class: 'side' as const, openings: true },
  { id: 'b', class: 'rear' as const, openings: true },
  { id: 's2', class: 'side' as const, openings: true },
];
const envs = (): Record<Tier, ReturnType<typeof buildEnvelope>> => ({
  low: buildEnvelope(ring, [2, 2, 2, 2]),
  mid: buildEnvelope(ring, [3, 3, 3, 3]),
  highrise: buildEnvelope(ring, [6, 6, 6, 6]),
});

describe('band follows the built height after capping', () => {
  it('(a) a design capped below 9 m is low', () => {
    const { designs } = buildDesigns(envs(), 30, R, undefined, (d) => capDesign(d, { maxHeight: 8 }));
    expect(designs.length).toBeGreaterThan(0);
    for (const d of designs) {
      expect(d.floors * d.floorHeight).toBeLessThan(9);
      expect(d.band).toBe('low');
    }
  });

  it('(b) a design whose real height is 12.8 m is mid, not highrise', () => {
    const { designs } = buildDesigns(envs(), 30, R, undefined, (d) => capDesign(d, { maxHeight: 12.8 }));
    expect(designs.length).toBeGreaterThan(0);
    for (const d of designs) {
      expect(d.floors * d.floorHeight).toBeCloseTo(12.8, 9);
      expect(d.band).toBe('mid');
    }
  });

  it('(c, d) per-floor sums equal totalGfa and band equals tierOfHeight(height) on a real compute', () => {
    for (const userMax of [undefined, 2, 4, 6, 8, 9]) {
      const res = compute({ plot, edges, roadWidth: { value: 10, source: 'user' }, buildingType: 'condo', toggles: {}, maxFloors: userMax }, R);
      for (const d of res.designs) {
        const sum = d.perFloorArea.reduce((s, x) => s + x, 0);
        expect(sum).toBeCloseTo(d.totalGfa, 6);
        expect(d.perFloorArea.length).toBe(d.floors);
        expect(d.band).toBe(tierOfHeight(d.floors * d.floorHeight, R));
      }
    }
  });
});
