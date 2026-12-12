'use client'

// Mobile V1 kit (2026-12-11) — the stock reconciliation grammar (Ledger → Reconciliation;
// user-designed after the research pass):
//   StockHero  — CLOSING STOCK caps label · the one hero figure · a proportional sex bar with
//                its legend · under a hairline, the In / Out / Net row (SplitCells).
//   EventCard  — title left, its total right (semantic ink) · sex chips with counts under
//                it (no divider, user 2026-12-11). One white card per event.
//   SexChips   — the app's canonical sex chips (antz_mobile_app components/GenderChipComponents.tsx,
//                shared by EnclosureInmateCard / EggListNew / Fetus / SpeciesWiseList / EnclosureHistory
//                cards): washes + inks at full token value, 12px, 4px corners; zero classes never print.

import React from 'react'
import { Box, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { CardListItem, pressProps } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { SplitCells } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import type { SplitCell } from 'src/views/pages/species-management/mobile1/kit/FigureCard'

export type SexKey = 'male' | 'female' | 'undetermined' | 'indetermined' | 'group'

/** The app's sex palette — wash + ink per class (= app GenderChipComponents), all theme tokens. */
export const useSexPalette = (): Record<SexKey, { bg: string; fg: string; bar: string }> => {
  const cc = (useTheme() as any).palette.customColors

  return {
    male: { bg: cc.SecondaryContainer, fg: cc.OnSecondaryContainer, bar: cc.addPrimary },
    female: { bg: cc.ErrorContainer, fg: cc.rusticRed, bar: cc.Tertiary },
    undetermined: { bg: cc.displaybgSecondary, fg: cc.Error, bar: cc.Error },
    indetermined: { bg: cc.displaybgSecondary, fg: cc.OnSurfaceVariant, bar: cc.Outline },
    group: { bg: cc.antzSecondaryBg, fg: cc.SecondaryDark, bar: cc.SecondaryDark }
  }
}

export interface SexChipItem {
  key: SexKey
  label: string
  /** Printed as given (a count, or a signed change). */
  value: string
  onClick?: () => void
}

export const SexChips: React.FC<{ items: SexChipItem[] }> = ({ items }) => {
  const pal = useSexPalette()
  if (!items.length) return null

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: `${skin.GAP_SM}px`, minWidth: 0 }}>
      {items.map(c => (
        <Box
          key={c.key}
          {...pressProps(c.onClick, true)}
          sx={{
            position: 'relative',
            px: `${skin.GAP_SM}px`,
            py: `${skin.GAP_XS}px`,
            borderRadius: `${skin.GAP_XS}px`,
            bgcolor: pal[c.key].bg,
            ...(c.onClick && {
              cursor: 'pointer',
              ...skin.cardPressSx,
              // 44px hit area without growing the chip
              '&::after': { content: '""', position: 'absolute', left: 0, right: 0, top: -6, bottom: -6 }
            })
          }}
        >
          <Typography sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 500, lineHeight: 1.3, color: pal[c.key].fg, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
            {`${c.label} ${c.value}`}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}

/** EventCard — one white card per event: title + total, sex chips under it (no divider). */
export const EventCard: React.FC<{
  title: string
  /** The event total; null = a silence (a reclass moves animals between sexes, net 0). */
  figure: string | null
  figureColor?: string
  chips: SexChipItem[]
  onClick?: () => void
}> = ({ title, figure, figureColor, chips, onClick }) => (
  <CardListItem onClick={onClick} sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.CARD_PAD}px` }}>
    <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: `${skin.CARD_PAD}px`, minWidth: 0 }}>
      <Typography sx={{ ...skin.cardHeadingSx, ...skin.ellipsisSx }}>{title}</Typography>
      {figure != null && (
        <Typography sx={{ fontSize: `${skin.FS_TITLE}px`, fontWeight: 600, lineHeight: 1.3, fontVariantNumeric: 'tabular-nums', color: figureColor ?? skin.VALUE, whiteSpace: 'nowrap' }}>
          {figure}
        </Typography>
      )}
    </Box>
    <SexChips items={chips} />
  </CardListItem>
)

export interface StockBarPart {
  key: SexKey
  label: string
  value: number
  onClick?: () => void
}

/** StockHero — the verdict: caps label, hero figure, proportional sex bar + legend, then
 *  the In / Out / Net row under a hairline. `empty` replaces the bar when nothing is held. */
export const StockHero: React.FC<{
  label: string
  figure: string
  figureColor?: string
  parts: StockBarPart[]
  stats?: SplitCell[]
  empty?: string
  onClick?: () => void
}> = ({ label, figure, figureColor, parts, stats, empty, onClick }) => {
  const pal = useSexPalette()
  const live = parts.filter(p => p.value > 0)
  const sum = live.reduce((a, p) => a + p.value, 0)

  return (
    <CardListItem onClick={onClick} sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.CARD_PAD}px` }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.GAP_XS}px` }}>
        <Typography sx={{ ...skin.subSx, fontWeight: 700, letterSpacing: skin.TRACK_CAPS, textTransform: 'uppercase' }}>{label}</Typography>
        <Typography sx={{ fontSize: `${skin.FS_FIGURE_HERO}px`, fontWeight: 700, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums', color: figureColor ?? skin.CARD_ID_INK }}>
          {figure}
        </Typography>
      </Box>

      {sum > 0 ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.GAP_SM}px` }}>
          {/* proportional sex bar — a tiny share keeps a 3px sliver */}
          <Box sx={{ display: 'flex', gap: '2px', height: skin.GAP_SM, borderRadius: `${skin.GAP_XS}px`, overflow: 'hidden' }}>
            {live.map(p => (
              <Box key={p.key} sx={{ flexGrow: p.value, flexBasis: 0, minWidth: 3, bgcolor: pal[p.key].bar }} />
            ))}
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: `${skin.CARD_PAD}px`, rowGap: `${skin.GAP_XS}px` }}>
            {live.map(p => (
              <Box
                key={p.key}
                {...pressProps(p.onClick, true)}
                sx={{
                  position: 'relative',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: `${skin.GAP_XS}px`,
                  ...(p.onClick && { cursor: 'pointer', '&::after': { content: '""', position: 'absolute', inset: '-12px -4px' } })
                }}
              >
                <Box aria-hidden sx={{ width: skin.GAP_SM, height: skin.GAP_SM, borderRadius: '2px', bgcolor: pal[p.key].bar }} />
                <Typography sx={{ ...skin.subSx }}>{p.label}</Typography>
                <Typography sx={{ fontSize: `${skin.FS_BODY}px`, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: skin.VALUE }}>
                  {p.value.toLocaleString()}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      ) : (
        empty && <Typography sx={{ ...skin.bodySx, color: skin.MUTED }}>{empty}</Typography>
      )}

      {stats && stats.length > 0 && (
        <Box sx={{ borderTop: '1px solid', borderColor: 'customColors.SurfaceVariant', pt: `${skin.CARD_PAD}px` }}>
          <SplitCells cells={stats} columns={stats.length} />
        </Box>
      )}
    </CardListItem>
  )
}
