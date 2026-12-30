import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "@/components/Modal";
import { TextField } from "@/components/TextField";
import { CategoryField } from "@/components/CategoryField";
import { SelectField } from "@/components/SelectField";
import { DateField } from "@/components/DateField";
import { TimeField } from "@/components/TimeField";
import { Button } from "@/components/Button";
import { useAssetCategories, useAssetMutations } from "@/features/assets/hooks";
import { fetchPlants } from "@/api/plants";

const DEFAULT_SUGGESTIONS = ["PRODUCTION_MACHINE", "PLANT_EQUIPMENT", "PERIPHERAL_ATTACHMENT", "PHYSICAL_TOOL"];
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface CreateMaintenanceAssetModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated?: (id: string) => void;
}

export function CreateMaintenanceAssetModal({ visible, onClose, onCreated }: CreateMaintenanceAssetModalProps) {
  const { data: existingCategories } = useAssetCategories("maintenance");
  const { createMaintenance } = useAssetMutations();
  const { data: plants = [] } = useQuery({ queryKey: ["plants"], queryFn: fetchPlants, enabled: visible });
  const plantOptions = [{ value: "", label: "Plant location (optional)" }, ...plants.map((p) => ({ value: p.name, label: p.name }))];

  const [name, setName] = useState("");
  const [category, setCategory] = useState("PRODUCTION_MACHINE");
  const [model, setModel] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [plantLocation, setPlantLocation] = useState("");
  const [powerCapacity, setPowerCapacity] = useState("");
  const [specifications, setSpecifications] = useState("");
  const [purchaseDate, setPurchaseDate] = useState<Date | undefined>();
  const [warrantyStartDate, setWarrantyStartDate] = useState<Date | undefined>();
  const [warrantyEndDate, setWarrantyEndDate] = useState<Date | undefined>();
  const [operationalSchedule, setOperationalSchedule] = useState<"ALWAYS" | "CUSTOM">("ALWAYS");
  const [operationalDays, setOperationalDays] = useState<number[]>([]);
  const [operationalStartTime, setOperationalStartTime] = useState("09:00");
  const [operationalEndTime, setOperationalEndTime] = useState("18:00");

  function toggleDay(day: number) {
    setOperationalDays((days) => (days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b)));
  }

  function reset() {
    setName("");
    setCategory("PRODUCTION_MACHINE");
    setModel("");
    setManufacturer("");
    setPlantLocation("");
    setPowerCapacity("");
    setSpecifications("");
    setPurchaseDate(undefined);
    setWarrantyStartDate(undefined);
    setWarrantyEndDate(undefined);
    setOperationalSchedule("ALWAYS");
    setOperationalDays([]);
    setOperationalStartTime("09:00");
    setOperationalEndTime("18:00");
  }

  function handleSubmit() {
    createMaintenance.mutate(
      {
        name: name.trim(),
        category,
        model: model.trim() || undefined,
        manufacturer: manufacturer.trim() || undefined,
        plantLocation: plantLocation.trim() || undefined,
        powerCapacity: powerCapacity.trim() || undefined,
        specifications: specifications.trim() || undefined,
        purchaseDate: purchaseDate?.toISOString(),
        warrantyStartDate: warrantyStartDate?.toISOString(),
        warrantyEndDate: warrantyEndDate?.toISOString(),
        operationalSchedule,
        operationalDays: operationalSchedule === "CUSTOM" ? operationalDays : undefined,
        operationalStartTime: operationalSchedule === "CUSTOM" ? operationalStartTime : undefined,
        operationalEndTime: operationalSchedule === "CUSTOM" ? operationalEndTime : undefined,
      },
      {
        onSuccess: (asset) => {
          reset();
          onClose();
          onCreated?.(asset.id);
        },
      }
    );
  }

  return (
    <Modal visible={visible} title="Add maintenance asset" onClose={onClose}>
      <View className="gap-4 pb-4">
        <TextField label="Name" value={name} onChangeText={setName} placeholder="e.g. CNC Lathe #3" />
        <CategoryField value={category} onChange={setCategory} suggestions={[...DEFAULT_SUGGESTIONS, ...(existingCategories ?? [])]} />
        <TextField label="Model (optional)" value={model} onChangeText={setModel} />
        <TextField label="Manufacturer (optional)" value={manufacturer} onChangeText={setManufacturer} />
        <SelectField label="Plant location (optional)" value={plantLocation} options={plantOptions} onChange={setPlantLocation} />
        <TextField label="Power capacity (optional)" value={powerCapacity} onChangeText={setPowerCapacity} placeholder="e.g. 15 kW" />
        <TextField
          label="Specifications (optional)"
          value={specifications}
          onChangeText={setSpecifications}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          style={{ minHeight: 72 }}
        />
        <DateField label="Purchase date (optional)" value={purchaseDate} onChange={setPurchaseDate} />
        <DateField label="Warranty start (optional)" value={warrantyStartDate} onChange={setWarrantyStartDate} />
        <DateField label="Warranty end (optional)" value={warrantyEndDate} onChange={setWarrantyEndDate} />
        <SelectField
          label="Operational schedule"
          value={operationalSchedule}
          options={[
            { value: "ALWAYS", label: "Operates 24 × 7" },
            { value: "CUSTOM", label: "Custom schedule" },
          ]}
          onChange={setOperationalSchedule}
        />
        {operationalSchedule === "CUSTOM" && (
          <View className="gap-3">
            <View className="flex-row flex-wrap gap-1">
              {DAY_LABELS.map((label, idx) => (
                <Pressable
                  key={label}
                  onPress={() => toggleDay(idx)}
                  className={`rounded-lg border px-2.5 py-1.5 ${operationalDays.includes(idx) ? "border-soliflex-orange-500 bg-soliflex-orange-50" : "border-soliflex-gray-200"}`}
                >
                  <Text className={`text-xs font-medium ${operationalDays.includes(idx) ? "text-soliflex-orange-700" : "text-soliflex-gray-600"}`}>{label}</Text>
                </Pressable>
              ))}
            </View>
            <View className="flex-row gap-3">
              <View className="flex-1">
                <TimeField label="Start time" value={operationalStartTime} onChange={setOperationalStartTime} />
              </View>
              <View className="flex-1">
                <TimeField label="End time" value={operationalEndTime} onChange={setOperationalEndTime} />
              </View>
            </View>
            <Text className="text-xs text-soliflex-gray-400">Downtime outside these days/hours won&apos;t count toward MTBF or availability.</Text>
          </View>
        )}
        <Button
          title="Create"
          onPress={handleSubmit}
          disabled={!name.trim() || (operationalSchedule === "CUSTOM" && operationalDays.length === 0)}
          loading={createMaintenance.isPending}
        />
      </View>
    </Modal>
  );
}
