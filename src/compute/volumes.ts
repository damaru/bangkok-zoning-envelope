// 3D volumes of a design for the map: slab = one extrusion; tower-on-podium = podium, then the engine's tower above it.
// Pure: takes the polygons the engine built the design on; no geometry is computed here.
import type Geometry from 'jsts/org/locationtech/jts/geom/Geometry.js';
import type { Design } from './types';
import type { RulesFile } from './rules';

export interface VolumePart {
  part: 'slab' | 'podium' | 'tower';
  geom: Geometry;
  base: number; // metres above ground
  top: number; // metres above ground
}

export function designVolumes(fp: Geometry, tower: Geometry | null, d: Pick<Design, 'id' | 'floors' | 'floorHeight'>,
  r: Pick<RulesFile, 'podiumFloors'>): VolumePart[] {
  const full = d.floors * d.floorHeight;
  if (d.id !== 'tower-on-podium' || d.floors <= r.podiumFloors) return [{ part: 'slab', geom: fp, base: 0, top: full }];
  if (!tower) return [{ part: 'podium', geom: fp, base: 0, top: full }];
  const podTop = r.podiumFloors * d.floorHeight;
  return [
    { part: 'podium', geom: fp, base: 0, top: podTop },
    { part: 'tower', geom: tower, base: podTop, top: full },
  ];
}
