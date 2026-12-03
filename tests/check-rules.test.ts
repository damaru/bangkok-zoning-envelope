// checkRules(): plan req 4 rule-file validation. Real rules file must pass; broken object must fail with messages.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { checkRules } from '../scripts/check-rules';

const good = JSON.parse(readFileSync('src/rules/bkk-residential-condo.json', 'utf8'));

describe('checkRules', () => {
  it('passes the real bkk-residential-condo rules file', () => {
    expect(checkRules(good)).toEqual([]);
  });

  it('passes the mock and y4 fixture rules files', () => {
    for (const f of ['tests/fixtures/rules-mock.json', 'tests/fixtures/rules-y4.json']) {
      expect(checkRules(JSON.parse(readFileSync(f, 'utf8'))), f).toEqual([]);
    }
  });

  it('reports a broken object with messages', () => {
    const bad = structuredClone(good);
    bad.roadSetbackMr55.over20M = 'two';
    bad.setbackBase.side.mid = null;
    bad.baseline.road = 'centre';
    delete bad.baseline.rear;
    bad.sizeClasses = [{ id: '', minRoadWidth: 0 }, { id: 'x', minRoadWidth: 1, maxGfa: -5 }];
    bad.verification.far = { status: 'verified' };
    const probs = checkRules(bad);
    expect(probs.some((p) => p.includes('roadSetbackMr55.over20M'))).toBe(true);
    expect(probs.some((p) => p.includes('setbackBase.side.mid'))).toBe(true);
    expect(probs.some((p) => p.includes('baseline.road'))).toBe(true);
    expect(probs.some((p) => p.includes('baseline.rear'))).toBe(true);
    expect(probs.some((p) => p.includes('sizeClasses[0].id'))).toBe(true);
    expect(probs.some((p) => p.includes('sizeClasses[1].maxGfa'))).toBe(true);
    expect(probs.some((p) => p.includes('verification.far'))).toBe(true);
  });

  it('requires the verification block', () => {
    const bad = structuredClone(good);
    delete bad.verification;
    expect(checkRules(bad).some((p) => p.includes('verification'))).toBe(true);
  });

  it('fails a rules file with no baseline object', () => {
    const bad = structuredClone(good);
    delete bad.baseline;
    const probs = checkRules(bad);
    expect(probs.some((p) => p.includes('baseline: required'))).toBe(true);
    expect(probs.some((p) => p.includes('baseline.waterway'))).toBe(true);
  });

  it('fails a numeric parameter with no verification entry', () => {
    const bad = structuredClone(good);
    delete bad.verification.osr;
    expect(checkRules(bad).some((p) => p.includes('verification.osr: entry required'))).toBe(true);
  });

  it('fails a verification entry with an invalid status', () => {
    const bad = structuredClone(good);
    bad.verification.floorHeight = { status: 'maybe', note: 'x' };
    expect(checkRules(bad).some((p) => p.includes('verification.floorHeight: status'))).toBe(true);
  });

  it('fails a verified entry with an empty clause', () => {
    const bad = structuredClone(good);
    bad.verification.far = { status: 'verified', clause: '  ' };
    expect(checkRules(bad).some((p) => p.includes('verification.far: verified parameter needs a clause'))).toBe(true);
  });
});
