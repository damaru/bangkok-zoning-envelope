// Bands (test 32), road plane (test 33, property-line check) and frontage choice (test 38). Fixture rules only.
import { describe, it, expect } from 'vitest';
import { tierOfHeight, type RulesFile } from '../src/compute/rules';
import {
  bandForDesign, bandsForDesign, roadPlaneHeight, heightCapFor, type RoadEdge,
} from '../src/compute/height';
import rules from './fixtures/rules-mock.json';

const R = rules as unknown as RulesFile;
const withBands = (o: Partial<RulesFile['bands']>): RulesFile => ({ ...R, bands: { ...R.bands, ...o } });

describe('tier bands (test 32)', () => {
  it('inclusive >= : 22.9 is mid, 23.0 is highrise', () => {
    expect(tierOfHeight(22.9, R)).toBe('mid');
    expect(tierOfHeight(23.0, R)).toBe('highrise');
  });

  it("both thresholds '>' : 23.0 is mid, 23.01 is highrise", () => {
    const G = withBands({ midInclusive: '>', highriseInclusive: '>' });
    expect(tierOfHeight(23.0, G)).toBe('mid');
    expect(tierOfHeight(23.01, G)).toBe('highrise');
  });

  it('bandScope building gives every part the band of the tallest part', () => {
    const B = withBands({ bandScope: 'building' });
    expect(bandsForDesign([6, 25], B)).toEqual(['highrise', 'highrise']);
    expect(bandForDesign(22.9, B)).toBe('mid');
  });

  it('bandScope part gives each part its own band', () => {
    const P = withBands({ bandScope: 'part' });
    expect(bandsForDesign([6, 25], P)).toEqual(['low', 'highrise']);
    expect(bandsForDesign([22.9, 23.0], P)).toEqual(['mid', 'highrise']);
  });
});

describe('road plane (test 33 and property-line check)', () => {
  const road: [[number, number], [number, number]] = [[-50, 0], [50, 0]];
  const rp = { slope: R.roadPlane.slope, datum: 1.5 };

  it('a point on the property line gives slope * W + datum', () => {
    const h = roadPlaneHeight([5, 0], road, 12, rp);
    expect(Math.abs(h - (rp.slope * 12 + rp.datum))).toBeLessThan(1e-9);
  });

  it('a point set back further from the road gets a larger height', () => {
    const near = roadPlaneHeight([0, 3], road, 12, R.roadPlane);
    const far = roadPlaneHeight([0, 10], road, 12, R.roadPlane);
    expect(far).toBeGreaterThan(near);
  });
});

describe('frontage choice (test 38)', () => {
  // Point at origin. Edge A is nearer (5 m) with W 6; edge B is farther (8 m) with W 12.
  const edges: RoadEdge[] = [
    { seg: [[-10, -5], [10, -5]], W: 6 },
    { seg: [[-10, 8], [10, 8]], W: 12 },
  ];
  const bnd: [number, number][] = [[0, 0]];

  it('nearest uses the nearer edge only', () => {
    const cap = heightCapFor(bnd, edges, { ...R, roadPlane: { ...R.roadPlane, frontage: 'nearest' } });
    expect(cap).toBeCloseTo(R.roadPlane.slope * (5 + 6) + R.roadPlane.datum, 9);
  });

  it('widest uses the widest edge only', () => {
    const cap = heightCapFor(bnd, edges, { ...R, roadPlane: { ...R.roadPlane, frontage: 'widest' } });
    expect(cap).toBeCloseTo(R.roadPlane.slope * (8 + 12) + R.roadPlane.datum, 9);
  });

  it('widest and nearest give different caps', () => {
    const n = heightCapFor(bnd, edges, { ...R, roadPlane: { ...R.roadPlane, frontage: 'nearest' } });
    const w = heightCapFor(bnd, edges, { ...R, roadPlane: { ...R.roadPlane, frontage: 'widest' } });
    expect(n).not.toBe(w);
  });

  it('envelope cap is the minimum over boundary points', () => {
    const cap = heightCapFor([[0, 0], [0, 20]], [{ seg: [[-10, 0], [10, 0]], W: 6 }], R);
    expect(cap).toBeCloseTo(R.roadPlane.slope * 6, 9);
  });
});
