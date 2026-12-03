// Checklist ruleId -> verification key in the rules file, with a one-line English summary.
// Kept out of the rules file; main.ts uses ruleSource() for the Rule cell tooltip.
export type Ver = { status: string; clause?: string };

export const RULE_SOURCE: Record<string, { key: string; summary: string }> = {
  far: { key: 'far', summary: 'Total floor area may not exceed plot area times the FAR.' },
  osr: { key: 'osr', summary: 'A share of total floor area must be kept as open space.' },
  'open-space-share': { key: 'openSpaceMinShare', summary: 'Residential open-space share is a placeholder, not yet confirmed.' },
  height: { key: 'roadPlane.slope', summary: 'Height is capped by a road-plane slope from the opposite road boundary.' },
  'size-class': { key: 'sizeClasses.large', summary: 'Larger plots need a road at least 10 m wide.' },
};

export const NOT_VERIFIED = 'Not yet verified against a clause.';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Returns tooltip text. A clause is shown only when its status is 'verified'.
export function ruleSource(ruleId: string, ver: Record<string, Ver>): string {
  const m = RULE_SOURCE[ruleId];
  if (!m) return NOT_VERIFIED;
  const v = ver[m.key];
  if (!v || v.status !== 'verified' || !v.clause) return NOT_VERIFIED;
  return esc(`${v.clause} (verified): ${m.summary}`);
}
