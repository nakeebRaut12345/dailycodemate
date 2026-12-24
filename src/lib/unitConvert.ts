export const unitCategories = [
  'Length',
  'Mass',
  'Temperature',
  'Volume',
  'Area',
  'Speed',
  'Time',
  'Data',
] as const

export type UnitCategory = (typeof unitCategories)[number]

export type UnitOption = {
  id: string
  label: string
}

const lengthUnits: UnitOption[] = [
  { id: 'mm', label: 'Millimeter (mm)' },
  { id: 'cm', label: 'Centimeter (cm)' },
  { id: 'm', label: 'Meter (m)' },
  { id: 'km', label: 'Kilometer (km)' },
  { id: 'in', label: 'Inch (in)' },
  { id: 'ft', label: 'Foot (ft)' },
  { id: 'yd', label: 'Yard (yd)' },
  { id: 'mi', label: 'Mile (mi)' },
]

const massUnits: UnitOption[] = [
  { id: 'mg', label: 'Milligram (mg)' },
  { id: 'g', label: 'Gram (g)' },
  { id: 'kg', label: 'Kilogram (kg)' },
  { id: 't', label: 'Tonne (t)' },
  { id: 'oz', label: 'Ounce (oz)' },
  { id: 'lb', label: 'Pound (lb)' },
]

const temperatureUnits: UnitOption[] = [
  { id: 'c', label: 'Celsius (°C)' },
  { id: 'f', label: 'Fahrenheit (°F)' },
  { id: 'k', label: 'Kelvin (K)' },
]

const volumeUnits: UnitOption[] = [
  { id: 'ml', label: 'Milliliter (ml)' },
  { id: 'l', label: 'Liter (L)' },
  { id: 'tsp', label: 'Teaspoon (tsp)' },
  { id: 'tbsp', label: 'Tablespoon (tbsp)' },
  { id: 'cup', label: 'Cup (US)' },
  { id: 'pt', label: 'Pint (US)' },
  { id: 'qt', label: 'Quart (US)' },
  { id: 'gal', label: 'Gallon (US)' },
]

const areaUnits: UnitOption[] = [
  { id: 'mm2', label: 'Square millimeter (mm²)' },
  { id: 'cm2', label: 'Square centimeter (cm²)' },
  { id: 'm2', label: 'Square meter (m²)' },
  { id: 'km2', label: 'Square kilometer (km²)' },
  { id: 'in2', label: 'Square inch (in²)' },
  { id: 'ft2', label: 'Square foot (ft²)' },
  { id: 'acre', label: 'Acre' },
  { id: 'ha', label: 'Hectare (ha)' },
]

const speedUnits: UnitOption[] = [
  { id: 'mps', label: 'Meter/second (m/s)' },
  { id: 'kmh', label: 'Kilometer/hour (km/h)' },
  { id: 'mph', label: 'Mile/hour (mph)' },
  { id: 'knot', label: 'Knot' },
]

const timeUnits: UnitOption[] = [
  { id: 'ms', label: 'Millisecond (ms)' },
  { id: 's', label: 'Second (s)' },
  { id: 'min', label: 'Minute (min)' },
  { id: 'h', label: 'Hour (h)' },
  { id: 'd', label: 'Day (d)' },
  { id: 'wk', label: 'Week (wk)' },
]

const dataUnits: UnitOption[] = [
  { id: 'bit', label: 'Bit' },
  { id: 'B', label: 'Byte (B)' },
  { id: 'KB', label: 'Kilobyte (KB)' },
  { id: 'MB', label: 'Megabyte (MB)' },
  { id: 'GB', label: 'Gigabyte (GB)' },
  { id: 'TB', label: 'Terabyte (TB)' },
]

const unitsByCategory: Record<UnitCategory, UnitOption[]> = {
  Length: lengthUnits,
  Mass: massUnits,
  Temperature: temperatureUnits,
  Volume: volumeUnits,
  Area: areaUnits,
  Speed: speedUnits,
  Time: timeUnits,
  Data: dataUnits,
}

const toBase: Record<Exclude<UnitCategory, 'Temperature'>, Record<string, number>> = {
  Length: {
    mm: 0.001,
    cm: 0.01,
    m: 1,
    km: 1000,
    in: 0.0254,
    ft: 0.3048,
    yd: 0.9144,
    mi: 1609.344,
  },
  Mass: {
    mg: 0.000001,
    g: 0.001,
    kg: 1,
    t: 1000,
    oz: 0.028349523125,
    lb: 0.45359237,
  },
  Volume: {
    ml: 0.001,
    l: 1,
    tsp: 0.00492892159375,
    tbsp: 0.01478676478125,
    cup: 0.2365882365,
    pt: 0.473176473,
    qt: 0.946352946,
    gal: 3.785411784,
  },
  Area: {
    mm2: 0.000001,
    cm2: 0.0001,
    m2: 1,
    km2: 1_000_000,
    in2: 0.00064516,
    ft2: 0.09290304,
    acre: 4046.8564224,
    ha: 10_000,
  },
  Speed: {
    mps: 1,
    kmh: 1 / 3.6,
    mph: 0.44704,
    knot: 0.514444,
  },
  Time: {
    ms: 0.001,
    s: 1,
    min: 60,
    h: 3600,
    d: 86400,
    wk: 604800,
  },
  Data: {
    bit: 1 / 8,
    B: 1,
    KB: 1024,
    MB: 1024 ** 2,
    GB: 1024 ** 3,
    TB: 1024 ** 4,
  },
}

export const defaultUnits: Record<UnitCategory, { from: string; to: string }> = {
  Length: { from: 'cm', to: 'in' },
  Mass: { from: 'kg', to: 'lb' },
  Temperature: { from: 'c', to: 'f' },
  Volume: { from: 'l', to: 'gal' },
  Area: { from: 'm2', to: 'ft2' },
  Speed: { from: 'kmh', to: 'mph' },
  Time: { from: 'min', to: 'h' },
  Data: { from: 'MB', to: 'GB' },
}

export function unitsFor(category: UnitCategory): UnitOption[] {
  return unitsByCategory[category]
}

function toCelsius(value: number, unit: string): number {
  if (unit === 'c') return value
  if (unit === 'f') return ((value - 32) * 5) / 9
  return value - 273.15
}

function fromCelsius(value: number, unit: string): number {
  if (unit === 'c') return value
  if (unit === 'f') return (value * 9) / 5 + 32
  return value + 273.15
}

export function convertUnits(category: UnitCategory, from: string, to: string, value: number): number {
  if (category === 'Temperature') return fromCelsius(toCelsius(value, from), to)
  const factors = toBase[category]
  const fromFactor = factors[from]
  const toFactor = factors[to]
  if (fromFactor === undefined || toFactor === undefined) {
    throw new Error('Unknown unit')
  }
  return (value * fromFactor) / toFactor
}

export function formatUnitValue(value: number): string {
  if (!Number.isFinite(value)) return ''
  const abs = Math.abs(value)
  if (abs !== 0 && (abs >= 1e9 || abs < 1e-6)) return value.toExponential(6).replace(/\.?0+e/, 'e')
  return Number(value.toPrecision(10)).toString()
}
