// Band inclusivity at the 9 m / 23 m thresholds (plan req 3, test 32). Both bandScope values.
import { describe, it, expect } from 'vitest';
import { tierOfHeight, type RulesFile } from '../src/compute/rules';
import { bandForDesign, bandsForDesign } from '../src/compute/height';
import { compute } from '../src/compute';
import { setbackFor } from '../src/compute/setbacks';
import type { Input } from '../src/compute/types';
import geRules from './fixtures/rules-incl-ge.json';
import gtRules from './fixtures/rules-incl-gt.json';

const GE = geRules as unknown as RulesFile;
const GT = gtRules as unknown as RulesFile;
const scoped = (r: RulesFile, s: RulesFile['bands']['bandScope']): RulesFile =>
  ({ ...r, bands: { ...r.bands, bandScope: s } });
const SCOPES: RulesFile['bands']['bandScope'][] = ['building', 'part'];

const plot: [number, number][] = [[0, 0], [40, 0], [40, 30], [0, 30]];
const edges = [
  { id: 'r', class: 'road' as const, openings: false },
  { id: 's1', class: 'side' as const, openings: false },
  { id: 'b', class: 'rear' as const, openings: false },
  { id: 's2', class: 'side' as const, openings: false },
];
const input = (w: number): Input => ({
  plot, edges, roadWidth: { value: w, source: 'user' }, buildingType: 'condo', toggles: {},
});
const atHeight = (r: RulesFile, h: number): RulesFile => ({ ...r, floorHeight: h });
const W = 12;

describe("inclusive '>=' fixture", () => {
  it("fixture carries '>=' at both thresholds", () => {
    expect(GE.bands.midInclusive).toBe('>=');
    expect(GE.bands.highriseInclusive).toBe('>=');
  });

  it('23.0 is highrise and 22.9 is mid', () => {
    expect(tierOfHeight(23.0, GE)).toBe('highrise');
    expect(tierOfHeight(22.9, GE)).toBe('mid');
  });

  it.each(SCOPES)('bandScope %s: 23.0 highrise, 22.9 mid', (s) => {
    const R = scoped(GE, s);
    expect(bandsForDesign([23.0], R)).toEqual(['highrise']);
    expect(bandsForDesign([22.9], R)).toEqual(['mid']);
    expect(bandForDesign(23.0, R)).toBe('highrise');
    expect(bandForDesign(22.9, R)).toBe('mid');
  });
});

describe("inclusive '>' fixture", () => {
  it("fixture carries '>' at both thresholds", () => {
    expect(GT.bands.midInclusive).toBe('>');
    expect(GT.bands.highriseInclusive).toBe('>');
  });

  it('23.0 is mid and 23.01 is highrise', () => {
    expect(tierOfHeight(23.0, GT)).toBe('mid');
    expect(tierOfHeight(23.01, GT)).toBe('highrise');
  });

  it.each(SCOPES)('bandScope %s: 23.0 mid, 23.01 highrise', (s) => {
    const R = scoped(GT, s);
    expect(bandsForDesign([23.0], R)).toEqual(['mid']);
    expect(bandsForDesign([23.01], R)).toEqual(['highrise']);
    expect(bandForDesign(23.0, R)).toBe('mid');
    expect(bandForDesign(23.01, R)).toBe('highrise');
  });
});

describe('bandScope on a two-part design at the threshold', () => {
  it("building: the 23.0 m part lifts the 22.9 m part to the tallest band ('>=')", () => {
    expect(bandsForDesign([22.9, 23.0], scoped(GE, 'building'))).toEqual(['highrise', 'highrise']);
  });

  it("part: each part keeps its own band ('>=')", () => {
    expect(bandsForDesign([22.9, 23.0], scoped(GE, 'part'))).toEqual(['mid', 'highrise']);
  });

  it("building: 23.0 m is mid under '>' so both parts are mid", () => {
    expect(bandsForDesign([22.9, 23.0], scoped(GT, 'building'))).toEqual(['mid', 'mid']);
  });

  it("part: 23.0 m is mid under '>' and 23.01 m is highrise", () => {
    expect(bandsForDesign([23.0, 23.01], scoped(GT, 'part'))).toEqual(['mid', 'highrise']);
  });
});

