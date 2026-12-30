import type { OperationalSchedule } from "../../lib/types";

interface Props {
  schedule: OperationalSchedule;
  hoursPerDay: string;
  daysPerWeek: string;
  onScheduleChange: (value: OperationalSchedule) => void;
  onHoursChange: (value: string) => void;
  onDaysChange: (value: string) => void;
}

/** How many hours this machine is actually required to run - feeds MTBF/downtime/availability in Reports. */
export function OperationalScheduleField({ schedule, hoursPerDay, daysPerWeek, onScheduleChange, onHoursChange, onDaysChange }: Props) {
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
        <div className="mt-2 grid grid-cols-2 gap-3">
          <div>
            <input
              type="number"
              min={0.1}
              max={24}
              step={0.5}
              placeholder="Hours per day"
              value={hoursPerDay}
              onChange={(e) => onHoursChange(e.target.value)}
              className="w-full rounded-lg border border-soliflex-gray-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <input
              type="number"
              min={0.1}
              max={7}
              step={0.5}
              placeholder="Days per week"
              value={daysPerWeek}
              onChange={(e) => onDaysChange(e.target.value)}
              className="w-full rounded-lg border border-soliflex-gray-200 px-3 py-2 text-sm"
            />
          </div>
          <p className="col-span-2 text-xs text-soliflex-gray-400">Used to calculate MTBF and availability against the hours this machine is actually needed, not a full 24×7 week.</p>
        </div>
      )}
    </div>
  );
}
