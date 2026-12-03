// Determinism and performance (plan tests 44, 45). Uses the ย.4 rules fixture.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import type { Input, Result, Tier } from '../src/compute/types';
import rules from './fixtures/rules-y4.json';
import type { RulesFile } from '../src/compute/rules';

const R = rules as unknown as RulesFile;
const TIERS: Tier[] = ['low', 'mid', 'highrise'];

// 40+-vertex concave plot: a rectangle with a sawtooth top edge, 80 m x 60 m, metric coordinates.
function sawtoothPlot(): [number, number][] {
  const pts: [number, number][] = [[0, 0], [80, 0], [80, 60]];
  for (let i = 1; i <= 39; i++) pts.push([80 - 2 * i, i % 2 ? 52 : 60]);
  pts.push([0, 60]);
  return pts;
}

function snapshot(r: Result) {
  return {
    designs: r.designs,
    checklist: r.checklist.map((c) => ({ ...c })),
    heightCap: r.heightCap,
    areas: TIERS.map((t) => r.envelopes[t]?.getArea() ?? null),
    notes: r.notes,
  };
}

describe('performance and determinism', () => {
  const plot = sawtoothPlot();
  const edges = plot.map((_, i) => ({ id: `e${i}`, class: (i === 0 ? 'road' : 'side') as 'road' | 'side', openings: true }));
  const input: Input = { plot, edges, roadWidth: { value: 12, source: 'user' }, buildingType: 'condo', toggles: {} };

  it('computes a concave plot in under 100 ms in Node (median of 3 after warm-up)', () => {
    compute(input, R); // warm-up
    const ts: number[] = [];
    for (let i = 0; i < 3; i++) {
      const t0 = performance.now();
      compute(input, R);
      ts.push(performance.now() - t0);
    }
    const median = [...ts].sort((x, y) => x - y)[1];
    expect(median).toBeLessThan(100);
  });

  it('gives the same output for the same input', () => {
    const a = snapshot(compute(input, R));
    const b = snapshot(compute(input, R));
    expect(b.designs).toEqual(a.designs);
    expect(b.checklist).toEqual(a.checklist);
    expect(b.heightCap).toEqual(a.heightCap);
    expect(b.areas).toEqual(a.areas);
    expect(b.notes).toEqual(a.notes);
  });
});
