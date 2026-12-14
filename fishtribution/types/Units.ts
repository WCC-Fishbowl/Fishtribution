export const LengthUnits = ['cm', 'in'] as const
export const WeightUnits = ['kg', 'lb'] as const
export type WeightUnit = (typeof WeightUnits)[number]
export type LengthUnit = (typeof LengthUnits)[number]

const perMetric: Record<LengthUnit | WeightUnit, number> = {
  cm: 1,
  in: 1 / 2.54,
  kg: 1,
  lb: 2.20462,
};

export function isLengthUnit(v: unknown): v is LengthUnit {
  return (LengthUnits as readonly unknown[]).includes(v);
}

export function isWeightUnit(v: unknown): v is WeightUnit {
    return (WeightUnits as readonly unknown[]).includes(v);
}

export function fromMetric(value: number, unit: LengthUnit | WeightUnit): number {

    return value * perMetric[unit];
}

export function toMetric(value: number, unit: LengthUnit | WeightUnit): number {
    return value / perMetric[unit];
}

export interface UnitSettings {
    len: LengthUnit
    weight: WeightUnit
}