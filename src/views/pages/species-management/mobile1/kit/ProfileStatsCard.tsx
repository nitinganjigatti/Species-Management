'use client'

// Mobile V1 kit (2026-12-10) — ProfileStatsCard: the head of a drilled-in ANIMAL page (the
// egg FemalePage and the live-birth MotherPage share it — one construct, two callers).
// ONE white card (the iPad call: identity + stats in one card): the animal's identity block
// (kit AnimalIdCard) on top, a hairline, then the stat cells in a 2-column grid — caps label
// 12 over the 22px figure in its semantic ink, a zero goes to the dash ink. Label + figure
// only (no sub-lines). A cell with `onOpen` is tappable (44px+, card press).

import React from 'react'
import { Box, Typography } from '@mui/material'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { FIGURE_FS } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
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
        const live = n > 0

        return (
          <Box
            key={cell.key}
            role={cell.onOpen && live ? 'button' : undefined}
            onClick={cell.onOpen && live ? cell.onOpen : undefined}
            sx={{
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              ...(cell.onOpen && live && { cursor: 'pointer', ...skin.cardPressSx })
            }}
          >
            <Typography sx={{ ...skin.subSx, fontWeight: 700, letterSpacing: skin.TRACK_CAPS, textTransform: 'uppercase', ...skin.ellipsisSx, display: 'block' }}>
              {cell.label}
            </Typography>
            <Typography
              sx={{
                fontSize: `${FIGURE_FS}px`,
                fontWeight: 700,
                lineHeight: 1.1,
                fontVariantNumeric: 'tabular-nums',
                color: live ? toneInk(cell.tone) : skin.DASH_INK,
                ...skin.ellipsisSx,
                display: 'block'
              }}
            >
              {typeof cell.value === 'number' ? cell.value.toLocaleString() : cell.value}
            </Typography>
          </Box>
        )
      })}
    </Box>
  </Box>
)

export default ProfileStatsCard
