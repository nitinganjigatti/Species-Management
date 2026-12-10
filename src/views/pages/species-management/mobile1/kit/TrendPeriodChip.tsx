'use client'

// Mobile V1 kit (2026-12-10) — TrendPeriodChip: THE standard trend period control
// (1Y | 2Y | 3Y | Custom + capped year From/To — the CoL / SickTrendCard grammar, user call
// 2026-09-06) in the phone's dropdown grammar: ONE drop chip reading the window ("Last 1
// year", "2021 – 2025") that opens the kit OptionSheet. A preset picks + closes; Custom opens
// From and To as two inline rows of year chips under the row (no second sheet) and applies
// on Done. Same keys and
// semantics as PeriodControl (PeriodKey) — only the trigger changed, so it rides a ChartSlot
// title row or a ChipControls row instead of a full-width pill + extra row.

import React, { useEffect, useState } from 'react'
import { Box, Typography } from '@mui/material'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { DropChip, OptionSheet, SelectChevron } from 'src/views/pages/species-management/mobile1/detail/detailUi'

/** The trend window keys — 1Y | 2Y | 3Y | Custom years. */
export type PeriodKey = 'last_1y' | 'last_2y' | 'last_3y' | 'custom'

/** Custom-range year options — the far end is CAPPED so a range never exceeds `cap` years. */
export const yearItemsFor = (years: number[], anchor: number | null, cap: number, side: 'from' | 'to') =>
  years
    .filter(y => anchor == null || (side === 'from' ? y <= anchor && y >= anchor - (cap - 1) : y >= anchor && y <= anchor + (cap - 1)))
    .map(y => ({ value: y, label: String(y) }))

/** Compact year Select (From / To) — a pill trigger that opens the kit OptionSheet. */
export const RangeSelect: React.FC<{
  value: number | null
  onPick: (v: number | null) => void
  items: { value: number; label: string }[]
  anyLabel: string
}> = ({ value, onPick, items, anyLabel }) => {
  const [open, setOpen] = useState(false)
  const current = value == null ? anyLabel : items.find(i => i.value === value)?.label ?? String(value)

  return (
    <>
      {/* Trigger keeps the pill-select look; the options open in the kit OptionSheet. */}
      <Box
        role='button'
        aria-label={anyLabel}
        aria-haspopup='dialog'
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen(true)
          }
        }}
        sx={{
          height: skin.CONTROL_H,
          minWidth: 84,
          boxSizing: 'border-box',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '4px',
          pl: '14px',
          pr: '8px',
          bgcolor: skin.BOX_FILL,
          borderRadius: '999px',
          border: `1px solid ${skin.DROPDOWN_BORDER}`,
          cursor: 'pointer',
          userSelect: 'none',
          transition: skin.phoneTransition(['border-color']),
          '&:hover': { borderColor: skin.DROPDOWN_BORDER_HOVER }
        }}
      >
        <Typography sx={{ color: skin.INK2, fontSize: `${skin.FS_BODY}px`, fontWeight: 500, whiteSpace: 'nowrap' }}>{current}</Typography>
        <SelectChevron />
      </Box>
      <OptionSheet<number | null>
        open={open}
        onClose={() => setOpen(false)}
        title={anyLabel}
        options={[{ value: null, label: anyLabel, all: true }, ...items.map(i => ({ value: i.value as number | null, label: i.label }))]}
        value={value}
        onChange={onPick}
      />
    </>
  )
}

const PRESET_LABEL: Record<Exclude<PeriodKey, 'custom'>, string> = {
  last_1y: 'Last 1 year',
  last_2y: 'Last 2 years',
  last_3y: 'Last 3 years'
}

/** YearChips — one labelled row of year chips (From or To) inside the Custom row: equal
 *  cells, five a line (≤10 years = two lines, never a sideways scroll). Picked = the navy
 *  chip fill; out-of-range years (beyond the cap, or To before From) are disabled. */
