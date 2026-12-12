'use client'

// Mobile V1 phone pass (2026-12-09) — the shared card grammar of the two death-list tabs
// (Mortality + Necropsy), carried over from the converted PopulationTab: each table row
// becomes the minimal AnimalIdCard (tag='mortality', real idn/idv > synth, ONE location
// line) over a 2-col label/value grid of what used to be the row's columns, each record its
// OWN white card (kit CardListItem inside a CardList). Also the phone death-date value
// (+ the data-driven "Approximate" flag, same isApproxDeathDate rule as the kit's DeathDateCell).

import React from 'react'
import { Box, Typography } from '@mui/material'
import { NecropsyStrip } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import type { LifecycleDeath } from 'src/types/species-management/detail'
import {
  AnimalCell,
  AnimalIdCard,
  CardListItem,
  HeroPhotoContext,
  idTypeLabel,
  isApproxDeathDate,
  synthAnimalIdentity,
  genderTagOf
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
const fmtDeathDate = (iso?: string) => {
  if (!iso) return null
  const d = new Date(iso)

  return isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const DeathCard: React.FC<{
  row: LifecycleDeath & { animal: string }
  cardShowsSite: boolean
  fields: DeathField[]
  /** Necropsy status — the card draws the app's NecropsyStrip along its foot. */
  necropsy?: string | null
  onOpen?: () => void
}> = ({ row, cardShowsSite, fields, necropsy, onOpen }) => {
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
        // the card's mortality condition owns the look: sex + death icon on the chip, the
        // orange Mortality date row, age pill on the photo, age + cause when expanded
        tag={genderTagOf(row.g)}
        mortalityDate={fmtDeathDate(row.d) ?? undefined}
        ageAtDeath={typeof row.a === 'number' ? row.a : undefined}
        causeOfDeath={row.m}
        size={75}
        photo={s.hasPhoto ? heroPhoto?.src : undefined}
        photoPos={heroPhoto?.bgPos}
      />
    )
  })()

  return (
    <CardListItem onClick={onOpen} sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
      {necropsy && (
        <Box sx={{ mx: `-${skin.CARD_PAD}px`, mb: `-${skin.CARD_PAD}px`, borderRadius: `0 0 ${skin.RADIUS}px ${skin.RADIUS}px`, overflow: 'hidden' }}>
          <NecropsyStrip status={necropsy} />
        </Box>
      )}
    </CardListItem>
  )
}
