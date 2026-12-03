// d_i(tier, class, openings) from the rules (plan req 9). Prototype: openings add a fixed extra.
// Road edges with a centreline baseline measure from the road centreline: d_road = rule - W/2, clamped at 0.
import type { EdgeClass, Tier } from './types';
import type { Baseline, RoadSetbackMr55, RoadUnder6, RulesFile } from './rules';

export function setbackFor(cls: EdgeClass, tier: Tier, openings: boolean, r: RulesFile, W = 0, baseline: Baseline = r.baseline[cls]): number {
  if (cls === 'road' && r.roadSetbackMr55) {
    const m = mr55RoadSetback(W, r.roadSetbackMr55, r.roadUnder6);
    return tier === 'highrise' ? Math.max(m, r.setbackBase.road.highrise) : m;
  }
  const d = r.setbackBase[cls][tier] + (openings ? r.openingsExtra : 0);
  if (cls !== 'road' || baseline !== 'road_centreline') return d;
  return Math.max(0, d - W / 2);
}

// MR55 ข้อ ๔๑ (verified in research): under 10 m, 6 m from the road centre line, i.e. 6 - W/2 from the boundary;
// 10 to 20 m, a fraction of the width from the boundary; over 20 m, 2 m from the boundary.
export function mr55RoadSetback(W: number, m: RoadSetbackMr55, under6?: RoadUnder6): number {
  const lo = m.boundaryLow ?? 10;
  const hi = m.boundaryHigh ?? 20;
  if (under6 && W < 6) return Math.max(0, under6.centreLineM - W / 2);
  if (W < lo) return Math.max(0, m.under10CentreM - W / 2);
  if (W <= hi) return m.fractionOfWidth * W;
  return m.over20M;
}
