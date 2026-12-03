// Typed view of a rules file (prototype uses mock values; Phase 2 replaces them with verified ones).
import type { Tier, Status, EdgeClass } from './types';

export type Baseline = 'property_line' | 'road_centreline';

export interface RulesFile {
  _status: string;
  source: string;
  status: Status;
  bands: {
    mid: number;
    highrise: number;
    midInclusive: '>=' | '>';
    highriseInclusive: '>=' | '>';
    bandScope: 'building' | 'part';
  };
  far: number;
  osr: number;
  openSpaceMinShare: number;
  openSpaceBasis?: Record<Tier, 'plot' | 'largestFloor'>;
  floorHeight: number;
  podiumFloors: number;
  towerInset: number;
  setbackBase: Record<EdgeClass, Record<Tier, number>>;
  baseline: Record<EdgeClass, Baseline>;
  openingsExtra: number;
  roadPlane: { slope: number; datum: number; frontage: 'widest' | 'nearest' };
  minRoadWidthToBuild: number;
  sizeClasses: { id: string; minRoadWidth: number; minFrontage?: number; maxGfa?: number }[];
  roadSetbackMr55?: RoadSetbackMr55;
  roadUnder6?: RoadUnder6;
  lowBuildingExemption?: LowBuildingExemption;
  highRiseAccess?: HighRiseAccessRule;
}

export interface RoadSetbackMr55 {
  under10CentreM: number;
  fractionOfWidth: number;
  over20M: number;
  // Bracket edges: W < boundaryLow uses under10CentreM; boundaryLow <= W <= boundaryHigh uses fractionOfWidth; W > boundaryHigh uses over20M.
  boundaryLow?: number; // default 10
  boundaryHigh?: number; // default 20
  // Documentation only; the engine uses the current choice above and does not enforce these.
  boundaryLowInclusivityNote?: string;
  boundaryHighInclusivityNote?: string;
}

export interface RoadUnder6 {
  centreLineM: number;
  status: Status;
  note: string;
}

// Not modelled: the engine only flags it in result.notes when the design is within it.
export interface LowBuildingExemption {
  maxStoreys: number;
  maxHeightM: number;
  status: Status;
  note: string;
}

export interface HighRiseAccessRule {
  minFrontage: number;
  minRoadWidth: number;
  minRoadWidthOver30000: number;
  plotAreaThreshold: number;
  status?: Status;
  note?: string;
}

// Band of a height h (metres) under the rules' inclusivity.
// Basis of openSpaceMinShare for a band: MR33 ข้อ ๖ (high-rise, plot) or MR55 ข้อ ๓๓ (largest floor).
export function openSpaceBasisFor(tier: Tier, r: RulesFile): 'plot' | 'largestFloor' {
  return r.openSpaceBasis?.[tier] ?? (tier === 'highrise' ? 'plot' : 'largestFloor');
}

export function tierOfHeight(h: number, r: RulesFile): Tier {
  const over = (t: number, op: '>=' | '>') => (op === '>=' ? h >= t : h > t);
  if (over(r.bands.highrise, r.bands.highriseInclusive)) return 'highrise';
  if (over(r.bands.mid, r.bands.midInclusive)) return 'mid';
  return 'low';
}
