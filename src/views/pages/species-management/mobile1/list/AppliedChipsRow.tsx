'use client'

// AppliedChipsRow — applied-filter chips on the phone (Mobile V1 HARD standard
// 2026-12-09): ONE row, never a tall wrapping block. An optional leading control (the
// Filters button) anchors the left, the FIRST chip shrinks with an ellipsis, and a
// "+N more" pill opens a sheet listing every chip (each clearable) + Clear all.

import React, { useEffect, useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { DrillSheet, FilterChip } from 'src/views/pages/species-management/mobile1/detail/detailUi'

export interface RowChip {
  id: string
  label: string
  onRemove: () => void
}

/** The kit FilterChip, made shrinkable: its label ellipsizes instead of pushing the row wide. */
const ShrinkChip: React.FC<{ chip: RowChip }> = ({ chip }) => (
  <Box
    sx={{
      flex: '0 1 auto',
      minWidth: 0,
      display: 'flex',
      '& > .MuiBox-root': { maxWidth: '100%', minWidth: 0 },
      '& .MuiTypography-root': { ...skin.ellipsisSx }
    }}
  >
    <FilterChip label={chip.label} onClear={chip.onRemove} />
  </Box>
)

const AppliedChipsRow: React.FC<{
  chips: RowChip[]
  onClearAll?: () => void
  /** Left anchor (e.g. the Filters button) — never shrinks. */
  leading?: React.ReactNode
}> = ({ chips, onClearAll, leading }) => {
  const [open, setOpen] = useState(false)
  const rest = chips.length - 1

  // Last chip cleared from inside the sheet — nothing left to list, so it closes itself.
  useEffect(() => {
    if (open && chips.length === 0) setOpen(false)
  }, [open, chips.length])

  if (!leading && chips.length === 0) return null

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', minHeight: skin.TAP, minWidth: 0 }}>
        {leading && <Box sx={{ flexShrink: 0, display: 'flex' }}>{leading}</Box>}
        {chips.length > 0 && <ShrinkChip chip={chips[0]} />}
        {rest > 0 && (
          <Box
            role='button'
            aria-label={`Show all ${chips.length} filters`}
            onClick={() => setOpen(true)}
            sx={{
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              px: '12px',
              height: 32,
              borderRadius: '999px',
              bgcolor: skin.mixOverWhite(skin.LIST_GREEN, 0.1),
              cursor: 'pointer',
              ...skin.cardPressSx
            }}
          >
            <Typography sx={{ ...skin.bodySx, fontWeight: 600, color: skin.LIST_GREEN, whiteSpace: 'nowrap' }}>+{rest} more</Typography>
          </Box>
        )}
      </Box>

      <DrillSheet
        open={open}
        onClose={() => setOpen(false)}
        eyebrow={`${chips.length} applied`}
        title='Filters'
        size='sm'
        ground={false}
        bodySx={{ px: `${skin.BAR_PAD}px` }}
      >
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {chips.map(c => (
            <ShrinkChip key={c.id} chip={c} />
          ))}
        </Box>
        {onClearAll && chips.length > 0 && (
          <Button
            fullWidth
            color='inherit'
            onClick={() => {
              onClearAll()
              setOpen(false)
            }}
            sx={{
              mt: `${skin.BAR_PAD}px`,
              height: skin.TAP,
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: '999px',
              color: skin.CORAL,
              bgcolor: skin.mixOverWhite(skin.CORAL, 0.1),
              '&:hover': { bgcolor: skin.mixOverWhite(skin.CORAL, 0.16) }
            }}
          >
            Clear all
          </Button>
        )}
      </DrillSheet>
    </>
  )
}

export default AppliedChipsRow
