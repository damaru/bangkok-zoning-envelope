// setbackFor(): per-rule baseline (plan req 9, test 36) and openings effect (test 37). Fixture rules.
import { describe, it, expect } from 'vitest';
import { setbackFor } from '../src/compute/setbacks';
import rules from './fixtures/rules-mock.json';
import type { RulesFile } from '../src/compute/rules';

const R = rules as unknown as RulesFile;
const W = 12;

describe('setbackFor baseline (test 36)', () => {
  it('centreline gives rule - W/2 for road, property line gives rule', () => {
    const pl = setbackFor('road', 'mid', false, R, W, 'property_line');
    const cl = setbackFor('road', 'mid', false, R, W, 'road_centreline');
    expect(pl).toBe(R.setbackBase.road.mid);
    expect(cl).not.toBe(pl);
    expect(cl).toBe(Math.max(0, R.setbackBase.road.mid - W / 2));
  });

  it('clamps at 0 when rule is below W/2', () => {
    expect(setbackFor('road', 'mid', false, R, W, 'road_centreline')).toBe(0);
  });

  it('gives rule - W/2 when rule exceeds W/2', () => {
    const big = { ...R, setbackBase: { ...R.setbackBase, road: { ...R.setbackBase.road, mid: 10 } } };
    expect(setbackFor('road', 'mid', false, big, W, 'road_centreline')).toBe(4);
  });

  it('baseline is ignored for non-road edges', () => {
    expect(setbackFor('side', 'mid', false, R, W, 'road_centreline')).toBe(R.setbackBase.side.mid);
  });

  it('reads the baseline map from rules when not passed', () => {
    const cl = { ...R, baseline: { ...R.baseline, road: 'road_centreline' as const } };
    expect(setbackFor('road', 'mid', false, cl, W)).toBe(0);
    expect(setbackFor('road', 'mid', false, R, W)).toBe(R.setbackBase.road.mid);
  });
});

describe('setbackFor openings (test 37)', () => {
  it('openings true vs false differ by openingsExtra', () => {
    for (const cls of ['road', 'side', 'rear', 'waterway'] as const) {
      for (const t of ['low', 'mid', 'highrise'] as const) {
        const on = setbackFor(cls, t, true, R, W);
        const off = setbackFor(cls, t, false, R, W);
        expect(on).not.toBe(off);
        expect(on - off).toBeCloseTo(R.openingsExtra, 10);
      }
    }
  });
});
