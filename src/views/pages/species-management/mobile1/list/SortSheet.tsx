'use client'

// SortSheet + SortButton — the phone "Sort by" (Mobile V1, 2026-12-09). Cards have no
// column headers to tap, so the sort keys move into a kit DrillSheet (bottom sheet on the
// phone): one 48px row per key, check on the active one; picking applies and closes.

import React, { useState } from 'react'
import { Box, Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { DrillSheet } from 'src/views/pages/species-management/mobile1/detail/detailUi'

export interface SortOption<K extends string = string> {
  key: K
  label: string
}

/** Trigger pill ("Sort · Most animals") + its sheet. Owns only open/close state. */
export function SortButton<K extends string>({
  options,
  value,
  onChange,
  fullWidth,
  iconOnly
}: {
  options: SortOption<K>[]
  value: K
  onChange: (k: K) => void
  fullWidth?: boolean
  /** 44px round icon trigger — for crowded header rows; the sheet shows the active key. */
  iconOnly?: boolean
}) {
  const [open, setOpen] = useState(false)
  const current = options.find(o => o.key === value)

  return (
    <>
      <Box
        role='button'
        aria-label={`Sort by${current ? `: ${current.label}` : ''}`}
        onClick={() => setOpen(true)}
        sx={{
          ...(iconOnly ? { width: skin.TAP, flexShrink: 0, borderRadius: '50%' } : {}),
          display: 'flex',
          alignItems: 'center',
          justifyContent: iconOnly || fullWidth ? 'center' : 'flex-start',
          gap: '6px',
          height: skin.TAP,
          ...(iconOnly
            ? {}
            : { px: '12px', minWidth: 0, maxWidth: '100%', width: fullWidth ? '100%' : 'auto', borderRadius: '999px' }),
          bgcolor: '#ffffff',
          border: `1px solid ${skin.DROPDOWN_BORDER}`,
          cursor: 'pointer',
          ...skin.cardPressSx,
          '&:hover': { bgcolor: skin.ROW_HOVER }
        }}
      >
        <Icon icon='mdi:sort' fontSize='1.15rem' color={skin.INK2} style={{ flexShrink: 0 }} />
        {!iconOnly && <Typography sx={{ ...skin.bodySx, fontWeight: 500, ...skin.ellipsisSx }}>{current?.label ?? 'Sort'}</Typography>}
      </Box>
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
