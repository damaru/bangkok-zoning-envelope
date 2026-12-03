// E3: tower-on-podium is shown only when it has floors above the podium; otherwise a note explains the slab-only result.
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import rules from './fixtures/rules-y4.json';
import type { RulesFile } from '../src/compute/rules';
import type { Design, Input } from '../src/compute/types';

const R = rules as unknown as RulesFile;

function plotInput(w: number, d: number, extra: Partial<Input> = {}): Input {
  return {
    plot: [[0, 0], [w, 0], [w, d], [0, d]],
    edges: [
      { id: 'r', class: 'road', openings: true },
      { id: 's1', class: 'side', openings: true },
      { id: 'b', class: 'rear', openings: true },
      { id: 's2', class: 'side', openings: true },
    ],
    roadWidth: { value: 10, source: 'user' },
    buildingType: 'condo',
    toggles: {},
    ...extra,
  };
}

const byId = (ds: Design[], id: string) => ds.find((x) => x.id === id);
const towerNote = `Tower-on-podium needs more than ${R.podiumFloors} floors to differ from the slab at this height; shown slab only.`;

describe('tower-on-podium distinctness (E3)', () => {
  it('low height cap: no tower design, and the note is in notes', () => {
    const res = compute(plotInput(40, 40, { maxFloors: 2 }), R);
    expect(byId(res.designs, 'tower-on-podium')).toBeUndefined();
    expect(byId(res.designs, 'slab-midrise')).toBeDefined();
    expect(res.notes).toContain(towerNote);
  });

  it('cap above podiumFloors: both designs exist and differ in totalGfa or groundFootprint', () => {
    const res = compute(plotInput(14, 80, { maxFloors: 4 }), R);
    const slab = byId(res.designs, 'slab-midrise');
    const tower = byId(res.designs, 'tower-on-podium');
    expect(slab).toBeDefined();
    expect(tower).toBeDefined();
    expect(tower!.floors).toBeGreaterThan(R.podiumFloors);
    const differs = slab!.totalGfa !== tower!.totalGfa || slab!.groundFootprint !== tower!.groundFootprint;
    expect(differs).toBe(true);
    expect(res.notes).not.toContain(towerNote);
  });
});
