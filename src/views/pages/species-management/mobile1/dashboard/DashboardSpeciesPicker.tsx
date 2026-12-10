'use client'

import { useState } from 'react'
import { DropChip, OptionSheet } from 'src/views/pages/species-management/mobile1/detail/detailUi'

export interface SpeciesOption {
  id: number
  name: string
  scientific: string
}

/** Compact, searchable species picker styled to match the date-range Select. Empty = All species
 *  (dashboard stays in cross-species mode); picking one drops the dashboard into single-species mode.
 *  The options open in the kit OptionSheet (search over name + scientific name). */
export default function DashboardSpeciesPicker({
  options,
  value,
  onChange,
  fill
}: {
  options: SpeciesOption[]
  value: number | null
  onChange: (id: number | null) => void
  /** Shares its row (flex 1 1 auto) instead of sizing to its label. */
  fill?: boolean
}) {
  const [open, setOpen] = useState(false)
  const selected = value != null ? options.find(o => o.id === value) ?? null : null

  return (
    <>
      {/* Trigger = the kit DropChip (Mobile V1): dark fill once a species is picked. */}
      <DropChip label={selected?.name ?? 'All species'} set={selected != null} onClick={() => setOpen(true)} fill={fill} ariaLabel='Species' />
      <OptionSheet<number | null>
        open={open}
        onClose={() => setOpen(false)}
        title='Species'
        options={[
          { value: null, label: 'All species', all: true },
          ...options.map(o => ({ value: o.id as number | null, label: o.name, note: <i>{o.scientific}</i>, searchText: `${o.name} ${o.scientific}` }))
        ]}
        value={value}
        onChange={onChange}
        // 2,352 options — cap the rendered list so search stays snappy (as before).
        search={{ placeholder: 'Search species…', emptyText: 'No species match.', limit: 50 }}
      />
    </>
  )
}
