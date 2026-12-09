'use client'

// ═══════════════════════════════════════════════════════════════════════════════
// SpeciesCard — Mobile V1's phone replacement for one Species List table row
// (2026-12-09). ONE kit piece; the list passes data only.
//
//   ┌ photo · Common name  ● EN ················· › ┐
//   │         Scientific name                       │
//   │ M 12 · F 10 · U 3 · T 25                       │
//   ├───────────────────────────────────────────────┤
//   │ Sites   Enclosures   Births   Deaths           │  ← label + figure cells
//   └───────────────────────────────────────────────┘
//
// Same data and colour grammar as the iPad table: T bold list-green, births list-green,
// deaths coral, a genuine zero prints the pale dash. Everything else (CITES, Paired,
// Sexed %, Chip %, Class) stays behind the tap into the detail page.
// ═══════════════════════════════════════════════════════════════════════════════

import React from 'react'
import { Box, Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { iucnMark, speciesPhotoOf } from 'src/views/pages/species-management/mobile1/list/speciesColumns'
import type { SpeciesRow } from 'src/views/pages/species-management/mobile1/list/speciesListing.utils'

const PHOTO = 48

const SpeciesCard: React.FC<{ row: SpeciesRow; onClick: () => void }> = ({ row, onClick }) => {
  const photo = speciesPhotoOf(row.image)
  const n = (v: number) => Number(v || 0).toLocaleString()

  // M · F · U · T — letters quiet, figures ink; unsexed keeps the darker ink only when > 0
  // (the number an operator acts on), total bold list-green.
  const sex = (letter: string, v: number, color: string, weight = 500) => (
    <Box component='span' sx={{ display: 'inline-flex', alignItems: 'baseline', gap: '4px', whiteSpace: 'nowrap' }}>
      <Box component='span' sx={{ ...skin.subSx }}>
        {letter}
      </Box>
      <Box component='span' sx={{ fontSize: `${skin.FS_BODY}px`, fontWeight: weight, color, fontVariantNumeric: 'tabular-nums' }}>
        {n(v)}
      </Box>
    </Box>
  )
  const dot = (
    <Box component='span' aria-hidden sx={{ ...skin.subSx, color: skin.DASH_INK }}>
      ·
    </Box>
  )

  const stats: { label: string; value: number; color: string }[] = [
    { label: 'Sites', value: (row.sites || []).length, color: skin.INK2 },
    { label: 'Enclosures', value: Number(row.enclosures || 0), color: skin.INK2 },
    { label: 'Births', value: Number(row.births || 0), color: skin.LIST_GREEN },
    { label: 'Deaths', value: Number(row.deaths || 0), color: skin.CORAL }
  ]

  return (
    <Box
      role='button'
      tabIndex={0}
      onClick={onClick}
      onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && onClick()}
      sx={{
        ...skin.phoneCardSx,
        display: 'flex',
        flexDirection: 'column',
        gap: `${skin.CARD_PAD}px`,
        minWidth: 0,
        cursor: 'pointer',
        ...skin.cardPressSx,
        '&:hover': { backgroundColor: skin.ROW_HOVER }
      }}
    >
      {/* identity */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: `${skin.CARD_PAD}px`, minWidth: 0 }}>
        <Box
          component='img'
          src={photo.src}
          alt={row.scientific_name || row.species_name || ''}
          sx={{
            width: PHOTO,
            height: PHOTO,
            flexShrink: 0,
            display: 'block',
            borderRadius: `${skin.RADIUS}px`,
            bgcolor: skin.mixOverWhite(skin.LIST_GREEN, 0.09),
            objectFit: photo.real ? 'cover' : 'contain',
            p: photo.real ? 0 : '6px'
          }}
        />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
            <Typography sx={{ ...skin.cardHeadingSx, ...skin.ellipsisSx }}>{row.species_name || '—'}</Typography>
            {iucnMark(row.iucn, `${skin.FS_SUB}px`)}
          </Box>
          {row.scientific_name && (
            <Typography sx={{ ...skin.subSx, ...skin.ellipsisSx, fontStyle: 'italic', mt: '2px' }}>{row.scientific_name}</Typography>
          )}
        </Box>
        <Icon icon='mdi:chevron-right' fontSize='1.25rem' color={skin.DASH_INK} style={{ flexShrink: 0 }} />
      </Box>

      {/* M · F · U · T on one line (wraps rather than overflowing on very large counts) */}
      <Box sx={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: '8px', rowGap: '2px' }}>
        {sex('M', row.male, skin.MUTED)}
        {dot}
        {sex('F', row.female, skin.MUTED)}
        {dot}
        {sex('U', row.undetermined, row.undetermined > 0 ? skin.INK2 : skin.DASH_INK)}
        {dot}
        {sex('T', row.population, skin.LIST_GREEN, 700)}
      </Box>

      {/* Sites · Enclosures · Births · Deaths — label + figure, 4 across (fits 390) */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          borderTop: `1px solid ${skin.HAIR}`,
          pt: `${skin.CARD_PAD}px`
        }}
      >
        {stats.map((s, i) => (
          <Box
            key={s.label}
            sx={{ minWidth: 0, pl: i === 0 ? 0 : '8px', borderLeft: i === 0 ? 'none' : `1px solid ${skin.HAIR}` }}
          >
            <Typography sx={{ ...skin.subSx, ...skin.ellipsisSx }}>{s.label}</Typography>
            <Typography
              sx={{
                fontSize: `${skin.FS_TITLE}px`,
                fontWeight: s.value > 0 ? 600 : 400,
                lineHeight: 1.3,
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
    </Box>
  )
}

export default SpeciesCard
