'use client'

// Mobile V1 kit (2026-12-10) — PageHead: the one headline of a phone tab screen — ONE white
// card on the ground (the ListHeaderCard anatomy: 12 pad, 8px, hairline), so its drop chips
// (mint fill) never sit on the mint ground. Title 16/600 left (one line, ellipsis, optional
// live count), an optional `action` at the row's end (a 40px drop chip — the screen's
// period, a site), optional `children` under it (a ChipControls row when the screen scopes
// by two chips). With `onBack` it is the head of a drilled-in page (Lab scope page, egg
// female page, live-birth mother page): the 44px back square leads, the title names the page.
// One headline per screen: section titles below live in their own cards.

import React from 'react'
import { Box, Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'

export const PageHead: React.FC<{
  title: React.ReactNode
  /** Live count after the title ("Lab Requests · 128"). */
  count?: number | string
  /** Leading back square → the page this one drilled out of. */
  onBack?: () => void
  /** End-of-row control (a DropChip / PeriodDropChip / TrendPeriodChip). */
  action?: React.ReactNode
  /** A control row under the title (kit ChipControls / ListControls). */
  children?: React.ReactNode
}> = ({ title, count, onBack, action, children }) => (
  <Box sx={{ ...skin.phoneCardSx, minWidth: 0, display: 'flex', flexDirection: 'column', gap: `${skin.CARD_PAD}px` }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: `${skin.CARD_PAD}px`, minWidth: 0, minHeight: skin.CHIP_H }}>
      {onBack && (
        <Box
          role='button'
          aria-label='Back'
          tabIndex={0}
          onClick={onBack}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onBack()
            }
          }}
          sx={{
            width: skin.TAP,
            height: skin.TAP,
            my: '-2px',
            flexShrink: 0,
            boxSizing: 'border-box',
            display: 'grid',
            placeItems: 'center',
            borderRadius: `${skin.RADIUS}px`,
            border: `1px solid ${skin.BOX_LINE}`,
            bgcolor: skin.BOX_FILL,
            cursor: 'pointer',
            ...skin.cardPressSx
          }}
        >
          <Icon icon='mdi:arrow-left' fontSize={20} color={skin.CHIP_INK} />
        </Box>
      )}
      <Typography sx={{ ...skin.titleSx, ...skin.ellipsisSx, flex: 1, display: 'block' }}>
        {title}
        {count != null && (
          <Box component='span' sx={{ fontWeight: 500, color: skin.FAINT, fontVariantNumeric: 'tabular-nums' }}>
            {' · '}
            {typeof count === 'number' ? count.toLocaleString() : count}
          </Box>
        )}
      </Typography>
      {action && <Box sx={{ flexShrink: 1, minWidth: 0, maxWidth: '55%', display: 'flex' }}>{action}</Box>}
    </Box>
    {children}
  </Box>
)

export default PageHead
