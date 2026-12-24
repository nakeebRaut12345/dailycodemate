import { useMemo, useState } from 'react'
import {
  convertUnits,
  defaultUnits,
  formatUnitValue,
  unitCategories,
  unitsFor,
  type UnitCategory,
} from '../lib/unitConvert'
import { actionsClass, buttonClass, fieldClass, inputClass, toolbarClass } from '../ui'

export function UnitConverter() {
  const [category, setCategory] = useState<UnitCategory>('Length')
  const [from, setFrom] = useState(defaultUnits.Length.from)
  const [to, setTo] = useState(defaultUnits.Length.to)
  const [value, setValue] = useState('1')

  const units = unitsFor(category)
  const parsed = Number(value)
  const valid = value.trim() !== '' && Number.isFinite(parsed)
  const result = useMemo(() => {
    if (!valid) return ''
    return formatUnitValue(convertUnits(category, from, to, parsed))
  }, [category, from, to, parsed, valid])

  function changeCategory(next: UnitCategory) {
    setCategory(next)
    setFrom(defaultUnits[next].from)
    setTo(defaultUnits[next].to)
  }

  function swap() {
    setFrom(to)
    setTo(from)
    if (result) setValue(result)
  }

  return (
    <div>
      <div className={toolbarClass}>
        <label className={fieldClass}>
          Category
          <select
            className={inputClass}
            value={category}
            onChange={(event) => changeCategory(event.target.value as UnitCategory)}
          >
            {unitCategories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <div className={actionsClass}>
          <button type="button" className={buttonClass} onClick={swap}>
            Swap
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() => {
              setValue('')
            }}
            disabled={!value}
          >
            Clear
          </button>
        </div>
      </div>

      <p className="mb-4 text-sm text-muted">
        Convert length, mass, temperature, volume, area, speed, time, and data size in this browser. Data units use 1024.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
        <div className="grid gap-3">
          <label className="flex min-w-0 flex-col gap-1.5 text-[13px] text-muted">
            From
            <select className={inputClass} value={from} onChange={(event) => setFrom(event.target.value)}>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1.5 text-[13px] text-muted">
            Value
            <input
              className={inputClass}
              inputMode="decimal"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="Enter a number"
              aria-label="Value to convert"
            />
          </label>
        </div>

        <p className="hidden pb-2 text-center text-lg text-muted md:block" aria-hidden="true">
          →
        </p>

        <div className="grid gap-3">
          <label className="flex min-w-0 flex-col gap-1.5 text-[13px] text-muted">
            To
            <select className={inputClass} value={to} onChange={(event) => setTo(event.target.value)}>
              {units.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-0 flex-col gap-1.5 text-[13px] text-muted">
            Result
            <input
              className={inputClass}
              value={result}
              readOnly
              placeholder="Converted value"
              aria-label="Converted result"
            />
          </label>
        </div>
      </div>
    </div>
  )
}