describe('setback distance differs between mid and highrise bands', () => {
  it('side: highrise setback exceeds mid setback (fixture rules)', () => {
    const mid = setbackFor('side', 'mid', false, GE, W);
    const hi = setbackFor('side', 'highrise', false, GE, W);
    expect(mid).toBe(GE.setbackBase.side.mid);
    expect(hi).toBe(GE.setbackBase.side.highrise);
    expect(hi).toBeGreaterThan(mid);
  });

  it("'>=' at 23.0 m: setback for the band is the highrise value", () => {
    const tier = tierOfHeight(23.0, GE);
    expect(tier).toBe('highrise');
    expect(setbackFor('side', tier, false, GE, W)).toBe(GE.setbackBase.side.highrise);
    expect(setbackFor('side', tier, false, GE, W)).toBe(6);
  });

  it("'>=' at 22.9 m: setback for the band is the mid value", () => {
    const tier = tierOfHeight(22.9, GE);
    expect(tier).toBe('mid');
    expect(setbackFor('side', tier, false, GE, W)).toBe(GE.setbackBase.side.mid);
    expect(setbackFor('side', tier, false, GE, W)).toBe(3);
  });
});

describe('side setback at the 22.9 / 23 m boundary, both fixtures and bandScope values', () => {
  const rows: [string, RulesFile, number][] = [
    ["'>=' fixture", GE, 23.0],
    ["'>' fixture", GT, 23.01],
  ];
  it.each(SCOPES)('bandScope %s: 22.9 m gives mid setback, boundary gives highrise setback', (s) => {
    for (const [, base, hiH] of rows) {
      const R = scoped(base, s);
      const midTier = tierOfHeight(22.9, R);
      const hiTier = tierOfHeight(hiH, R);
      expect(midTier).toBe('mid');
      expect(hiTier).toBe('highrise');
      expect(setbackFor('side', midTier, false, R, W)).toBe(R.setbackBase.side.mid);
      expect(setbackFor('side', hiTier, false, R, W)).toBe(R.setbackBase.side.highrise);
    }
  });

  it("'>=' at exactly 23.0 and '>' at exactly 23.0 give different tiers", () => {
    expect(tierOfHeight(23.0, GE)).toBe('highrise');
    expect(tierOfHeight(23.0, GT)).toBe('mid');
    expect(setbackFor('side', tierOfHeight(23.0, GE), false, GE, W)).not.toBe(
      setbackFor('side', tierOfHeight(23.0, GT), false, GT, W),
    );
  });
});

describe('compute() designs at 22.9 m and 23.0 m follow tierOfHeight', () => {
  const cases: [string, RulesFile][] = [["'>=' fixture", GE], ["'>' fixture", GT]];
  it.each(cases)('%s: designs band matches tierOfHeight at 22.9 and 23.0', (_name, base) => {
    for (const h of [22.9, 23.0]) {
      const R = atHeight(base, h);
      const res = compute(input(W), R);
      expect(res.designs.length).toBeGreaterThan(0);
      for (const d of res.designs) {
        expect(d.band).toBe(tierOfHeight(d.floors * R.floorHeight, R));
      }
    }
  });

  it("'>=' fixture at 23.0 m: highrise envelope is set back by the highrise distance", () => {
    const R = atHeight(GE, 23.0);
    const res = compute(input(W), R);
    expect(res.designs.length).toBeGreaterThan(0);
    expect(res.designs.every((d) => d.band === 'highrise')).toBe(true);
    const hi = setbackFor('side', 'highrise', false, GE, W);
    const mid = setbackFor('side', 'mid', false, GE, W);
    expect(hi).toBe(6);
    expect(hi).toBeGreaterThan(mid);
    expect(res.envelopes.highrise).not.toBeNull();
    expect(res.envelopes.mid).not.toBeNull();
    expect(res.envelopes.highrise!.getArea()).toBeLessThan(res.envelopes.mid!.getArea());
  });
});
