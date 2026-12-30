import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Clock } from "lucide-react-native";

interface TimeFieldProps {
  label?: string;
  value: string; // "HH:mm"
  onChange: (value: string) => void;
}

function timeToDate(value: string): Date {
  const [h, m] = value.split(":").map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

function dateToTime(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function TimeField({ label, value, onChange }: TimeFieldProps) {
  const [open, setOpen] = useState(false);

  function handleChange(event: DateTimePickerEvent, picked: Date | undefined) {
    setOpen(false);
    if (event.type === "dismissed" || !picked) return;
    onChange(dateToTime(picked));
  }

  return (
    <View>
      {label && <Text className="mb-1 text-sm font-medium text-soliflex-gray-700">{label}</Text>}
      <Pressable onPress={() => setOpen(true)} className="flex-row items-center justify-between rounded-lg border border-soliflex-gray-200 px-3 py-3">
        <Text className="text-sm text-soliflex-ink">{value}</Text>
        <Clock color="#9A9DA6" size={18} />
      </Pressable>
      {open && <DateTimePicker value={timeToDate(value)} mode="time" is24Hour onChange={handleChange} />}
    </View>
  );
}
