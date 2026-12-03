// Production band boundaries: 9 m is low (MR55 ข้อ ๕๐, '>'), 23 m is highrise (MR33 ข้อ ๑, '>=').
import { describe, it, expect } from 'vitest';
import { tierOfHeight, type RulesFile } from '../src/compute/rules';
import prod from '../src/rules/bkk-residential-condo.json';

const P = prod as unknown as RulesFile;

describe('production band thresholds', () => {
  it("mid threshold is '>' and highrise threshold is '>='", () => {
    expect(P.bands.midInclusive).toBe('>');
    expect(P.bands.highriseInclusive).toBe('>=');
  });

  it('at exactly 9.0 m the tier is low (mid starts above 9)', () => {
    expect(tierOfHeight(9.0, P)).toBe('low');
    expect(tierOfHeight(9.01, P)).toBe('mid');
  });

  it('at exactly 23.0 m the tier is highrise', () => {
    expect(tierOfHeight(23.0, P)).toBe('highrise');
    expect(tierOfHeight(22.99, P)).toBe('mid');
  });
});
