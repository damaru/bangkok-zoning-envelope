// MR55 road setback: bracket boundaries as parameters, roadUnder6 rule, low-building exemption flag.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import { mr55RoadSetback, setbackFor } from '../src/compute/setbacks';
import rules from '../src/rules/bkk-residential-condo.json';
import type { RulesFile } from '../src/compute/rules';

const R = rules as unknown as RulesFile;
const M = R.roadSetbackMr55!;
const U6 = R.roadUnder6!;

describe('MR55 road setback brackets', () => {
  it('W = 5 uses the under-6 rule: 3 - W/2', () => {
    expect(mr55RoadSetback(5, M, U6)).toBeCloseTo(0.5, 9);
  });

  it('W = 5 without the under-6 rule falls back to the under-10 rule', () => {
    expect(mr55RoadSetback(5, M)).toBeCloseTo(3.5, 9);
  });

  it('W = 6 and 8 use the under-10 rule: 6 - W/2', () => {
    expect(mr55RoadSetback(6, M, U6)).toBeCloseTo(3, 9);
    expect(mr55RoadSetback(8, M, U6)).toBeCloseTo(2, 9);
  });

  it('W = 10 and 20 match the current bracket values', () => {
    expect(mr55RoadSetback(10, M, U6)).toBeCloseTo(1, 9);
    expect(mr55RoadSetback(20, M, U6)).toBeCloseTo(2, 9);
  });

  it('W above 20 uses over20M', () => {
    expect(mr55RoadSetback(24, M, U6)).toBe(2);
  });

  it('defaults for boundaryLow and boundaryHigh are 10 and 20', () => {
    const noB = { under10CentreM: 6, fractionOfWidth: 0.1, over20M: 2 };
    expect(mr55RoadSetback(9.5, noB)).toBeCloseTo(1.25, 9);
    expect(mr55RoadSetback(10, noB)).toBeCloseTo(1, 9);
    expect(mr55RoadSetback(20, noB)).toBeCloseTo(2, 9);
  });

  it('boundaryLow from the rules is used: changing it changes the setback', () => {
    const fx = { ...M, boundaryLow: 12 };
    expect(mr55RoadSetback(11, fx)).toBeCloseTo(0.5, 9);
    expect(mr55RoadSetback(11, M)).toBeCloseTo(1.1, 9);
  });

  it('boundaryHigh from the rules is used: changing it changes the setback', () => {
    const fx = { ...M, boundaryHigh: 25 };
    expect(mr55RoadSetback(22, fx)).toBeCloseTo(2.2, 9);
    expect(mr55RoadSetback(22, M)).toBe(2);
  });
});

describe('setbackFor road edge uses roadUnder6', () => {
  it('W < 6 on a road edge uses max(0, 3 - W/2)', () => {
    expect(setbackFor('road', 'low', false, R, 5)).toBeCloseTo(0.5, 9);
    expect(setbackFor('road', 'low', false, R, 4)).toBeCloseTo(1, 9);
  });
});

describe('compute notes for the unverified roadUnder6 rule', () => {
  const NOTE = 'Road under 6 m: setback uses the unverified centre-line rule (MR55, not verified).';
  const input = (W: number) => ({
    plot: [[0, 0], [60, 0], [60, 60], [0, 60]] as [number, number][],
    edges: [
      { id: 'r', class: 'road' as const, openings: true },
      { id: 's1', class: 'side' as const, openings: true },
      { id: 'b', class: 'rear' as const, openings: true },
      { id: 's2', class: 'side' as const, openings: true },
    ],
    roadWidth: { value: W, source: 'user' as const },
    buildingType: 'condo',
    toggles: {},
  });

  it('W = 5 adds the unverified roadUnder6 note', () => {
    expect(compute(input(5), R).notes).toContain(NOTE);
  });

  it('W = 8 does not add the note', () => {
    expect(compute(input(8), R).notes).not.toContain(NOTE);
  });
});

describe('low-building exemption flag', () => {
  it('is present in the rules and marked unverified', () => {
    expect(R.lowBuildingExemption).toMatchObject({ maxStoreys: 2, maxHeightM: 8, status: 'unverified' });
  });
});
