// Checklist Rule tooltip lookup against the production rules file (FR5).
import { describe, it, expect } from 'vitest';
import { ruleSource, NOT_VERIFIED, type Ver } from '../src/rule-source';
import rules from '../src/rules/bkk-residential-condo.json';

const VER = (rules as unknown as { verification: Record<string, Ver> }).verification;

describe('ruleSource (production rules file)', () => {
  it('FAR returns the verified clause', () => {
    expect(ruleSource('far', VER)).toContain(VER.far.clause!);
    expect(ruleSource('far', VER)).toContain('(verified)');
  });

  it('open space ratio returns the verified clause', () => {
    expect(ruleSource('osr', VER)).toContain(VER.osr.clause!);
  });

  it('unmapped rule returns the unverified message', () => {
    expect(ruleSource('no-such-rule', VER)).toBe('Not yet verified against a clause.');
    expect(ruleSource('open-space-share', VER)).toBe(NOT_VERIFIED);
  });
});
