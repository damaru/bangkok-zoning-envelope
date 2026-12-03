// Shared types for the Bangkok zoning envelope engine (plan v3).
// PROTOTYPE: plot coordinates are metric (local frame) until frame.ts (t4) is wired.
import type Geometry from 'jsts/org/locationtech/jts/geom/Geometry.js';

/** A WGS/local-frame point as [lng, lat] (metric in the prototype). */
export type LngLat = [number, number];
/** Kind of plot edge: road frontage, side or rear boundary, or waterway. */
export type EdgeClass = 'road' | 'side' | 'rear' | 'waterway';
/** Height band of a zoning envelope: low-rise, mid-rise or high-rise. */
export type Tier = 'low' | 'mid' | 'highrise';
/** Whether the input data for a result has been verified against a source. */
export type Status = 'verified' | 'unverified';
/** Buildable envelope geometry for one tier; null when no envelope exists. */
export type EnvelopeGeometry = Geometry | null;

/** One plot boundary edge supplied by the user. */
export interface EdgeInput {
  id: string;
  class: EdgeClass;
  openings: boolean; // default true (conservative, larger distance); true when the wall has openings
}

/** Right-of-way road width used for the road setback baseline. */
export interface RoadWidth {
  value: number; // right-of-way width, property line to property line (m)
  source: 'osm' | 'user';
}

/** Full engine input: plot ring, its edges (id, class, openings), road width, building type and toggles. */
export interface Input {
  plot: LngLat[];
  edges: EdgeInput[];
  roadWidth: RoadWidth;
  buildingType: string;
  toggles: Record<string, boolean>;
  maxFloors?: number; // user cap on floors; absent = no user cap (height cap only)
}

/** One line of the compliance checklist, tied to a rule and its source. */
export interface ChecklistRow {
  ruleId: string;
  label: string;
  result: 'pass' | 'fail' | 'unverified' | 'invalid';
  numbers: string;
  baseline: 'property_line' | 'road_centreline';
  sourceId: string;
}

/** A candidate building design within a tier band, with floors, areas and coverage. */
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

/** Geometry the engine built each design on: slab footprint; tower-on-podium podium and its inset tower. */
export interface Footprints {
  'slab-midrise'?: Geometry;
  'tower-on-podium'?: { podium: Geometry; tower: Geometry };
}

/** Engine output: envelopes per tier, height cap, size class, designs, checklist and notes. */
export interface Result {
  envelopes: Record<Tier, EnvelopeGeometry>;
  edgeSetbacks: { edgeId: string; cls: string; setback: number; openings: boolean }[]; // one per plot edge: d_i used for the envelope
  edgeSetbackTier: Tier; // tier whose setbacks are in edgeSetbacks (always 'low', the tier the envelope is built on)
  footprints?: Footprints; // per design: the fitted footprint the design sits on (and its tower inset)
  heightCap: number | null; // metres; null = no height cap
  sizeClass: string | null;
  plotArea: number; // m², plot polygon area from the engine (0 when invalid or empty)
  frontageLength: number; // m, derived road frontage (0 when invalid or empty)
  designs: Design[];
  checklist: ChecklistRow[];
  notes: string[];
}
