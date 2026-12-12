'use client'

// Mobile V1 kit (2026-12-10) — the enclosure grammar shared by Housing and Enclosure
// Demographics, so both tabs read as ONE system:
//   EnclosureCard — one count row (enclosure / section / site) as a FigureCard: name on top,
//     ONE quiet line (composition · site, only the parts that apply), the Total figure, and
//     the module's FULL sex anatomy M · F · UD · ID · G under a hairline.
//   EnclosureAnimalsSheet — the animals in one enclosure (search + the standard animal card
//     rows), reconciled against the row's counts by kit enclosureAnimalsOf.

import React, { useEffect, useMemo, useState } from 'react'
import { useTheme } from '@mui/material/styles'
import { Box } from '@mui/material'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import type { AnimalRecord } from 'src/types/species-management/detail'
import {
  DrillSheet,
  EmptyState,
  enclosureAnimalsOf,
  RealAnimalCardRow,
  SearchPill
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { FigureCard, SplitCells, sexSplitCells } from 'src/views/pages/species-management/mobile1/kit/FigureCard'

export const EnclosureCard: React.FC<{
  name: string
  /** Quiet-line parts (composition, site, "N enclosures") — empty parts drop out. */
  facts?: (string | null | undefined | false)[]
  total: number
  male: number
  female: number
  ud: number
  ind: number
  grp: number
  onClick?: () => void
}> = ({ name, facts = [], total, onClick, ...split }) => {
  const line = facts.filter(Boolean).join(' · ')

  return (
    <FigureCard
      title={name}
      lines={[line]}
      figure={total > 0 ? total.toLocaleString() : '—'}
      figureColor={total > 0 ? skin.LIST_GREEN : skin.DASH_INK}
      onClick={onClick}
      details={<SplitCells cells={sexSplitCells(split)} />}
    />
  )
}

export const EnclosureAnimalsSheet: React.FC<{
  open: boolean
  site?: string
  enclosure?: string
  counts?: { male: number; female: number; unsexed: number }
  animals: AnimalRecord[]
  onClose: () => void
  /** Stack over another sheet (sheet #2). */
  stacked?: boolean
}> = ({ open, site, enclosure, counts, animals, onClose, stacked }) => {
  const theme = useTheme() as any
  const [q, setQ] = useState('')
  useEffect(() => {
    if (open) setQ('')
  }, [open, enclosure])

  const list = useMemo(() => enclosureAnimalsOf(animals, site, enclosure, counts), [animals, site, enclosure, counts])
  const query = q.trim().toLowerCase()
  const filtered = query
    ? list.filter(a => `${a.name || ''} ${a.antzId} ${a.ring || ''} ${a.chip || ''}`.toLowerCase().includes(query))
    : list

  return (
    <DrillSheet
      open={open}
      onClose={onClose}
      size='md'
      zIndex={stacked ? theme.zIndex.modal + 4 : undefined}
      title={enclosure}
      eyebrow={[site, `${list.length} animal${list.length === 1 ? '' : 's'}`].filter(Boolean).join('  ·  ')}
    >
      <SearchPill ground value={q} onChange={setQ} placeholder='Search animals…' sx={{ width: '100%', mb: `${skin.STACK_GAP}px` }} />

      {filtered.length ? (
        // the animal card is the ONLY card here — no white card behind it (user call 2026-12-12)
        <Box sx={{ minWidth: 0 }}>
          {filtered.map((a, i) => (
            <RealAnimalCardRow key={a.antzId || i} a={a} last={i === filtered.length - 1} />
          ))}
        </Box>
      ) : (
        <EmptyState message={list.length ? 'No animals match your search' : 'No animal records for this enclosure'} />
      )}
    </DrillSheet>
  )
}
