// d_i(tier, class, openings) from the rules (plan req 9). Prototype: openings add a fixed extra.
import type { EdgeClass, Tier } from './types';
import type { RulesFile } from './rules';

export function setbackFor(cls: EdgeClass, tier: Tier, openings: boolean, r: RulesFile): number {
  return r.setbackBase[cls][tier] + (openings ? r.openingsExtra : 0);
}
