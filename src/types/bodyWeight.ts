export const measurementFields = [
  { key: "weight_kg", label: "Вес тела", unit: "кг" },
  { key: "chest_cm", label: "Грудь", unit: "см" },
  { key: "waist_cm", label: "Талия", unit: "см" },
  { key: "hips_cm", label: "Ягодицы", unit: "см" },
  { key: "biceps_cm", label: "Бицепс", unit: "см" },
  { key: "thigh_cm", label: "Бедро", unit: "см" },
  { key: "calf_cm", label: "Голень", unit: "см" },
] as const;
export type MeasurementKey = (typeof measurementFields)[number]["key"];
export type BodyWeightValues = Record<MeasurementKey, number | null>;
export type BodyWeightEntry = BodyWeightValues & { id: number; date: string };
