// Shared types for the Bangkok zoning envelope engine (plan v3).
// PROTOTYPE: plot coordinates are metric (local frame) until frame.ts (t4) is wired.
import type Geometry from 'jsts/org/locationtech/jts/geom/Geometry.js';

export type LngLat = [number, number];
export type EdgeClass = 'road' | 'side' | 'rear' | 'waterway';
export type Tier = 'low' | 'mid' | 'highrise';
export type Status = 'verified' | 'unverified';

export interface EdgeInput {
  id: string;
  class: EdgeClass;
  openings: boolean; // default true (conservative, larger distance)
}

export interface RoadWidth {
  value: number; // right-of-way width, property line to property line (m)
  source: 'osm' | 'user';
}

export interface Input {
  plot: LngLat[];
  edges: EdgeInput[];
  roadWidth: RoadWidth;
  buildingType: string;
  toggles: Record<string, boolean>;
}

export interface ChecklistRow {
  ruleId: string;
  label: string;
  result: 'pass' | 'fail' | 'unverified' | 'invalid';
  numbers: string;
  baseline: 'property_line' | 'road_centreline';
  sourceId: string;
}

export interface Design {
  id: 'tower-on-podium' | 'slab-midrise';
  band: Tier;
  floors: number;
  floorHeight: number;
  perFloorArea: number[];
  totalGfa: number;
  groundFootprint: number;
  coverage: number;
  openSpace: number;
}

export interface Result {
  envelopes: Record<Tier, Geometry | null>;
  heightCap: number | null; // metres; null = no height cap
  sizeClass: string | null;
  designs: Design[];
  checklist: ChecklistRow[];
  notes: string[];
}
