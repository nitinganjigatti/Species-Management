'use client'

// Mobile V1 kit (2026-12-10) — ProfileStatsCard: the head of a drilled-in ANIMAL page (the
// egg FemalePage and the live-birth MotherPage share it — one construct, two callers).
// ONE white card (the iPad call: identity + stats in one card): the animal's identity block
// (kit AnimalIdCard) on top, a hairline, then the stat cells in a 2-column grid. The
// cells are the kit StatCell (caps label over the skin.FS_FIGURE figure in its semantic
// ink, a zero in the dash ink). Label + figure only. A cell with `onOpen` is tappable.

import React from 'react'
import { Box } from '@mui/material'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { StatCell } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { toneInk, type RecordTone } from 'src/views/pages/species-management/mobile1/kit/RecordHead'

export interface ProfileStat {
  key: string
  label: string
  value: number | string
  /** Drives the zero → dash ink when `value` is a display string. */
  count?: number
  tone?: RecordTone
  onOpen?: () => void
}

export const ProfileStatsCard: React.FC<{ identity: React.ReactNode; cells: ProfileStat[] }> = ({ identity, cells }) => (
  <Box sx={{ ...skin.phoneCardSx, minWidth: 0, display: 'flex', flexDirection: 'column', gap: `${skin.CARD_PAD}px` }}>
    <Box sx={{ minWidth: 0 }}>{identity}</Box>
    <Box
      sx={{
        borderTop: '1px solid',
        borderColor: 'customColors.SurfaceVariant',
        pt: `${skin.CARD_PAD}px`,
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        columnGap: `${skin.CARD_PAD}px`,
        rowGap: `${skin.CARD_PAD}px`
      }}
    >
      {cells.map(cell => {
        const n = cell.count ?? (typeof cell.value === 'number' ? cell.value : Number(cell.value) || 0)

        return (
          <StatCell
            key={cell.key}
            bare
            label={cell.label}
            value={typeof cell.value === 'number' ? cell.value.toLocaleString() : cell.value}
            live={n > 0}
            color={toneInk(cell.tone)}
            onOpen={cell.onOpen}
          />
        )
      })}
    </Box>
  </Box>
)

export default ProfileStatsCard
