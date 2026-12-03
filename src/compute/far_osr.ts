// GFA and open-space checks (plan req 18-20). Basis: GFA = sum of floor areas.
import type { RulesFile } from './rules';

export function maxGfaFar(plotArea: number, r: RulesFile): number {
  return r.far * plotArea;
}

// open space = plot area minus ground footprint; OSR requires open space >= osr * GFA.
export function openSpace(plotArea: number, groundFootprint: number): number {
  return plotArea - groundFootprint;
}
