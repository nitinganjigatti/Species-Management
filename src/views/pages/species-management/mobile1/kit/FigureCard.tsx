'use client'

// Mobile V1 kit (2026-12-10) — the phone RECORD card for count tables (Ledger statement +
// reconciliation, Enclosure Demographics, Housing, Circle of Life site rows). A table row
// becomes ONE designed card, never a label:value dump:
//   identity at the top-left (title, or any head node such as an event chip) + at most two
//   quiet lines under it · the ONE key figure top-right, large, in its semantic ink ·
//   optional `details` under a hairline — the SpeciesCard details grammar (label 12 over
//   figure 14·600 in equal columns, 0 = pale dash) via SplitCells.
// Each card is its own white card on the ground (kit CardListItem) — never inside another.
// Also: SplitCells (the equal-column split row, tappable cells for drills) and
// ChipControls (a control row of drop chips + the filter square, for lists with no search).

import React from 'react'
import { Box, Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { CardListItem, IconSquare } from 'src/views/pages/species-management/mobile1/detail/detailUi'

/** Alias of skin.FS_FIGURE (the value lives once, in the skin). */
export const FIGURE_FS = skin.FS_FIGURE

/** Hairline between a card's head and its details (= SpeciesCard details divider). */
const detailsRuleSx = { borderTop: '1px solid', borderColor: 'customColors.SurfaceVariant', pt: `${skin.CARD_PAD}px` } as const

export interface SplitCell {
  key: string
  label: string
  /** The figure; 0 / null / '' print the pale dash. */
  value: number | string | null | undefined
  /** Ink of a live figure (default VALUE). */
  color?: string
  /** One quiet line under the figure (e.g. "12 animals"). */
  sub?: string
  /** Tap → drill (only while the figure is live). */
  onClick?: () => void
}

const isLive = (v: SplitCell['value']) => v != null && v !== '' && v !== 0 && v !== '0'

/** SplitCells — equal columns of label (12) over figure (14·600). Live tappable cells get a
 *  44px target and the card-press. `columns` defaults to the cell count (max 5 a row).
 *  `size='lg'` = headline figures (skin.FS_FIGURE / 700) — a card's figure row (Age at Death). */
export const SplitCells: React.FC<{ cells: SplitCell[]; columns?: number; size?: 'md' | 'lg' }> = ({ cells, columns, size = 'md' }) => {
  const cols = columns ?? Math.min(Math.max(cells.length, 1), 5)
  const lg = size === 'lg'

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, columnGap: '8px', rowGap: lg ? '12px' : '8px' }}>
      {cells.map(c => {
        const live = isLive(c.value)
        const tap = live && !!c.onClick

        return (
          <Box
            key={c.key}
            role={tap ? 'button' : undefined}
            onClick={
              tap
                ? e => {
                    e.stopPropagation()
                    c.onClick?.()
                  }
                : undefined
            }
            sx={{
              minWidth: 0,
              ...(tap && {
                minHeight: skin.TAP,
                mx: '-4px',
                px: '4px',
                borderRadius: `${skin.RADIUS}px`,
                cursor: 'pointer',
                ...skin.cardPressSx,
                '&:active': { backgroundColor: skin.ROW_HOVER }
              })
            }}
          >
            <Typography sx={{ ...skin.subSx, ...skin.ellipsisSx, display: 'block' }}>{c.label}</Typography>
            <Typography
              sx={{
                fontSize: lg ? `${skin.FS_FIGURE}px` : `${skin.FS_BODY}px`,
                fontWeight: live ? (lg ? 700 : 600) : 400,
                lineHeight: lg ? 1.2 : 1.4,
                mt: '2px',
                fontVariantNumeric: 'tabular-nums',
                color: live ? c.color ?? skin.VALUE : skin.DASH_INK,
                ...skin.ellipsisSx,
                display: 'block'
              }}
            >
              {live ? (typeof c.value === 'number' ? c.value.toLocaleString() : c.value) : '—'}
            </Typography>
            {c.sub && live && <Typography sx={{ ...skin.subSx, ...skin.ellipsisSx, display: 'block' }}>{c.sub}</Typography>}
          </Box>
        )
      })}
    </Box>
  )
}

