// d_i(tier, class, openings) from the rules (plan req 9). Prototype: openings add a fixed extra.
// Road edges with a centreline baseline measure from the road centreline: d_road = rule - W/2, clamped at 0.
import type { EdgeClass, Tier } from './types';
import type { Baseline, RulesFile } from './rules';

export function setbackFor(cls: EdgeClass, tier: Tier, openings: boolean, r: RulesFile, W = 0, baseline: Baseline = r.baseline[cls]): number {
  const d = r.setbackBase[cls][tier] + (openings ? r.openingsExtra : 0);
  if (cls !== 'road' || baseline !== 'road_centreline') return d;
  return Math.max(0, d - W / 2);
}
