// Size class, design caps and frontage length (plan req 13, test 35). Fixture rules only.
import { describe, it, expect } from 'vitest';
import { sizeClassFor, capDesign, deriveFrontageLength } from '../src/compute/sizeclass';
import type { RulesFile } from '../src/compute/rules';
import rules from './fixtures/rules-mock.json';

const R = rules as unknown as RulesFile;

describe('sizeClassFor (mock rules)', () => {
  it('W=5 is below the minimum road width: null', () => {
    expect(sizeClassFor(5, 40, R)).toBeNull();
  });

  it('W=8 gives ordinary', () => {
    expect(sizeClassFor(8, 40, R)).toEqual({ id: 'ordinary' });
  });

  it('W=12 gives large', () => {
    expect(sizeClassFor(12, 40, R)).toEqual({ id: 'large' });
  });

  it('respects minFrontage when the rule sets one', () => {
    const r = { ...R, sizeClasses: [{ id: 'ordinary', minRoadWidth: 6 }, { id: 'large', minRoadWidth: 12, minFrontage: 30 }] };
    expect(sizeClassFor(12, 20, r)).toEqual({ id: 'ordinary' });
    expect(sizeClassFor(12, 30, r)).toEqual({ id: 'large' });
  });
});

describe('capDesign', () => {
  const d = { totalGfa: 320, floors: 10, floorHeight: 3.2, perFloorArea: Array(10).fill(32) };

  it('narrow road caps floors but keeps the design (test 35)', () => {
    const c = capDesign(d, { maxHeight: 16 });
    expect(c).not.toBeNull();
    expect(c!.floors).toBe(5);
    expect(c!.perFloorArea!.length).toBe(5);
    expect(c!.totalGfa).toBeCloseTo(160);
  });

  it('caps by maxGfa', () => {
    const c = capDesign(d, { maxGfa: 100 });
    expect(c!.floors).toBe(3);
    expect(c!.totalGfa).toBeCloseTo(96);
  });

  it('returns null when no floor fits', () => {
    expect(capDesign(d, { maxHeight: 2 })).toBeNull();
    expect(capDesign(d, { maxGfa: 10 })).toBeNull();
  });

  it('tower-on-podium: drops top floors by actual area so total <= maxGfa', () => {
    const tower = { totalGfa: 1000, floors: 6, floorHeight: 3.2, perFloorArea: [200, 200, 120, 120, 90, 90] };
    const c = capDesign(tower, { maxGfa: 500 });
    expect(c).not.toBeNull();
    expect(c!.floors).toBe(2);
    expect(c!.perFloorArea).toEqual([200, 200]);
    expect(c!.totalGfa).toBeLessThanOrEqual(500);
  });

  it('leaves a design that already fits unchanged in floors', () => {
    expect(capDesign(d, { maxHeight: 100, maxGfa: 1000 })!.floors).toBe(10);
  });
});

describe('deriveFrontageLength', () => {
  const ring: [number, number][] = [[0, 0], [40, 0], [40, 30], [0, 30]];

  it('sums only road edges', () => {
    expect(deriveFrontageLength(ring, ['road', 'side', 'rear', 'side'])).toBeCloseTo(40);
    expect(deriveFrontageLength(ring, ['side', 'road', 'road', 'side'])).toBeCloseTo(70);
  });

  it('is zero with no road edge', () => {
    expect(deriveFrontageLength(ring, ['side', 'side', 'rear', 'side'])).toBe(0);
  });
});
