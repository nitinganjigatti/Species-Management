'use client'

// Mobile V1 phone pass (2026-12-09) — the shared card grammar of the two death-list tabs
// (Mortality + Necropsy), carried over from the converted PopulationTab: each table row
// becomes the minimal AnimalIdCard (tag='mortality', real idn/idv > synth, ONE location
// line) over a 2-col label/value grid of what used to be the row's columns. Also the
// equal-width "Filters" control and the phone death-date value (+ the data-driven
// "Approximate" flag, same isApproxDeathDate rule as the kit's DeathDateCell).

import React from 'react'
import { Box, Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import type { LifecycleDeath } from 'src/types/species-management/detail'
import {
  AnimalCell,
  AnimalIdCard,
  HeroPhotoContext,
  idTypeLabel,
  isApproxDeathDate,
  synthAnimalIdentity
} from 'src/views/pages/species-management/mobile1/detail/detailUi'

/** One grid field under the card — label (12) over value (14). */
export interface DeathField {
  key: string
  label: string
  value: React.ReactNode
}

/** Plain one-line value; color/weight carry the old column's semantics. */
export const DeathValue: React.FC<{ children?: React.ReactNode; color?: string; weight?: number }> = ({ children, color, weight = 400 }) =>
  children == null || children === '' ? (
    <Typography sx={{ ...skin.bodySx, color: skin.DASH_INK }}>—</Typography>
  ) : (
    <Typography sx={{ ...skin.bodySx, ...skin.ellipsisSx, color: color || skin.INK2, fontWeight: weight }}>{children}</Typography>
  )

/** Date of death + the quiet "Approximate" line when the record is flagged (unchanged rule). */
export const DeathDateValue: React.FC<{ date: string; aid?: string; d?: string }> = ({ date, aid, d }) => (
  <Box sx={{ minWidth: 0 }}>
    <DeathValue>{date}</DeathValue>
    {isApproxDeathDate(aid, d) && (
      <Typography sx={{ ...skin.subSx, ...skin.ellipsisSx, color: 'customColors.neutralSecondary', fontStyle: 'italic' }}>
        Approximate
      </Typography>
    )}
  </Box>
)

/** One death record as a card: identity block + field grid. Tappable only when a details
 *  route exists (still unwired — rows stay non-navigational, same as the table). */
export const DeathCard: React.FC<{
  row: LifecycleDeath & { animal: string }
  cardShowsSite: boolean
  fields: DeathField[]
  last: boolean
  onOpen?: () => void
}> = ({ row, cardShowsSite, fields, last, onOpen }) => {
  const heroPhoto = React.useContext(HeroPhotoContext)

  const identity = (() => {
    // No-aid rows keep the classic cell — the card's identity synthesis needs an aid.
    if (!row.aid) return <AnimalCell name={row.animal} size={40} />
    const s = synthAnimalIdentity(row.aid)
    // Real identifiers beat synthesis: the sidecar's idn/idv pair leads with AID second.
    const identifiers =
      row.idn && row.idv
        ? [
            { label: idTypeLabel(row.idn), value: row.idv },
            { label: 'AID', value: row.aid }
          ]
        : s.identifiers

    return (
      // Minimal card (Population grammar): two identifiers + ONE location line — site
      // while the visible list spans sites, enclosure once one site is in scope.
      <AnimalIdCard
        identifiers={identifiers}
        enclosure={cardShowsSite ? undefined : row.e || s.enclosure}
        site={cardShowsSite ? row.s : undefined}
        tag='mortality' // death list: the maroon badge, never gender
        size={75}
        photo={s.hasPhoto ? heroPhoto?.src : undefined}
        photoPos={heroPhoto?.bgPos}
      />
    )
  })()

  return (
    <Box
      role={onOpen ? 'button' : undefined}
      onClick={onOpen}
      sx={{
        py: `${skin.CARD_PAD}px`,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        minWidth: 0,
        borderBottom: last ? 'none' : `1px solid ${skin.HAIR}`,
        cursor: onOpen ? 'pointer' : 'default'
      }}
    >
      {identity}
      {fields.length > 0 && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: `${skin.CARD_PAD}px`, rowGap: '8px' }}>
          {fields.map(f => (
            <Box key={f.key} sx={{ minWidth: 0 }}>
              <Typography sx={{ ...skin.subSx, ...skin.ellipsisSx }}>{f.label}</Typography>
              {f.value}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  )
}

/** Equal-width "Filters" control (Population's phone button) with the applied count. */
export const FiltersButton: React.FC<{ count: number; onClick: () => void }> = ({ count, onClick }) => (
  <Box
    role='button'
    onClick={onClick}
    sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '6px',
      px: '12px',
      height: skin.TAP,
      minWidth: 0,
      borderRadius: '999px',
      bgcolor: 'common.white',
      border: `1px solid ${skin.DROPDOWN_BORDER}`,
      cursor: 'pointer',
      userSelect: 'none',
      ...skin.cardPressSx,
      '&:hover': { bgcolor: skin.ROW_HOVER }
    }}
  >
    <Icon icon='mage:filter' fontSize='1.15rem' color={skin.INK2} style={{ flexShrink: 0 }} />
    <Typography sx={{ ...skin.bodySx, fontWeight: 500, whiteSpace: 'nowrap' }}>Filters</Typography>
    {count > 0 && (
      <Box
        sx={{
          minWidth: 20,
          height: 20,
          px: '4px',
          flexShrink: 0,
          borderRadius: '999px',
          display: 'grid',
          placeItems: 'center',
          fontSize: `${skin.FS_SUB}px`,
          fontWeight: 700,
          bgcolor: skin.ACCENT_FILL,
          color: 'common.white'
        }}
      >
        {count}
      </Box>
    )}
  </Box>
)

/** Site dropdown stretched to its equal-width cell (Population's wrapper). */
export const stretchSiteSx = { minWidth: 0, '& > .MuiBox-root': { width: '100%', justifyContent: 'space-between' } } as const
