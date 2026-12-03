// R1: high-rise road setback >= MR33 ข้อ ๔ 6 m. R2: no openings extra on top of MR55 ข้อ ๕๐. ย.4 fixture.
import { describe, it, expect } from 'vitest';
import { setbackFor } from '../src/compute/setbacks';
import rules from './fixtures/rules-y4.json';
import type { RulesFile } from '../src/compute/rules';

const R = rules as unknown as RulesFile;

describe('R1 high-rise road setback', () => {
  it.each([8, 10, 12])('W = %d gives at least 6 m', (W) => {
    expect(setbackFor('road', 'highrise', false, R, W)).toBeGreaterThanOrEqual(6);
    expect(setbackFor('road', 'highrise', true, R, W)).toBeGreaterThanOrEqual(6);
  });

  it('low and mid road setbacks still follow MR55 ข้อ ๔๑', () => {
    expect(setbackFor('road', 'mid', false, R, 12)).toBeCloseTo(1.2, 10);
  });
});

describe('R2 openings do not add an extra', () => {
  it('openingsExtra is zero in the ย.4 fixture', () => {
    expect(R.openingsExtra).toBe(0);
  });

  it('low and mid side setbacks have no openings extra', () => {
    expect(setbackFor('side', 'low', true, R, 12)).toBe(R.setbackBase.side.low);
    expect(setbackFor('side', 'mid', true, R, 12)).toBe(R.setbackBase.side.mid);
  });

  it.each(['low', 'mid', 'highrise'] as const)('side %s: openings true and false match', (t) => {
    expect(setbackFor('side', t, true, R, 12)).toBe(setbackFor('side', t, false, R, 12));
  });
});
