// Build-time check (plan req 4): every rule parameter has source and status; bands have bandScope and inclusivity;
// setbacks are numeric; baseline is valid; sizeClasses are well-formed; verified parameters cite a clause.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);
const BASE_KEYS = ['road', 'side', 'rear', 'waterway'];
const BASE_VALUES = ['property_line', 'road_centreline'];
const NUM_PARAMS = ['far', 'osr', 'floorHeight', 'openingsExtra'];
const STATUS = ['verified', 'unverified'];

function numericLeaves(v: unknown, path: string, out: string[]): void {
  if (isObj(v)) {
    for (const k of Object.keys(v)) numericLeaves(v[k], `${path}.${k}`, out);
  } else if (!isNum(v)) {
    out.push(`${path}: must be a numeric value`);
  }
}

export function checkRules(r: any): string[] {
  const problems: string[] = [];
  const need = (cond: boolean, msg: string) => { if (!cond) problems.push(msg); };

  need(typeof r?.source === 'string' && r.source.length > 0, 'top level: missing source');
  need(r?.status === 'verified' || r?.status === 'unverified', 'top level: status must be verified|unverified');
  need(['>=', '>'].includes(r?.bands?.midInclusive), 'bands: midInclusive must be ">=" or ">"');
  need(['>=', '>'].includes(r?.bands?.highriseInclusive), 'bands: highriseInclusive must be ">=" or ">"');
  need(['building', 'part'].includes(r?.bands?.bandScope), 'bands: bandScope must be building|part');
  need(isNum(r?.bands?.mid) && isNum(r?.bands?.highrise), 'bands: mid and highrise thresholds required');

  if (r?.roadSetbackMr55 !== undefined) {
    need(isObj(r.roadSetbackMr55), 'roadSetbackMr55: must be an object');
    if (isObj(r.roadSetbackMr55)) {
      for (const k of Object.keys(r.roadSetbackMr55)) numericLeaves(r.roadSetbackMr55[k], `roadSetbackMr55.${k}`, problems);
      for (const k of ['under10CentreM', 'fractionOfWidth', 'over20M']) {
        need(isNum(r.roadSetbackMr55[k]), `roadSetbackMr55.${k}: must be a number`);
      }
    }
  }
  need(isObj(r?.setbackBase), 'setbackBase: must be an object');
  if (isObj(r?.setbackBase)) {
    for (const k of Object.keys(r.setbackBase)) numericLeaves(r.setbackBase[k], `setbackBase.${k}`, problems);
  }

  need(isObj(r?.baseline), 'baseline: required object');
  for (const k of BASE_KEYS) {
    need(isObj(r?.baseline) && BASE_VALUES.includes(r.baseline[k]), `baseline.${k}: must be property_line or road_centreline`);
  }

  if (r?.sizeClasses !== undefined) {
    need(Array.isArray(r.sizeClasses), 'sizeClasses: must be an array');
    (Array.isArray(r?.sizeClasses) ? r.sizeClasses : []).forEach((sc: any, i: number) => {
      const p = `sizeClasses[${i}]`;
      need(isObj(sc) && typeof sc.id === 'string' && sc.id.length > 0, `${p}.id: must be a non-empty string`);
      need(isObj(sc) && isNum(sc.minRoadWidth), `${p}.minRoadWidth: must be numeric`);
      if (isObj(sc) && sc.maxGfa !== undefined) {
        need(isNum(sc.maxGfa) && sc.maxGfa > 0, `${p}.maxGfa: must be a positive number when present`);
      }
    });
  }

  need(isObj(r?.verification), 'verification: block required');
  const ver = isObj(r?.verification) ? r.verification : {};
  for (const k of NUM_PARAMS) {
    if (isNum(r?.[k])) need(isObj(ver[k]), `verification.${k}: entry required for numeric parameter`);
  }
  for (const k of Object.keys(ver)) {
    const e = ver[k];
    need(isObj(e) && STATUS.includes(e.status), `verification.${k}: status must be verified|unverified`);
    if (isObj(e) && e.status === 'verified') {
      need(typeof e.clause === 'string' && e.clause.trim().length > 0, `verification.${k}: verified parameter needs a clause string`);
    }
  }

  return problems;
}

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const file = process.argv[2] ?? 'src/rules/bkk-residential-condo.json';
  const problems = checkRules(JSON.parse(readFileSync(file, 'utf8')));
  if (problems.length) {
    console.error(`check-rules: ${problems.length} problem(s) in ${file}`);
    for (const p of problems) console.error(' - ' + p);
    process.exit(1);
  }
  console.log(`check-rules: ${file} OK`);
}
