// Typed view of a rules file (prototype uses mock values; Phase 2 replaces them with verified ones).
import type { Tier, Status, EdgeClass } from './types';

export type Baseline = 'property_line' | 'road_centreline';

export interface RulesFile {
  _status: string;
  source: string;
  status: Status;
  bands: { mid: number; highrise: number; inclusive: '>=' | '>'; bandScope: 'building' | 'part' };
  far: number;
  osr: number;
  openSpaceMinShare: number;
  floorHeight: number;
  podiumFloors: number;
  towerInset: number;
  setbackBase: Record<EdgeClass, Record<Tier, number>>;
  baseline: Record<EdgeClass, Baseline>;
  openingsExtra: number;
  roadPlane: { slope: number; datum: number; frontage: 'widest' | 'nearest' };
  minRoadWidthToBuild: number;
  sizeClasses: { id: string; minRoadWidth: number; minFrontage?: number; maxGfa?: number }[];
  roadSetbackMr55?: { under10CentreM: number; fractionOfWidth: number; over20M: number };
}

// Band of a height h (metres) under the rules' inclusivity.
export function tierOfHeight(h: number, r: RulesFile): Tier {
  const ge = r.bands.inclusive === '>=';
  const above = (t: number) => (ge ? h >= t : h > t);
  if (above(r.bands.highrise)) return 'highrise';
  if (above(r.bands.mid)) return 'mid';
  return 'low';
}
