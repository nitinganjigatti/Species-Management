'use client'

// Mobile V1 kit (2026-12-10) — the pieces a phone record card is made of when the record is
// NOT an animal (a lab request, a test, an egg, a litter, a fetus record). Animal records lead
// with the kit AnimalIdCard; these lead with RecordHead. Both sit in the `head` of the kit
// FigureCard (kit/FigureCard.tsx), so every record list reads as one family.
//   · RecordHead — leading 40px tile (an icon on the mint plate, or any glyph node such as
//     the egg mark) · the record's identifier 16/600 in the id ink · one quiet line under
//     it · optional `trailing` (a StatusChip) at the row's end.
//   · ToneText — an inline fact in its SEMANTIC ink (coral critical, green good, amber warn,
//     accent, dash for none) — colour = meaning, never emphasis.
//   · LinkText — an inline tappable fact (accent ink, underlined) inside a tappable card:
//     stops the card tap, grows its hit area to 44px tall without moving the line.
//   · CountRows — label · count rows (44px each, hairline between, chevron when tappable):
//     a ranked reason list without bars or derived shares.
//   · toneInk — the one tone → ink map (shared with ProfileStatsCard).

import React from 'react'
import { Box, Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { pressProps } from 'src/views/pages/species-management/mobile1/detail/detailUi'

export type RecordTone = 'neutral' | 'good' | 'critical' | 'warn' | 'accent' | 'muted'

export const toneInk = (tone: RecordTone = 'neutral'): string =>
  tone === 'good'
    ? skin.LIST_GREEN
    : tone === 'critical'
      ? skin.CORAL
      : tone === 'warn'
        ? skin.strokeOf(skin.TONE_FILL.warn)
        : tone === 'accent'
          ? skin.ACCENT_INK
          : tone === 'muted'
            ? skin.DASH_INK
            : skin.VALUE

export const RecordHead: React.FC<{
  title: React.ReactNode
  /** One quiet line under the identifier. */
  sub?: React.ReactNode
  /** Icon on the mint plate (default flask-free plain record glyph). */
  icon?: string
  /** Custom leading glyph (wins over `icon`), e.g. the egg mark. */
  leading?: React.ReactNode
  /** Row end — a StatusChip. */
  trailing?: React.ReactNode
}> = ({ title, sub, icon = 'mdi:file-document-outline', leading, trailing }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: `${skin.CARD_PAD}px`, width: '100%', minWidth: 0 }}>
    {leading ?? (
      <Box
        sx={{
          width: 40,
          height: 40,
          flexShrink: 0,
          borderRadius: `${skin.RADIUS}px`,
          bgcolor: 'customColors.displaybgPrimary',
          color: 'customColors.OnPrimaryContainer',
          display: 'grid',
          placeItems: 'center'
        }}
      >
        <Icon icon={icon} fontSize={20} />
      </Box>
    )}
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography sx={{ ...skin.cardHeadingSx, fontWeight: 600, color: skin.CARD_ID_INK, fontVariantNumeric: 'tabular-nums', ...skin.ellipsisSx, display: 'block' }}>
        {title}
      </Typography>
      {sub != null && sub !== '' && (
        <Typography sx={{ ...skin.bodySx, color: skin.MUTED, fontVariantNumeric: 'tabular-nums', ...skin.ellipsisSx, display: 'block' }}>{sub}</Typography>
      )}
    </Box>
    {trailing != null && <Box sx={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>{trailing}</Box>}
  </Box>
)

/** An inline fact in its semantic ink (weight 600). */
export const ToneText: React.FC<{ tone?: RecordTone; children: React.ReactNode }> = ({ tone = 'neutral', children }) => (
  <Box component='span' sx={{ color: toneInk(tone), fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
    {children}
  </Box>
)

/** An inline tappable fact inside a tappable card. */
export const LinkText: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <Box
    component='span'
    role='button'
    tabIndex={0}
    onClick={e => {
      e.stopPropagation()
      onClick()
    }}
    onKeyDown={e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        e.stopPropagation()
        onClick()
      }
    }}
    sx={{
      color: skin.ACCENT_INK,
      fontWeight: 600,
      textDecoration: 'underline',
      textUnderlineOffset: '3px',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      fontVariantNumeric: 'tabular-nums',
      // inline padding grows the hit area to ~44px tall without moving the line box
      py: `${skin.CARD_PAD}px`,
      my: `-${skin.CARD_PAD}px`
    }}
  >
    {children}
  </Box>
)

/** Facts joined into one quiet line with the bullet separator (falsy entries drop). */
export const factLine = (facts: React.ReactNode[]): React.ReactNode => {
  const kept = facts.filter(f => f != null && f !== false && f !== '')
  if (!kept.length) return null

  return kept.map((f, i) => (
    <React.Fragment key={i}>
      {i > 0 && ' · '}
      {f}
    </React.Fragment>
  ))
}

/** Label · count rows, 44px each; tappable rows carry the chevron. */
export const CountRows: React.FC<{
  rows: { key: string; label: React.ReactNode; value: number | string; onClick?: () => void }[]
}> = ({ rows }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
    {rows.map((r, i) => (
      <Box
        key={r.key}
        {...pressProps(r.onClick)}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: `${skin.CARD_PAD}px`,
          minHeight: skin.TAP,
          py: `${skin.GAP_SM}px`,
          borderTop: i === 0 ? 'none' : `1px solid ${skin.HAIR}`,
          ...(r.onClick && { cursor: 'pointer', ...skin.cardPressSx })
        }}
      >
        <Typography sx={{ ...skin.bodySx, flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{r.label}</Typography>
        <Typography sx={{ ...skin.bodySx, fontWeight: 700, color: skin.VALUE, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
          {typeof r.value === 'number' ? r.value.toLocaleString() : r.value}
        </Typography>
        {r.onClick && (
          <Box sx={{ display: 'flex', flexShrink: 0, color: 'customColors.Outline' }}>
            <Icon icon='mdi:chevron-right' fontSize={20} />
          </Box>
        )}
      </Box>
    ))}
  </Box>
)
