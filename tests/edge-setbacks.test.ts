// Result.edgeSetbacks: the per-edge distances the engine used (low tier) for the envelope. Fixture rules.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import { setbackFor } from '../src/compute/setbacks';
import type { Input } from '../src/compute/types';
import rules from './fixtures/rules-mock.json';
import type { RulesFile } from '../src/compute/rules';

const R = rules as unknown as RulesFile;
const W = 12;
const plot: [number, number][] = [[0, 0], [40, 0], [40, 30], [0, 30]];
const edges = [
  { id: 'r', class: 'road' as const, openings: true },
  { id: 's1', class: 'side' as const, openings: true },
  { id: 'b', class: 'rear' as const, openings: false },
  { id: 's2', class: 'side' as const, openings: true },
];
const input: Input = { plot, edges, roadWidth: { value: W, source: 'user' }, buildingType: 'condo', toggles: {} };

describe('edgeSetbacks (U2)', () => {
  const res = compute(input, R);

  it('has one entry per plot edge, in ring order', () => {
    expect(res.edgeSetbacks.map((e) => e.edgeId)).toEqual(['r', 's1', 'b', 's2']);
    expect(res.edgeSetbackTier).toBe('low');
  });

  it('road entry equals setbackFor(road, low, W)', () => {
    const road = res.edgeSetbacks.find((e) => e.cls === 'road');
    expect(road).toBeDefined();
    expect(road!.setback).toBe(setbackFor('road', 'low', true, R, W));
  });

  it('side entries equal setbackFor(side, low, openings true, W)', () => {
    const sides = res.edgeSetbacks.filter((e) => e.cls === 'side');
    expect(sides).toHaveLength(2);
    for (const s of sides) {
      expect(s.openings).toBe(true);
      expect(s.setback).toBe(setbackFor('side', 'low', true, R, W));
    }
  });

  it('rear entry records its own openings flag and matches setbackFor', () => {
    const rear = res.edgeSetbacks.find((e) => e.cls === 'rear');
    expect(rear!.openings).toBe(false);
    expect(rear!.setback).toBe(setbackFor('rear', 'low', false, R, W));
  });
});
