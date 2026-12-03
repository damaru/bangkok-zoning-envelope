// Build-time check (plan req 4): every rule parameter has source and status; bands have bandScope and inclusivity.
import { readFileSync } from 'node:fs';

const file = process.argv[2] ?? 'src/rules/mock-assumed.json';
const r = JSON.parse(readFileSync(file, 'utf8'));
const problems: string[] = [];

const need = (cond: boolean, msg: string) => { if (!cond) problems.push(msg); };
need(typeof r.source === 'string' && r.source.length > 0, 'top level: missing source');
need(r.status === 'verified' || r.status === 'unverified', 'top level: status must be verified|unverified');
need(['>=', '>'].includes(r.bands?.inclusive), 'bands: inclusive must be ">=" or ">"');
need(['building', 'part'].includes(r.bands?.bandScope), 'bands: bandScope must be building|part');
need(typeof r.bands?.mid === 'number' && typeof r.bands?.highrise === 'number', 'bands: mid and highrise thresholds required');

if (problems.length) {
  console.error(`check-rules: ${problems.length} problem(s) in ${file}`);
  for (const p of problems) console.error(' - ' + p);
  process.exit(1);
}
console.log(`check-rules: ${file} OK (status: ${r.status})`);
