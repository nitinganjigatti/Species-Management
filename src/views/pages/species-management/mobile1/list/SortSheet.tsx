'use client'

// SortSheet + SortButton — the phone "Sort by" (Mobile V1, 2026-12-09). Cards have no
// column headers to tap, so the sort keys move into the kit OptionSheet (the antz app's
// option sheet): one radio row per key; a tap picks, the tick shows, the sheet closes.
// SortButton = a "Sort ▾" drop chip in the ListControls row (max 2 chips per row — a
// screen that needs a third moves Sort into its filter sheet as a single-choice group).

import React, { useState } from 'react'
import { DropChip, OptionSheet } from 'src/views/pages/species-management/mobile1/detail/detailUi'

export interface SortOption<K extends string = string> {
  key: K
  label: string
}

/** Trigger = the kit DropChip: "Sort ▾" while the default key holds; once changed it shows
 *  the picked key in the set (dark) look. Owns only open/close state. */
export function SortButton<K extends string>({
  options,
  value,
  onChange,
  fill,
  defaultKey
}: {
  options: SortOption<K>[]
  value: K
  onChange: (k: K) => void
  /** Shares the controls row with the other drop chips. */
  fill?: boolean
  /** The resting key (default: the first option). */
  defaultKey?: K
}) {
  const [open, setOpen] = useState(false)
  const current = options.find(o => o.key === value)
  const changed = value !== (defaultKey ?? options[0]?.key)

  return (
    <>
      <DropChip
        label={changed && current ? current.label : 'Sort'}
        set={changed}
        onClick={() => setOpen(true)}
        fill={fill}
        ariaLabel={`Sort by${current ? `: ${current.label}` : ''}`}
      />
      <SortSheet open={open} onClose={() => setOpen(false)} options={options} value={value} onChange={onChange} />
    </>
  )
}

export function SortSheet<K extends string>({
  open,
  onClose,
  options,
  value,
  onChange
}: {
  open: boolean
  onClose: () => void
  options: SortOption<K>[]
  value: K
  onChange: (k: K) => void
}) {
  return (
    <OptionSheet
      open={open}
      onClose={onClose}
      title='Sort by'
      options={options.map(o => ({ value: o.key, label: o.label }))}
      value={value}
      onChange={onChange}
    />
  )
}
