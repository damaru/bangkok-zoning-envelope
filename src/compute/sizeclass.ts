// Size class from road width and frontage (plan req 13), design caps, frontage length.
import type { RulesFile } from './rules';

type Pt = [number, number];

export function sizeClassFor(W: number, frontageLength: number, r: RulesFile): { id: string; maxGfa?: number } | null {
  if (W < r.minRoadWidthToBuild) return null;
  let best: RulesFile['sizeClasses'][number] | null = null;
  for (const c of r.sizeClasses) {
    if (W < c.minRoadWidth || frontageLength < (c.minFrontage ?? 0)) continue;
    if (!best || c.minRoadWidth >= best.minRoadWidth) best = c;
  }
  return best ? { id: best.id, maxGfa: best.maxGfa } : null;
}

export interface CapDesign {
  totalGfa: number;
  floors: number;
  floorHeight: number;
  perFloorArea?: number[];
}

export interface Cap {
  maxGfa?: number;
  maxHeight?: number;
}

export function capDesign<D extends CapDesign>(d: D, cap: Cap): D | null {
  const areas = d.perFloorArea ?? Array(d.floors).fill(d.totalGfa / d.floors);
  let n = Math.min(d.floors, areas.length);
  if (cap.maxHeight !== undefined) n = Math.min(n, Math.floor(cap.maxHeight / d.floorHeight));
  let sum = 0;
  let k = 0;
  while (k < n) {
    if (cap.maxGfa !== undefined && sum + areas[k] > cap.maxGfa) break;
    sum += areas[k];
    k++;
  }
  if (k < 1) return null;
  const out = { ...d, floors: k, totalGfa: sum };
  if (d.perFloorArea) out.perFloorArea = d.perFloorArea.slice(0, k);
  return out;
}

export function deriveFrontageLength(ring: Pt[], edgeClasses: string[]): number {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    if (edgeClasses[i] !== 'road') continue;
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    s += Math.hypot(x2 - x1, y2 - y1);
  }
  return s;
}
