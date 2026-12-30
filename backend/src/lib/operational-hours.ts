import { OperationalSchedule } from "@prisma/client";

export interface AssetSchedule {
  operationalSchedule: OperationalSchedule;
  operationalDays: number[]; // 0=Sun..6=Sat, IST wall-clock
  operationalStartTime: string | null; // "HH:mm", IST wall-clock
  operationalEndTime: string | null; // "HH:mm"; <= start means the shift wraps past midnight
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function hasValidSchedule(asset: AssetSchedule): boolean {
  return asset.operationalSchedule === "CUSTOM" && !!asset.operationalStartTime && !!asset.operationalEndTime && asset.operationalDays.length > 0;
}

function minutesSinceMidnight(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function istMidnightUtc(y: number, m: number, d: number): Date {
  return new Date(Date.UTC(y, m, d, 0, 0, 0) - IST_OFFSET_MS);
}

/**
 * Milliseconds of [rangeStart, rangeEnd) that fall inside this asset's
 * scheduled operational window (IST wall-clock days/hours) - used so that
 * downtime/MTBF/availability only count hours the machine was actually
 * needed to run, not time it was intentionally shut down.
 *
 * For ALWAYS (or a CUSTOM asset still missing its schedule), the entire
 * range counts - a safe fallback matching the pre-feature 24x7 behavior.
 */
export function operationalMsInRange(asset: AssetSchedule, rangeStart: Date, rangeEnd: Date): number {
  if (rangeEnd <= rangeStart) return 0;
  if (!hasValidSchedule(asset)) {
    return rangeEnd.getTime() - rangeStart.getTime();
  }

  const startMin = minutesSinceMidnight(asset.operationalStartTime!);
  const endMin = minutesSinceMidnight(asset.operationalEndTime!);
  const overnight = endMin <= startMin;
  const days = new Set(asset.operationalDays);
  const dayMs = 86_400_000;

  // Walk IST calendar days covering the range, one day before rangeStart (to
  // catch an overnight window that started the previous day) through the day
  // containing rangeEnd.
  const startIst = new Date(rangeStart.getTime() + IST_OFFSET_MS);
  const y = startIst.getUTCFullYear();
  const m = startIst.getUTCMonth();
  let d = startIst.getUTCDate() - 1;

  let total = 0;
  while (true) {
    const dayStartUtc = istMidnightUtc(y, m, d);
    if (dayStartUtc.getTime() > rangeEnd.getTime()) break;

    const weekday = new Date(dayStartUtc.getTime() + IST_OFFSET_MS).getUTCDay();
    if (days.has(weekday)) {
      const winStart = dayStartUtc.getTime() + startMin * 60_000;
      const winEnd = dayStartUtc.getTime() + endMin * 60_000 + (overnight ? dayMs : 0);
      const overlapStart = Math.max(winStart, rangeStart.getTime());
      const overlapEnd = Math.min(winEnd, rangeEnd.getTime());
      if (overlapEnd > overlapStart) total += overlapEnd - overlapStart;
    }
    d += 1;
  }
  return total;
}

/** e.g. "09:00-18:00 (Mon, Tue, Wed, Thu, Fri)" or "24 × 7". */
export function scheduleLabel(asset: AssetSchedule): string {
  if (hasValidSchedule(asset)) {
    const days = [...asset.operationalDays].sort((a, b) => a - b).map((n) => DAY_LABELS[n]);
    return `${asset.operationalStartTime}-${asset.operationalEndTime} (${days.join(", ")})`;
  }
  return "24 × 7";
}
