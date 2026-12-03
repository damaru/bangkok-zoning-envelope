export type Pt = [number, number];
export type Footprint = { properties: Record<string, unknown>; geometry: { coordinates: Pt[][] } };

export function pointInRing(pt: Pt, ring: Pt[]): boolean {
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function findContainingFootprint<T extends Footprint>(pt: Pt, features: T[]): T | undefined {
  return features.find((f) => pointInRing(pt, f.geometry.coordinates[0]));
}
