import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pointInRing, findContainingFootprint, type Footprint } from '../src/place/footprint';

const square: Footprint = {
  properties: { osm_id: 1 },
  geometry: { coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]] },
};

// L-shape: square 0..10 with the top-right 5x5 notch removed.
const lshape: Footprint = {
  properties: { osm_id: 2 },
  geometry: { coordinates: [[[0, 0], [10, 0], [10, 5], [5, 5], [5, 10], [0, 10], [0, 0]]] },
};

describe('pointInRing', () => {
  it('detects a point inside a square', () => {
    expect(pointInRing([5, 5], square.geometry.coordinates[0])).toBe(true);
  });
  it('rejects a point outside a square', () => {
    expect(pointInRing([15, 5], square.geometry.coordinates[0])).toBe(false);
  });
});

describe('findContainingFootprint', () => {
  it('returns the feature whose outer ring contains the point', () => {
    expect(findContainingFootprint([5, 5], [square])).toBe(square);
  });
  it('returns undefined for a point outside every feature', () => {
    expect(findContainingFootprint([20, 20], [square])).toBeUndefined();
  });
  it('returns undefined for a point in the L-shape notch', () => {
    expect(findContainingFootprint([7, 7], [lshape])).toBeUndefined();
  });
  it('returns the L-shape for a point in its body', () => {
    expect(findContainingFootprint([2, 7], [lshape])).toBe(lshape);
  });
});

describe('Citypoint footprint', () => {
  const fc = JSON.parse(
    readFileSync(resolve(__dirname, '../public/data/osm_buildings_citypoint.geojson'), 'utf8'),
  ) as { features: Footprint[] & { properties: { osm_id: number } }[] };
  const feats = fc.features as unknown as (Footprint & { properties: { osm_id: number } })[];

  it('returns way 1421511153 for the hotel node', () => {
    const hit = findContainingFootprint([100.5605705, 13.7354693], feats);
    expect(hit?.properties.osm_id).toBe(1421511153);
  });
  it('returns undefined for a point about 500 m away', () => {
    expect(findContainingFootprint([100.565, 13.7354693], feats)).toBeUndefined();
  });
});
