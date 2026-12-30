import type { OperationalSchedule } from "./types";

export interface AssetSchedule {
  operationalSchedule: OperationalSchedule;
  operationalDays: number[];
  operationalStartTime: string | null;
  operationalEndTime: string | null;
}

export const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Mirrors backend/src/lib/operational-hours.ts's scheduleLabel. */
export function formatOperationalSchedule(asset: AssetSchedule): string {
  if (asset.operationalSchedule === "CUSTOM" && asset.operationalStartTime && asset.operationalEndTime && asset.operationalDays.length > 0) {
    const days = [...asset.operationalDays].sort((a, b) => a - b).map((n) => DAY_LABELS[n]);
    return `${asset.operationalStartTime}-${asset.operationalEndTime} (${days.join(", ")})`;
  }
  return "24 × 7";
}
