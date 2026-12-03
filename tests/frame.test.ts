// UTM 47N frame round-trip (plan t4). Fixture coordinates in central Bangkok.
import { describe, it, expect } from 'vitest';
import { lngLatToMetric, metricToLngLat } from '../src/compute/frame';

describe('UTM 47N frame', () => {
  it('round-trips a Bangkok coordinate within 1e-7 degrees', () => {
    const ll: [number, number] = [100.5018, 13.7563];
    const back = metricToLngLat(lngLatToMetric(ll));
    expect(Math.abs(back[0] - ll[0])).toBeLessThan(1e-7);
    expect(Math.abs(back[1] - ll[1])).toBeLessThan(1e-7);
  });
  it('gives metres: 0.001 deg of longitude is about 111 m at this latitude', () => {
    const a = lngLatToMetric([100.5, 13.75]);
    const b = lngLatToMetric([100.501, 13.75]);
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    expect(d).toBeGreaterThan(105);
    expect(d).toBeLessThan(115);
  });
});
