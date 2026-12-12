'use client'

// ═══════════════════════════════════════════════════════════════════════════════
// SpeciesCard — the antz MOBILE APP's standard species card, used AS IT IS
// (antz_mobile_app components/SpeciesCardComponent/SpeciesListCardComponent.tsx,
// list mode), ported to web 2026-12-09 on Nitin's call: "exact component … then below
// with one divider other details". ONE kit piece; screens pass data.
//
//   ┌───────┬──────────────────────────────┐
//   │       │ Common name              246 │  ← Antz_Minor_Medium 16/500 · total Antz_Minor_Title 16/600
//   │ photo │ Scientific name (italic)     │  ← Antz_Subtext_Regular 12/400 italic
//   │ 88px  │ [M - 12] [F - 10] [UD - 3]   │  ← sex chips, Antz_Strong 12, pad 4/8, radius 4
//   ├───────┴──────────────────────────────┤  ← `details` slot (optional; absent = the app card exactly)
//   │ …details…                            │
//   └──────────────────────────────────────┘
//
// App geometry kept 1:1: white card, 1px outlineVariant, radius 8 (Spacing.small),
// 4px gap photo→body (Spacing.mini), body padding 12 (Spacing.body), photo block 88 wide
// stretching the card's height on a neutral 10% wash, chips 8px below the names.
// Colours are the app's ROLES mapped to the antz theme tokens of the same value —
// no hex here (CLAUDE.md).
// ═══════════════════════════════════════════════════════════════════════════════

import React from 'react'
import { Box, Typography } from '@mui/material'
import { useTheme, alpha } from '@mui/material/styles'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { speciesPhotoOf } from 'src/views/pages/species-management/mobile1/list/speciesColumns'
import type { SpeciesRow } from 'src/views/pages/species-management/mobile1/list/speciesListing.utils'

const PHOTO_W = 88

export interface SpeciesCardProps {
  row: SpeciesRow
  onClick: () => void
  /** App `showArrow` — the › at the card's end. */
  showArrow?: boolean
  /** App `showCount` — the total on the title row. */
  showCount?: boolean
  /** Extra content under ONE hairline divider (screen-specific; the app card ends above it). */
  details?: React.ReactNode
  /** TRIAL (2026-12-11, uncommitted): navy card — theme OnSecondaryContainer fill, white inks. */
  dark?: boolean
  /** TRIAL: details run edge to edge (no card padding around them). */
  detailsBleed?: boolean
}