const YearChips: React.FC<{
  label: string
  years: number[]
  value: number | null
  isDisabled: (y: number) => boolean
  onPick: (y: number) => void
}> = ({ label, years, value, isDisabled, onPick }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.GAP_SM}px`, minWidth: 0 }}>
    <Typography sx={{ ...skin.subSx, fontWeight: 700, letterSpacing: skin.TRACK_CAPS, textTransform: 'uppercase' }}>{label}</Typography>
    <Box role='radiogroup' aria-label={label} sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: `${skin.GAP_SM}px` }}>
      {years.map(y => {
        const on = value === y
        const off = isDisabled(y)
        const pick = () => !off && onPick(y)

        return (
          <Box
            key={y}
            role='radio'
            aria-checked={on}
            aria-disabled={off || undefined}
            tabIndex={off ? -1 : 0}
            onClick={pick}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                pick()
              }
            }}
            sx={{
              height: skin.TAP,
              minWidth: 0,
              display: 'grid',
              placeItems: 'center',
              borderRadius: `${skin.RADIUS}px`,
              bgcolor: on ? skin.CHIP_FILL_ON : skin.CHIP_FILL,
              color: on ? skin.CHIP_INK_ON : off ? skin.DASH_INK : skin.CHIP_INK,
              cursor: off ? 'default' : 'pointer',
              userSelect: 'none',
              transition: skin.phoneTransition(['background-color', 'color']),
              ...(!off && skin.cardPressSx)
            }}
          >
            <Typography sx={{ fontSize: `${skin.FS_BODY}px`, fontWeight: on ? 600 : 500, color: 'inherit', fontVariantNumeric: 'tabular-nums' }}>{y}</Typography>
          </Box>
        )
      })}
    </Box>
  </Box>
)

export const TrendPeriodChip: React.FC<{
  value: PeriodKey
  /** 'custom' arrives on Done — the caller fills From/To defaults when both are still empty. */
  onChange: (k: PeriodKey) => void
  yearFrom: number | null
  yearTo: number | null
  onFrom: (y: number | null) => void
  onTo: (y: number | null) => void
  /** Years the data covers (newest first) — feeds the From/To chips. */
  years: number[]
  /** Max span of a custom range in years (the ≤5-lines chart rule). */
  cap?: number
  /** The window the screen opens on — the chip reads as set (dark) when the pick differs. */
  defaultKey?: PeriodKey
  /** Shares a ChipControls row with other chips. */
  fill?: boolean
}> = ({ value, onChange, yearFrom, yearTo, onFrom, onTo, years, cap = 5, defaultKey = 'last_1y', fill }) => {
  const [open, setOpen] = useState(false)
  // Custom years are a DRAFT until Done (From / To chips inline — no second sheet).
  const [draft, setDraft] = useState<{ from: number | null; to: number | null }>({ from: null, to: null })
  const asc = [...years].sort((a, b) => a - b)

  useEffect(() => {
    if (!open) return
    if (yearFrom != null || yearTo != null) return setDraft({ from: yearFrom, to: yearTo })
    // nothing picked yet: the default window = the latest `cap` years the data covers
    const latest = asc[asc.length - 1] ?? null
    setDraft({ from: latest == null ? null : Math.max(asc[0], latest - (cap - 1)), to: latest })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const label =
    value === 'custom'
      ? yearFrom != null && yearTo != null
        ? yearFrom === yearTo
          ? String(yearFrom)
          : `${yearFrom} – ${yearTo}`
        : 'Custom'
      : PRESET_LABEL[value]

  // From is always pickable; a From that breaks the window pulls To back inside it.
  const pickFrom = (y: number) =>
    setDraft(d => ({ from: y, to: d.to == null || d.to < y || d.to > y + (cap - 1) ? Math.min(y + (cap - 1), asc[asc.length - 1] ?? y) : d.to }))
  const toDisabled = (y: number) => draft.from != null && (y < draft.from || y > draft.from + (cap - 1))

  const customFields = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.CARD_PAD}px`, minWidth: 0 }}>
      <YearChips label='From' years={asc} value={draft.from} isDisabled={() => false} onPick={pickFrom} />
      <YearChips label='To' years={asc} value={draft.to} isDisabled={toDisabled} onPick={y => setDraft(d => ({ ...d, to: y }))} />
    </Box>
  )

  // Done: the window applies first, then the years — so the caller's "fill defaults when
  // empty" step (it reads the pre-Done years) can never overwrite the picked draft.
  const applyCustom = () => {
    onChange('custom')
    onFrom(draft.from)
    onTo(draft.to)
    setOpen(false)

    return false // applied + closed here; the sheet must not re-apply 'custom' after us
  }

  return (
    <>
      <DropChip label={label} set={value !== defaultKey} onClick={() => setOpen(true)} fill={fill} ariaLabel='Period' />
      <OptionSheet<PeriodKey>
        open={open}
        onClose={() => setOpen(false)}
        title='Period'
        options={[
          { value: 'last_1y', label: PRESET_LABEL.last_1y },
          { value: 'last_2y', label: PRESET_LABEL.last_2y },
          { value: 'last_3y', label: PRESET_LABEL.last_3y },
          { value: 'custom', label: 'Custom years', more: { render: customFields, done: applyCustom } }
        ]}
        value={value}
        onChange={onChange}
      />
    </>
  )
}

export default TrendPeriodChip
