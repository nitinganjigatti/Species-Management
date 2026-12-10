'use client'

/*
 * PeriodControl — THE standard period control (pill 1Y | 2Y | 3Y | Custom + capped year
 * From/To — the CoL/SickTrendCard grammar, user call 2026-09-06) laid out for the phone
 * (Mobile V1, 390px): the pill spans the full row with equal segments; Custom adds a
 * second row with From | To at equal width. Same pieces (kit ViewToggle + CoL
 * RangeSelect), same semantics — only the layout changed so it never rides beside a
 * card title and never overflows sideways.
 */
import React from 'react'
import { Box } from '@mui/material'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { ViewToggle } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { CTRL_H } from 'src/views/pages/species-management/mobile1/detail/tabs/CircleOfLifeTab'
import { RangeSelect, yearItemsFor, type PeriodKey } from 'src/views/pages/species-management/mobile1/kit/TrendPeriodChip'

export type { PeriodKey }

const ITEMS: { key: PeriodKey; label: string }[] = [
  { key: 'last_1y', label: '1Y' },
  { key: 'last_2y', label: '2Y' },
  { key: 'last_3y', label: '3Y' },
  { key: 'custom', label: 'Custom' }
]

const PeriodControl: React.FC<{
  value: PeriodKey
  onChange: (k: PeriodKey) => void
  yearFrom: number | null
  yearTo: number | null
  onFrom: (y: number | null) => void
  onTo: (y: number | null) => void
  /** Years the data covers (newest first) — feeds the From/To pickers. */
  years: number[]
  /** Max span of a custom range, in years (the ≤5-lines chart rule). */
  cap?: number
}> = ({ value, onChange, yearFrom, yearTo, onFrom, onTo, years, cap = 5 }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%', minWidth: 0 }}>
    <ViewToggle
      height={CTRL_H}
      items={ITEMS}
      value={value}
      onChange={k => onChange(k as PeriodKey)}
      sx={{
        display: 'flex',
        width: '100%',
        alignSelf: 'stretch',
        '& > div': { flex: '1 1 0', justifyContent: 'center', px: 2, transition: skin.phoneTransition(['transform', 'background-color']) }
      }}
    />
    {value === 'custom' && (
      <Box
        sx={{
          ...skin.equalRowSx,
          '& > *': { minWidth: 0 },
          '&& .MuiInputBase-root': { width: '100%', minWidth: 0 },
          '&& .MuiSelect-select': { fontSize: `${skin.FS_BODY}px` }
        }}
      >
        <RangeSelect value={yearFrom} onPick={onFrom} items={yearItemsFor(years, yearTo, cap, 'from')} anyLabel='From' />
        <RangeSelect value={yearTo} onPick={onTo} items={yearItemsFor(years, yearFrom, cap, 'to')} anyLabel='To' />
      </Box>
    )}
  </Box>
)

export default PeriodControl
