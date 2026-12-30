import type { OperationalSchedule } from "../../lib/types";
import { DAY_LABELS } from "../../lib/operationalSchedule";

interface Props {
  schedule: OperationalSchedule;
  days: number[];
  startTime: string;
  endTime: string;
  onScheduleChange: (value: OperationalSchedule) => void;
  onDaysChange: (value: number[]) => void;
  onStartTimeChange: (value: string) => void;
  onEndTimeChange: (value: string) => void;
}

/** When this machine is actually required to run - feeds MTBF/downtime/availability in Reports (downtime outside this window doesn't count). */
export function OperationalScheduleField({ schedule, days, startTime, endTime, onScheduleChange, onDaysChange, onStartTimeChange, onEndTimeChange }: Props) {
  function toggleDay(day: number) {
    onDaysChange(days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b));
  }

  return (
    <div>
      <label className="mb-1 block text-xs text-soliflex-gray-500">Operational schedule</label>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onScheduleChange("ALWAYS")}
          className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium ${
            schedule === "ALWAYS" ? "border-soliflex-orange-500 bg-soliflex-orange-50 text-soliflex-orange-700" : "border-soliflex-gray-200 text-soliflex-gray-600"
          }`}
        >
          Operates 24 × 7
        </button>
        <button
          type="button"
          onClick={() => onScheduleChange("CUSTOM")}
          className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium ${
            schedule === "CUSTOM" ? "border-soliflex-orange-500 bg-soliflex-orange-50 text-soliflex-orange-700" : "border-soliflex-gray-200 text-soliflex-gray-600"
          }`}
        >
          Custom schedule
        </button>
      </div>
      {schedule === "CUSTOM" && (
        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap gap-1">
            {DAY_LABELS.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => toggleDay(idx)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  days.includes(idx) ? "border-soliflex-orange-500 bg-soliflex-orange-50 text-soliflex-orange-700" : "border-soliflex-gray-200 text-soliflex-gray-600"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-soliflex-gray-500">Start time</label>
              <input type="time" value={startTime} onChange={(e) => onStartTimeChange(e.target.value)} className="w-full rounded-lg border border-soliflex-gray-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-soliflex-gray-500">End time</label>
              <input type="time" value={endTime} onChange={(e) => onEndTimeChange(e.target.value)} className="w-full rounded-lg border border-soliflex-gray-200 px-3 py-2 text-sm" />
            </div>
          </div>
          <p className="text-xs text-soliflex-gray-400">
            Downtime outside these days/hours won't count toward MTBF or availability. An end time before the start time means the shift runs past midnight.
          </p>
        </div>
      )}
    </div>
  );
}