/** The M · F · UD · ID · G split of a count row — the module's FULL sex anatomy (every class
 *  shows, empty ones as the dash). One source for Housing + Enclosure Demographics. */
export const sexSplitCells = (r: { male: number; female: number; ud: number; ind: number; grp: number }): SplitCell[] => [
  { key: 'm', label: 'M', value: r.male },
  { key: 'f', label: 'F', value: r.female },
  { key: 'ud', label: 'UD', value: r.ud },
  { key: 'id', label: 'ID', value: r.ind },
  { key: 'g', label: 'G', value: r.grp }
]

export const FigureCard: React.FC<{
  /** Identity line (16/500, one line). Ignored when `head` is given. */
  title?: React.ReactNode
  /** Custom identity node (an event chip, a name + tag). */
  head?: React.ReactNode
  /** Up to two quiet lines under the identity (14, muted, one line each). */
  lines?: (React.ReactNode | null | undefined | false)[]
  /** The ONE key figure, top-right. */
  figure?: React.ReactNode
  /** Ink of the figure (semantic: green add, coral reduce, navy verdict…). Default VALUE. */
  figureColor?: string
  /** One quiet word/line under the figure (its unit, e.g. "animals"). */
  figureSub?: React.ReactNode
  /** Under a hairline: the split / facts row (usually SplitCells). */
  details?: React.ReactNode
  onClick?: () => void
  /** Trailing chevron. Default OFF — the figure owns the top-right and the whole card taps
   *  (user call on SpeciesCard: no arrow). CountRows keep their chevron. */
  chevron?: boolean
  sx?: Record<string, unknown>
}> = ({ title, head, lines = [], figure, figureColor, figureSub, details, onClick, chevron, sx }) => {
  const quiet = lines.filter(l => l != null && l !== false && l !== '')
  const showChevron = chevron ?? false

  return (
    <CardListItem onClick={onClick} sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.CARD_PAD}px`, ...sx }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: `${skin.CARD_PAD}px`, minWidth: 0 }}>
        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
          {head ?? (
            <Typography sx={{ ...skin.cardHeadingSx, ...skin.ellipsisSx, display: 'block', maxWidth: '100%' }}>{title}</Typography>
          )}
          {quiet.map((l, i) => (
            <Typography key={i} sx={{ ...skin.bodySx, color: skin.MUTED, ...skin.ellipsisSx, display: 'block', maxWidth: '100%' }}>
              {l}
            </Typography>
          ))}
        </Box>
        {figure != null && (
          <Box sx={{ flexShrink: 0, textAlign: 'right', maxWidth: '45%' }}>
            <Typography
              sx={{
                fontSize: `${skin.FS_FIGURE}px`,
                fontWeight: 700,
                lineHeight: 1.1,
                fontVariantNumeric: 'tabular-nums',
                color: figureColor ?? skin.VALUE,
                whiteSpace: 'nowrap'
              }}
            >
              {figure}
            </Typography>
            {figureSub != null && <Typography sx={{ ...skin.subSx, mt: '4px', whiteSpace: 'nowrap' }}>{figureSub}</Typography>}
          </Box>
        )}
        {showChevron && (
          <Box sx={{ alignSelf: 'center', display: 'flex', flexShrink: 0, color: 'customColors.Outline' }}>
            <Icon icon='mdi:chevron-right' fontSize={20} />
          </Box>
        )}
      </Box>
      {details != null && details !== false && <Box sx={detailsRuleSx}>{details}</Box>}
    </CardListItem>
  )
}

/** ChipControls — the ListControls row for lists that have NO search: drop chips share the
 *  width (pass `fill` on each), the 40px filter square with its count badge at the end. */
export const ChipControls: React.FC<{ children?: React.ReactNode; onFilter?: () => void; filterCount?: number }> = ({
  children,
  onFilter,
  filterCount = 0
}) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
    <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>{children}</Box>
    {onFilter && (
      <IconSquare
        icon='mage:filter'
        onClick={onFilter}
        ariaLabel={filterCount > 0 ? `Filters, ${filterCount} applied` : 'Filters'}
        badge={filterCount}
      />
    )}
  </Box>
)