const SpeciesCard: React.FC<SpeciesCardProps> = ({ row, onClick, showArrow = false, showCount = true, details, dark = false, detailsBleed = false }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors
  const white = theme.palette.common.white
  const photo = speciesPhotoOf(row.image)
  const ink = dark ? white : cc.OnSurfaceVariant

  // The app's chip config — label, wash, ink (app: malechip/femalechip/undeterminedChip/indeterminedChip).
  const chips: { key: string; label: string; value: number; bg: string; fg: string }[] = [
    { key: 'male', label: 'M', value: row.male, bg: skin.mixOverWhite(cc.SecondaryContainer, 0.5), fg: cc.addPrimary },
    { key: 'female', label: 'F', value: row.female, bg: skin.mixOverWhite(cc.Tertiary, 0.3), fg: cc.Tertiary },
    { key: 'undetermined', label: 'UD', value: row.undetermined, bg: cc.SurfaceVariant, fg: cc.Error },
    { key: 'indeterminate', label: 'ID', value: Number(row.identified || 0), bg: skin.TABLE_HEAD_BG, fg: cc.OnPrimaryContainer }
  ]
  const shownChips = chips.filter(c => Number(c.value) > 0)

  const title = row.species_name || row.scientific_name || 'NA'
  const subtitle = row.scientific_name || 'NA'

  return (
    <Box
      role='button'
      tabIndex={0}
      onClick={onClick}
      onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && onClick()}
      sx={{
        bgcolor: 'common.white',
        ...(dark && { background: skin.BANNER_GRAD }), // TRIAL: the detail hero's ramp
        border: dark ? 'none' : `1px solid ${cc.OutlineVariant}`,
        borderRadius: `${skin.RADIUS}px`,
        overflow: 'hidden',
        cursor: 'pointer',
        minWidth: 0,
        ...skin.cardPressSx
      }}
    >
      {/* ── The app card, as it is ── */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px', minWidth: 0 }}>
        <Box
          sx={{
            // Fixed 88 square (user 2026-12-09) — never stretches with the card's content
            // (= the app's `cardHeightWidth` fixed mode).
            width: PHOTO_W,
            height: PHOTO_W,
            alignSelf: 'flex-start',
            // Inset from the card edge (user 2026-12-09: "give padding from container") — CARD_PAD on
            // top / bottom / start; the body's own 12 padding keeps the gap to the names.
            m: `${skin.CARD_PAD}px 0 ${skin.CARD_PAD}px ${skin.CARD_PAD}px`,
            flexShrink: 0,
            position: 'relative',
            overflow: 'hidden',
            borderRadius: `${skin.RADIUS}px`,
            bgcolor: dark ? alpha(white, 0.1) : skin.mixOverWhite(cc.neutralPrimary, 0.1), // app: neutralPrimary @ 10%
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {dark && !photo.real ? (
            // TRIAL: logomark recoloured through a mask — the image is the stencil, the fill is a theme token
            <Box
              role='img'
              aria-label={subtitle}
              sx={{
                width: 50,
                height: 50,
                bgcolor: white,
                maskImage: `url(${photo.src})`,
                WebkitMaskImage: `url(${photo.src})`,
                maskSize: 'contain',
                WebkitMaskSize: 'contain',
                maskRepeat: 'no-repeat',
                WebkitMaskRepeat: 'no-repeat',
                maskPosition: 'center',
                WebkitMaskPosition: 'center'
              }}
            />
          ) : (
            <Box
              component='img'
              src={photo.src}
              alt={subtitle}
              sx={
                photo.real
                  ? { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }
                  : { width: 50, height: 50, objectFit: 'contain', display: 'block' }
              }
            />
          )}
        </Box>

        <Box sx={{ flex: 1, minWidth: 0, p: '12px', pl: '8px' }}>{/* 4 row gap + 8 = 12 photo→text (user 2026-12-09; was 16) */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: shownChips.length ? 'flex-start' : 'center',
              gap: '8px'
            }}
          >
            <Box sx={{ flexShrink: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <Typography sx={{ fontSize: `${skin.FS_TITLE}px`, fontWeight: 500, color: ink, lineHeight: 1.3 }}>{title}</Typography>
              <Typography sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 400, color: dark ? alpha(white, 0.7) : ink, fontStyle: 'italic', ...skin.ellipsisSx }}>
                {subtitle}
              </Typography>
            </Box>
            {showCount && (
              <Typography sx={{ fontSize: `${skin.FS_TITLE}px`, fontWeight: 600, color: ink, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                {Number(row.population || 0).toLocaleString()}
              </Typography>
            )}
          </Box>

          {shownChips.length > 0 && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px 4px', pt: '4px', mt: '8px' }}>
              {shownChips.map(c => (
                <Box
                  key={c.key}
                  sx={{
                    px: '8px',
                    py: '4px',
                    borderRadius: '4px',
                    bgcolor: c.bg
                  }}
                >
                  <Typography sx={{ fontSize: `${skin.FS_SUB}px`, color: c.fg, fontWeight: 400, lineHeight: 1.3, fontVariantNumeric: 'tabular-nums' }}>
                    {`${c.label} - ${Number(c.value).toLocaleString()}`}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}
        </Box>

        {showArrow && (
          <Box sx={{ display: 'flex', alignItems: 'center', pr: '8px', flexShrink: 0 }}>
            <Icon icon='mdi:chevron-right' fontSize={24} color={ink} />
          </Box>
        )}
      </Box>

      {/* ── Below ONE divider: the screen's extra details ── */}
      {details && (
        <>
          {/* Inset divider (user 2026-12-09): stops CARD_PAD short of both edges, in the lighter
              SurfaceVariant (the theme's divider token) instead of the card's OutlineVariant border. */}
          {!dark && <Box aria-hidden sx={{ mx: `${skin.CARD_PAD}px`, height: '1px', bgcolor: cc.SurfaceVariant }} />}
          <Box sx={detailsBleed ? {} : { p: `${skin.CARD_PAD}px`, pt: dark ? 0 : `${skin.CARD_PAD}px` }}>{details}</Box>
        </>
      )}
    </Box>
  )
}

export default SpeciesCard

/** Species List details row: Sites · Enclosures · Births · Deaths — equal columns, label 12 / figure 14·600,
 *  births green, deaths coral, a genuine zero prints the pale dash. */
export const SpeciesCardStats: React.FC<{
  row: SpeciesRow
  dark?: boolean
  /** TRIAL: strip wash on the dark card — light = white 10%, dark = black 20%. */
  strip?: 'light' | 'dark' | 'white'
  /** TRIAL: strip runs the card's full width (pair with SpeciesCard detailsBleed). */
  fullWidth?: boolean
}> = ({ row, dark: darkCard = false, strip = 'dark', fullWidth = false }) => {
  // A white strip carries the light card's inks even on a dark card.
  const dark = darkCard && strip !== 'white'
  const theme = useTheme() as any
  const white = theme.palette.common.white
  const stats: { label: string; value: number; color: string }[] = [
    { label: 'Sites', value: (row.sites || []).length, color: dark ? white : skin.INK2 },
    { label: 'Enclosures', value: Number(row.enclosures || 0), color: dark ? white : skin.INK2 },
    { label: 'Births', value: Number(row.births || 0), color: dark ? theme.palette.customColors.PrimaryContainer : skin.LIST_GREEN },
    { label: 'Deaths', value: Number(row.deaths || 0), color: dark ? theme.palette.customColors.TertiaryContainer : skin.CORAL }
  ]

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
        columnGap: '8px',
        // TRIAL: inset glass panel on the dark card — white 10% wash + 18% hairline, items centred
        ...(darkCard && strip === 'white' && { bgcolor: 'common.white', p: `${skin.CARD_PAD}px` }),
        ...(dark && {
          bgcolor: strip === 'light' ? alpha(white, 0.1) : alpha(theme.palette.common.black, 0.2),
          ...(fullWidth
            ? { p: `${skin.CARD_PAD}px`, borderTop: `1px solid ${strip === 'light' ? alpha(white, 0.18) : skin.BANNER_CELL_HAIR}` }
            : {
                p: '8px',
                borderRadius: `${skin.RADIUS}px`,
                border: `1px solid ${strip === 'light' ? alpha(white, 0.18) : skin.BANNER_CELL_HAIR}`
              })
        })
      }}
    >
      {stats.map(s => (
        <Box key={s.label} sx={{ minWidth: 0, textAlign: dark ? 'center' : 'left' }}>
          <Typography sx={{ ...skin.subSx, ...skin.ellipsisSx, ...(dark ? { color: alpha(white, 0.7) } : {}) }}>{s.label}</Typography>
          <Typography
            sx={{
              fontSize: `${skin.FS_BODY}px`,
              fontWeight: s.value > 0 ? 600 : 400,
              lineHeight: 1.4,
              mt: '2px',
              fontVariantNumeric: 'tabular-nums',
              color: s.value > 0 ? s.color : skin.DASH_INK
            }}
          >
            {s.value > 0 ? s.value.toLocaleString() : '—'}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
