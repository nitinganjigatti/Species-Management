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
import { CardListItem, IconSquare, pressProps, statToneInk } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import type { StatTone } from 'src/views/pages/species-management/mobile1/detail/detailUi'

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
  /** Light fill of the figure's own hue — `tiles` cells sit on it (default FIELD_BG). */
  bg?: string
}

const isLive = (v: SplitCell['value']) => v != null && v !== '' && v !== 0 && v !== '0'

/** SplitCells — equal columns of label (12) over figure (14·600). Live tappable cells get a
 *  44px target and the card-press. `columns` defaults to the cell count (max 5 a row).
 *  `size='lg'` = headline figures (skin.FS_FIGURE / 700) — a card's figure row (Age at Death). */
export const SplitCells: React.FC<{ cells: SplitCell[]; columns?: number; size?: 'md' | 'lg'; tiles?: boolean }> = ({
  cells,
  columns,
  size = 'md',
  tiles
}) => {
  const cols = columns ?? Math.min(Math.max(cells.length, 1), 5)
  const lg = size === 'lg'

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, columnGap: `${skin.GAP_SM}px`, rowGap: lg ? `${skin.CARD_PAD}px` : `${skin.GAP_SM}px` }}>
      {cells.map(c => {
        const live = isLive(c.value)
        const tap = live && !!c.onClick

        return (
          <Box
            key={c.key}
            {...pressProps(tap ? c.onClick : undefined, true)}
            sx={{
              minWidth: 0,
              // tiles (user call 2026-12-12): each figure a block on the light fill of its ink
              ...(tiles && { bgcolor: c.bg ?? skin.FIELD_BG, borderRadius: `${skin.RADIUS}px`, p: `${skin.CARD_PAD}px` }),
              ...(tap && {
                minHeight: skin.TAP,
                mx: `-${skin.GAP_XS}px`,
                px: `${skin.GAP_XS}px`,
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

/** StatStrip — the Species List card's stats row (label 12 over figure 14·600, equal
 *  columns, a zero = the pale dash) in its LIGHT version: one rounded box on the quiet
 *  FIELD_BG fill, no dividers, no border (user call 2026-12-16, Live Birth mother cards —
 *  light green read wrong, dividers not needed). Tone = the meaning of the number (good green, critical red…). */
export type StatStripCell = { label: string; value: number; tone?: StatTone }
export type StatStripProps = {
  cells: StatStripCell[]
  /** Shown INSTEAD of the cells when every cell is 0 (e.g. "No confirmed births"). */
  empty?: string
  /** A side fact (e.g. Probable N): after the empty message inside the box, or — when
   *  there are counts — on its own line BELOW the box. */
  aside?: React.ReactNode | React.ReactNode[]
}
/** The bigger separator dot (user call 2026-12-16) — a 5px circle, not a "·" glyph. */
const SepDot = () => (
  <Box component='span' aria-hidden sx={{ display: 'inline-block', width: 5, height: 5, borderRadius: '50%', bgcolor: skin.DASH_INK, mx: '8px', verticalAlign: 'middle' }} />
)
export const StatStrip: React.FC<StatStripProps> = ({ cells, empty, aside }) => {
  const allZero = cells.every(c => !(c.value > 0))
  // an array of facts → joined with the big dot here (the strip owns the separator)
  const parts = (Array.isArray(aside) ? aside : [aside]).filter(x => x != null && x !== false && x !== '')
  const hasAside = parts.length > 0
  const asideNode = parts.map((x, i) => (
    <React.Fragment key={i}>
      {i > 0 && <SepDot />}
      {x}
    </React.Fragment>
  ))
  const boxSx = { bgcolor: skin.FIELD_BG, borderRadius: `${skin.RADIUS}px`, p: `${skin.GAP_SM}px` }

  // nothing to count → one line, not a row of dashes
  if (allZero && empty)
    return (
      <Box sx={{ ...boxSx, px: `${skin.CARD_PAD}px` }}>
        <Typography sx={{ ...skin.bodySx, color: skin.MUTED }}>
          {empty}
          {hasAside && (
            <>
              <SepDot />
              {asideNode}
            </>
          )}
        </Typography>
      </Box>
    )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.GAP_SM}px`, minWidth: 0 }}>
    <Box sx={boxSx}>
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}>
        {cells.map(c => (
          <Box key={c.label} sx={{ minWidth: 0, px: `${skin.GAP_SM}px` }}>
            <Typography sx={{ ...skin.subSx, ...skin.ellipsisSx, display: 'block' }}>{c.label}</Typography>
            <Typography
              sx={{
                fontSize: `${skin.FS_BODY}px`,
                fontWeight: c.value > 0 ? 600 : 400,
                lineHeight: 1.4,
                mt: '2px',
                fontVariantNumeric: 'tabular-nums',
                color: c.value > 0 ? (c.tone ? statToneInk(c.tone) : skin.INK2) : skin.DASH_INK
              }}
            >
              {c.value > 0 ? c.value.toLocaleString() : '—'}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
      {/* with counts, the side fact sits BELOW the box, not inside (user call 2026-12-16) */}
      {hasAside && <Typography sx={{ ...skin.bodySx, color: skin.MUTED, textAlign: 'center' }}>{asideNode}</Typography>}
    </Box>
  )
}

export const FigureCard: React.FC<{
  /** Identity line (16/500, one line). Ignored when `head` is given. */
  title?: React.ReactNode
  /** Custom identity node (an event chip, a name + tag). */
  head?: React.ReactNode
  /** THE animal card as the identity (kit AnimalIdCard / AnimalIdCell). It takes the full
   *  width — the figure never sits beside it (it squeezed the card, user-caught 2026-12-16
   *  on Live Birth): the figure + its unit ride at the START of the first quiet line, in the
   *  figure's ink ("1 litter · 1 born · …"). Wins over `head`. */
  animal?: React.ReactNode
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
  /** Counts under the identity as the light StatStrip (no hairline — the strip's own fill
   *  frames it). */
  stats?: StatStripProps
  onClick?: () => void
  /** Trailing chevron. Default OFF — the figure owns the top-right and the whole card taps
   *  (user call on SpeciesCard: no arrow). CountRows keep their chevron. */
  chevron?: boolean
  /** A status strip along the card's bottom edge (e.g. NecropsyStrip) — full width,
   *  bleeding to the card's edges, the card's bottom corners. */
  strip?: React.ReactNode
  sx?: Record<string, unknown>
}> = ({ title, head, animal, lines = [], figure, figureColor, figureSub, details, stats, onClick, chevron, strip, sx }) => {
  const given = lines.filter(l => l != null && l !== false && l !== '')
  const showChevron = chevron ?? false
  // animal card leads → the figure goes inline on the first quiet line (see `animal`)
  const inlineFig =
    animal != null && figure != null && figure !== '' ? (
      <Box component='span' sx={{ color: figureColor ?? skin.VALUE, fontWeight: 600 }}>
        {figure}
        {figureSub != null && <> {figureSub}</>}
      </Box>
    ) : null
  const quiet = inlineFig
    ? given.length
      ? [
          <>
            {inlineFig}
            {' · '}
            {given[0]}
          </>,
          ...given.slice(1)
        ]
      : [inlineFig]
    : given
  const sideFigure = animal == null ? figure : undefined

  return (
    <CardListItem onClick={onClick} sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.CARD_PAD}px`, ...sx }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: `${skin.CARD_PAD}px`, minWidth: 0 }}>
        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: `${skin.GAP_XS}px`, alignItems: 'flex-start' }}>
          {animal ?? head ?? (
            <Typography sx={{ ...skin.cardHeadingSx, ...skin.ellipsisSx, display: 'block', maxWidth: '100%' }}>{title}</Typography>
          )}
          {quiet.map((l, i) => (
            <Typography key={i} sx={{ ...skin.bodySx, color: skin.MUTED, ...skin.ellipsisSx, display: 'block', maxWidth: '100%' }}>
              {l}
            </Typography>
          ))}
        </Box>
        {sideFigure != null && (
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
            {figureSub != null && <Typography sx={{ ...skin.subSx, mt: `${skin.GAP_XS}px`, whiteSpace: 'nowrap' }}>{figureSub}</Typography>}
          </Box>
        )}
        {showChevron && (
          <Box sx={{ alignSelf: 'center', display: 'flex', flexShrink: 0, color: 'customColors.Outline' }}>
            <Icon icon='mdi:chevron-right' fontSize={20} />
          </Box>
        )}
      </Box>
      {stats && stats.cells.length > 0 && <StatStrip {...stats} />}
      {details != null && details !== false && <Box sx={detailsRuleSx}>{details}</Box>}
      {strip != null && strip !== false && (
        <Box sx={{ mx: `-${skin.CARD_PAD}px`, mb: `-${skin.CARD_PAD}px`, borderRadius: `0 0 ${skin.RADIUS}px ${skin.RADIUS}px`, overflow: 'hidden' }}>
          {strip}
        </Box>
      )}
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
  <Box sx={{ display: 'flex', alignItems: 'center', gap: `${skin.GAP_SM}px`, minWidth: 0 }}>
    <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: `${skin.GAP_SM}px` }}>{children}</Box>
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

// NecropsyStrip lives in detailUi (the animal card row uses it); re-exported for kit users.
export { NecropsyStrip } from 'src/views/pages/species-management/mobile1/detail/detailUi'
export type { NecropsyStatus } from 'src/views/pages/species-management/mobile1/detail/detailUi'

/* ── RankedFinding — a ranked list whose TOP item is the finding (user call 2026-12-12,
   Cause of Death): the leader as a tinted block (TOP <label> · name · big figure · "50% of
   12 deaths"), then the rest as rows — name, bold count, % in a quiet pill, chevron;
   48px tall with hairlines between (no rank numbers, user call 2026-12-12). Past 8
   rows the tail folds behind "View all N". The block and every row open their records. ── */
export const RankedFinding: React.FC<{
  items: { key: string; label: string; count: number }[]
  /** What the counts are ("deaths") — the block's "of N deaths" line. */
  noun: string
  /** The block's caps label ("Top cause"). */
  topLabel: string
  onOpen?: (key: string) => void
}> = ({ items, noun, topLabel, onOpen }) => {
  const [all, setAll] = React.useState(false)
  const sorted = [...items].filter(i => i.count > 0).sort((a, b) => b.count - a.count)
  if (!sorted.length) return null
  const total = sorted.reduce((n, i) => n + i.count, 0)
  const pct = (n: number) => `${Math.round((n / total) * 100)}%`
  // TOP block only when it means something (user call 2026-12-12): ≥5 records, >1 item,
  // and the leader not tied. Otherwise every item is a plain row.
  const lead = total >= 5 && sorted.length > 1 && sorted[0].count > sorted[1].count
  const top = lead ? sorted[0] : null
  const rest = lead ? sorted.slice(1) : sorted
  const CAP = 8
  const shown = all ? rest : rest.slice(0, CAP)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.CARD_PAD}px` }}>
      {top && (
      <Box
        {...pressProps(onOpen ? () => onOpen(top.key) : undefined)}
        sx={{
          bgcolor: 'customColors.BgTeritary',
          borderRadius: `${skin.RADIUS}px`,
          p: `${skin.CARD_PAD}px`,
          cursor: onOpen ? 'pointer' : 'default'
        }}
      >
        <Typography sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'customColors.neutralSecondary' }}>
          {topLabel}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: `${skin.CARD_PAD}px`, mt: `${skin.GAP_XS}px` }}>
          <Typography sx={{ ...skin.titleSx, minWidth: 0 }}>{top.label}</Typography>
          <Typography sx={{ fontSize: `${skin.FS_FIGURE}px`, fontWeight: 700, lineHeight: 1.1, color: 'customColors.Tertiary', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
            {top.count.toLocaleString()}
          </Typography>
        </Box>
        <Typography sx={{ ...skin.bodySx, color: skin.MUTED, mt: '2px' }}>{`${pct(top.count)} of ${total.toLocaleString()} ${noun}`}</Typography>
      </Box>
      )}
      {/* rows: no rank numbers (user call 2026-12-12); each row a full tap target — 48px tall,
          hairline between, chevron when it opens records */}
      <Box sx={{ display: 'flex', flexDirection: 'column', mt: `-${skin.GAP_XS}px` }}>
        {shown.map((r, i) => (
          <Box
            key={r.key}
            {...pressProps(onOpen ? () => onOpen(r.key) : undefined)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: `${skin.CARD_PAD}px`,
              minWidth: 0,
              minHeight: 48,
              borderTop: i ? `1px solid ${skin.HAIR}` : 'none',
              cursor: onOpen ? 'pointer' : 'default'
            }}
          >
            <Typography sx={{ ...skin.bodySx, flex: 1, ...skin.ellipsisSx }}>{r.label}</Typography>
            <Typography sx={{ ...skin.bodySx, fontWeight: 700, color: skin.INK, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>{r.count.toLocaleString()}</Typography>
            <Box sx={{ minWidth: 44, textAlign: 'center', flexShrink: 0, px: `${skin.GAP_SM}px`, py: '2px', borderRadius: `${skin.GAP_XS}px`, bgcolor: skin.FIELD_BG }}>
              <Typography sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 500, color: skin.MUTED, fontVariantNumeric: 'tabular-nums' }}>{pct(r.count)}</Typography>
            </Box>
            {onOpen && (
              <Box component='span' sx={{ display: 'flex', flexShrink: 0, color: 'customColors.Outline', ml: `-${skin.GAP_XS}px` }}>
                <Icon icon='mdi:chevron-right' fontSize={20} />
              </Box>
            )}
          </Box>
        ))}
      </Box>
      {rest.length > CAP && (
        <Box {...pressProps(() => setAll(v => !v))} sx={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
          <Typography sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 600, color: skin.TAB_LINE_INK }}>{all ? 'View less' : `View all ${sorted.length}`}</Typography>
        </Box>
      )}
    </Box>
  )
}
