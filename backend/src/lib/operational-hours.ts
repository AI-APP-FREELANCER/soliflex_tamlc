import { OperationalSchedule } from "@prisma/client";

export interface AssetSchedule {
  operationalSchedule: OperationalSchedule;
  operationalHoursPerDay: number | null;
  operationalDaysPerWeek: number | null;
}

/**
 * Fraction of full 24x7 calendar time this asset is actually required to run.
 * 1 for ALWAYS (and as a safe fallback if CUSTOM is missing its numbers).
 */
export function scheduleRatio(asset: AssetSchedule): number {
  if (asset.operationalSchedule === "CUSTOM" && asset.operationalHoursPerDay != null && asset.operationalDaysPerWeek != null) {
    return (asset.operationalHoursPerDay / 24) * (asset.operationalDaysPerWeek / 7);
  }
  return 1;
}

export function scheduleLabel(asset: AssetSchedule): string {
  if (asset.operationalSchedule === "CUSTOM" && asset.operationalHoursPerDay != null && asset.operationalDaysPerWeek != null) {
    return `${asset.operationalHoursPerDay}h/day × ${asset.operationalDaysPerWeek}d/week`;
  }
  return "24 × 7";
}
