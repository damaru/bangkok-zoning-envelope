// High-rise access test (MR33 ข้อ ๒): plot side >= minFrontage on a public road with ROW >= minRoadWidth
// (>= minRoadWidthOver30000 when the plot is above plotAreaThreshold). Unverified in the rules file.
// frontage = summed length of the ticked public road edges; W is the single road width the user entered and
// applies to every ticked road edge.
import type { RulesFile } from './rules';

export interface HighRiseAccess {
  frontage: number;
  width: number;
  plotArea: number;
  minFrontage: number;
  minWidth: number;
  ok: boolean;
}

export function highRiseAccess(frontage: number, W: number, plotArea: number, r: RulesFile): HighRiseAccess | null {
  const a = r.highRiseAccess;
  if (!a) return null;
  const minWidth = plotArea > a.plotAreaThreshold ? a.minRoadWidthOver30000 : a.minRoadWidth;
  const ok = frontage >= a.minFrontage - 1e-9 && W >= minWidth;
  return { frontage, width: W, plotArea, minFrontage: a.minFrontage, minWidth, ok };
}
