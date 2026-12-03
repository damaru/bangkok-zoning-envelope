// Checklist rows per design (plan req 23). Mock rules are unverified, so rows show 'unverified'
// and the numbers say whether the mock value would pass or fail.
import type { ChecklistRow, Design } from './types';
import type { RulesFile } from './rules';
import { maxGfaFar, openSpace } from './far_osr';
import { openSpaceBasisFor } from './rules';

export function designChecklist(d: Design, plotArea: number, heightCap: number | null, sizeClass: string | null, r: RulesFile): ChecklistRow[] {
  const rows: ChecklistRow[] = [];
  const gfa = d.totalGfa;
  const far = maxGfaFar(plotArea, r);
  const os = openSpace(plotArea, d.groundFootprint);
  const osNeed = r.osr * gfa;
  const basis = openSpaceBasisFor(d.band, r);
  const largest = basis === 'plot' ? plotArea : Math.max(...d.perFloorArea);
  const shareNeed = r.openSpaceMinShare * largest;
  const h = d.floors * d.floorHeight;
  const word = (ok: boolean) => (ok ? 'would pass' : 'would fail');
  const base = { baseline: 'property_line' as const, sourceId: 'MOCK' };

  rows.push({ ruleId: 'far', label: 'FAR (GFA limit)', result: 'unverified',
    numbers: `GFA ${gfa.toFixed(0)} m2 vs ${far.toFixed(0)} m2 (${r.far} x plot) — ${word(gfa <= far)}`, ...base });
  rows.push({ ruleId: 'osr', label: 'Open space ratio', result: 'unverified',
    numbers: `open space ${os.toFixed(0)} m2 vs ${osNeed.toFixed(0)} m2 (${r.osr} x GFA) — ${word(os >= osNeed)}`, ...base });
  const basisTxt = basis === 'plot' ? 'plot' : 'largest floor';
  rows.push({ ruleId: 'open-space-share', label: 'Minimum open-space share', result: 'unverified',
    numbers: `open space ${os.toFixed(0)} m2 vs ${shareNeed.toFixed(0)} m2 (${r.openSpaceMinShare} x ${basisTxt}) — ${word(os >= shareNeed)}`, ...base });
  rows.push({ ruleId: 'height', label: 'Height cap (road plane)', result: 'unverified',
    numbers: heightCap === null ? 'no cap' : `height ${h.toFixed(1)} m vs cap ${heightCap.toFixed(1)} m — ${word(h <= heightCap)}`, ...base });
  rows.push({ ruleId: 'size-class', label: 'Size class from road width', result: 'unverified',
    numbers: `class ${sizeClass ?? 'none'}`, ...base });
  return rows;
}
