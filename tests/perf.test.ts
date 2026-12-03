// Determinism and performance (plan tests 44, 45). Uses the mock rules fixture.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import type { Input } from '../src/compute/types';
import rules from './fixtures/rules-mock.json';
import type { RulesFile } from '../src/compute/rules';

const R = rules as unknown as RulesFile;

// 40+-vertex concave plot: a rectangle with a sawtooth top edge, 80 m x 60 m, metric coordinates.
function sawtoothPlot(): [number, number][] {
  const pts: [number, number][] = [[0, 0], [80, 0], [80, 60]];
  for (let i = 1; i <= 39; i++) pts.push([80 - 2 * i, i % 2 ? 52 : 60]);
  pts.push([0, 60]);
  return pts;
}

describe('performance and determinism', () => {
  const plot = sawtoothPlot();
  const edges = plot.map((_, i) => ({ id: `e${i}`, class: (i === 0 ? 'road' : 'side') as 'road' | 'side', openings: true }));
  const input: Input = { plot, edges, roadWidth: { value: 12, source: 'user' }, buildingType: 'condo', toggles: {} };

  it('computes a concave plot in under 100 ms in Node', () => {
    compute(input, R); // warm-up
    const t0 = performance.now();
    compute(input, R);
    expect(performance.now() - t0).toBeLessThan(100);
  });

  it('gives the same output for the same input', () => {
    const a = compute(input, R);
    const b = compute(input, R);
    expect(a.designs.map((d) => d.totalGfa)).toEqual(b.designs.map((d) => d.totalGfa));
    expect(a.checklist.map((c) => c.numbers)).toEqual(b.checklist.map((c) => c.numbers));
  });
});
