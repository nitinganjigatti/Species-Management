'use client'

// SortSheet + SortButton — the phone "Sort by" (Mobile V1, 2026-12-09). Cards have no
// column headers to tap, so the sort keys move into a kit DrillSheet (bottom sheet on the
// phone): one 48px row per key, check on the active one; picking applies and closes.
// SortButton = a "Sort ▾" drop chip in the ListControls row (max 2 chips per row — a
// screen that needs a third moves Sort into its filter sheet as a single-choice group).

import React, { useState } from 'react'
import { Box, Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { DrillSheet, DropChip } from 'src/views/pages/species-management/mobile1/detail/detailUi'

export interface SortOption<K extends string = string> {
  key: K
  label: string
}

/** Trigger = the kit DropChip: "Sort ▾" while the default key holds; once changed it shows
 *  the picked key in the set (dark) look. Owns only open/close state. */
export function SortButton<K extends string>({
  options,
  value,
  onChange,
  fill,
  defaultKey
}: {
  options: SortOption<K>[]
  value: K
  onChange: (k: K) => void
  /** Shares the controls row with the other drop chips. */
  fill?: boolean
  /** The resting key (default: the first option). */
  defaultKey?: K
}) {
  const [open, setOpen] = useState(false)
  const current = options.find(o => o.key === value)
  const changed = value !== (defaultKey ?? options[0]?.key)

  return (
    <>
      <DropChip
        label={changed && current ? current.label : 'Sort'}
        set={changed}
        onClick={() => setOpen(true)}
        fill={fill}
        ariaLabel={`Sort by${current ? `: ${current.label}` : ''}`}
      />
      <SortSheet open={open} onClose={() => setOpen(false)} options={options} value={value} onChange={onChange} />
    </>
  )
}

export function SortSheet<K extends string>({
  open,
  onClose,
  options,
  value,
  onChange
}: {
  open: boolean
  onClose: () => void
  options: SortOption<K>[]
  value: K
  onChange: (k: K) => void
}) {
  return (
    <DrillSheet open={open} onClose={onClose} title='Sort by' size='sm' ground={false} bodySx={{ px: `${skin.BAR_PAD}px`, pt: '4px' }}>
      {options.map((o, i) => {
        const on = o.key === value

        return (
          <Box
            key={o.key}
            role='option'
            aria-selected={on}
            onClick={() => {
              onChange(o.key)
              onClose()
            }}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              minHeight: 48,
              borderBottom: i === options.length - 1 ? 'none' : `1px solid ${skin.HAIR}`,
              cursor: 'pointer',
              transition: skin.phoneTransition(['background-color']),
              '&:hover': { bgcolor: skin.ROW_HOVER }
            }}
          >
            <Typography sx={{ ...skin.bodySx, ...skin.ellipsisSx, fontWeight: on ? 600 : 400, color: on ? skin.LIST_GREEN : skin.INK2 }}>
              {o.label}
            </Typography>
            {on && <Icon icon='mdi:check' fontSize='1.25rem' color={skin.LIST_GREEN} style={{ flexShrink: 0 }} />}
          </Box>
        )
      })}
    </DrillSheet>
  )
}
