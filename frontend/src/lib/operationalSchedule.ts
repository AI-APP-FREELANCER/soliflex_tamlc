import type { OperationalSchedule } from "./types";

export interface AssetSchedule {
  operationalSchedule: OperationalSchedule;
  operationalHoursPerDay: number | null;
  operationalDaysPerWeek: number | null;
}

/** Mirrors backend/src/lib/operational-hours.ts's scheduleLabel. */
export function formatOperationalSchedule(asset: AssetSchedule): string {
  if (asset.operationalSchedule === "CUSTOM" && asset.operationalHoursPerDay != null && asset.operationalDaysPerWeek != null) {
    return `${asset.operationalHoursPerDay}h/day × ${asset.operationalDaysPerWeek}d/week`;
  }
  return "24 × 7";
}
