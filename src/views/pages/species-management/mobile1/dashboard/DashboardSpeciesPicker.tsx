'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { OptionSheet } from 'src/views/pages/species-management/mobile1/detail/detailUi'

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
  onChange
}: {
  options: SpeciesOption[]
  value: number | null
  onChange: (id: number | null) => void
}) {
  const [open, setOpen] = useState(false)
  const selected = value != null ? options.find(o => o.id === value) ?? null : null

  return (
    <>
      {/* Trigger keeps the pill-dropdown look (the Gender-pill grammar). */}
      <Box
        role='button'
        aria-label='Species'
        aria-haspopup='dialog'
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen(true)
          }
        }}
        sx={{
          width: 260,
          maxWidth: '100%',
          height: skin.CONTROL_H,
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '4px',
          pl: '14px',
          pr: '8px',
          bgcolor: 'background.paper',
          borderRadius: '999px',
          border: `1px solid ${skin.DROPDOWN_BORDER}`,
          cursor: 'pointer',
          userSelect: 'none',
          transition: skin.phoneTransition(['border-color', 'background-color']),
          '&:hover': { borderColor: skin.DROPDOWN_BORDER_HOVER, bgcolor: skin.ROW_HOVER }
        }}
      >
        <Typography sx={{ fontSize: '15px', fontWeight: 500, color: skin.INK2, ...skin.ellipsisSx }}>{selected?.name ?? 'All species'}</Typography>
        <Icon icon='mdi:chevron-down' fontSize='1.25rem' color={skin.INK2} style={{ flexShrink: 0 }} />
      </Box>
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
