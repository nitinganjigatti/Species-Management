'use client'

// Mobile V1 phone pass (2026-12-09): the DetailTable is retired here — rows render as the
// minimal AnimalIdCard + a 2-col grid of the old columns (shared deathCards.tsx, same as
// Mortality), header sorting moved to a Sort sheet, one-row chips, equal-width status
// sub-tabs, CardPager keeps the 20-per-page paging. History of the iPad build below.
//
// iPad 3 Necropsy tab (2026-08-31, animal-card standard 2026-09-02) — the deaths viewed
// through the necropsy lens: only records with a necropsy status of Pending or Completed
// (NA excluded), as ONE SectionCard table on the Housing anatomy. Identity column is the
// standard AnimalIdCard (sticky, tag='mortality', real idn/idv > synth; Site column
// folded onto the card). Status counts print as a quiet caption under the header.
// Real data only — the sidecar carries just the status flag (no findings/date/vet);
// richer synthesized fields deferred until asked.
//
// Row tap → the app's necropsy-details screen (/necropsy/necropsy/[id] exists in this
// repo, but its [id] is a necropsy record id our demo data doesn't carry) — route left
// unwired via NECROPSY_DETAILS_ROUTE = null until the user confirms the id mapping.

import React, { useEffect, useMemo, useState } from 'react'
import { Box, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import type { LifecycleDeath, SpeciesLifecycle } from 'src/types/species-management/detail'
import SpeciesFilterSheet from 'src/views/pages/species-management/mobile1/SpeciesFilterSheet'
import { SearchPill, SiteFilterSelect, EmptyState, SectionCard } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { useSortableTable } from 'src/views/pages/species-management/mobile1/detail/useSortableTable'
import AppliedChipsRow from 'src/views/pages/species-management/mobile1/list/AppliedChipsRow'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import { SortButton } from 'src/views/pages/species-management/mobile1/list/SortSheet'
import {
  DeathCard,
  DeathDateValue,
  DeathValue,
  FiltersButton,
  stretchSiteSx
} from 'src/views/pages/species-management/mobile1/detail/tabs/deathCards'
import type { DeathField } from 'src/views/pages/species-management/mobile1/detail/tabs/deathCards'

// TODO(route): the necropsy module's detail page is /necropsy/necropsy/[id] but [id] is a
// necropsy record id — set the mapping here to make rows clickable.
const NECROPSY_DETAILS_ROUTE: ((aid: string) => string) | null = null

interface NecropsyTabProps {
  lifecycle?: SpeciesLifecycle | null
}

/* ── vocab (Circle of Life wording throughout) ───────────────────────────── */

const necStatusOf = (y?: string): 'Pending' | 'Completed' | 'NA' => (y === 'Completed' ? 'Completed' : y === 'Pending' ? 'Pending' : 'NA')

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2025-07-04" → "04 Jul 2025" (the dd MMM yyyy hard rule). */
const fmtDate = (iso?: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '')
  if (!m) return iso || '—'

  return `${m[3]} ${MONTHS[Number(m[2]) - 1] ?? m[2]} ${m[1]}`
}

const animalName = (e: LifecycleDeath) => e.idv || e.idn || (e.aid ? `Animal ${e.aid}` : 'Unknown')

/* ── phone Sort sheet (Mobile V1) — the keys the table headers sorted by ─────
   Key = "<row field>:<dir>", fed straight into useSortableTable's sort model. */
const NEC_SORTS = [
  { key: 'd:desc', label: 'Date of Death (newest)' },
  { key: 'd:asc', label: 'Date of Death (oldest)' },
  { key: 'animal:asc', label: 'Animal (A–Z)' },
  { key: 'm:asc', label: 'Cause of Death (A–Z)' },
  { key: 'status:asc', label: 'Necropsy (A–Z)' }
]

/* ── the tab ─────────────────────────────────────────────────────────────── */

const NecropsyTab: React.FC<NecropsyTabProps> = ({ lifecycle }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors as Record<string, string>
  // Widened at use so TS keeps the union (the const's literal null otherwise narrows to never).
  const detailsRoute = NECROPSY_DETAILS_ROUTE as ((aid: string) => string) | null

  // Necropsy scope: only deaths where a necropsy exists or is owed (NA = out of scope).
  const all = useMemo(() => (lifecycle?.deaths || []).filter(e => necStatusOf(e.y) !== 'NA'), [lifecycle])

  const [q, setQ] = useState('')
  const [site, setSite] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [extra, setExtra] = useState<Record<string, string[]>>({})

  // Status tabs (All · Pending · Completed) exist only when BOTH statuses are present —
  // single-status species get a quiet ledger line instead (tabs over one pile are noise).
  const [statusTab, setStatusTab] = useState<'all' | 'Pending' | 'Completed'>('all')
  const hasMix = useMemo(
    () => all.some(e => necStatusOf(e.y) === 'Pending') && all.some(e => necStatusOf(e.y) === 'Completed'),
    [all]
  )

  const sites = useMemo(() => Array.from(new Set(all.map(e => e.s).filter(Boolean))).sort() as string[], [all])
  const multiSite = sites.length > 1

  const scoped = useMemo(() => {
    const needle = q.trim().toLowerCase()

    return all.filter(e => {
      if (site && e.s !== site) return false
      if (needle && !`${animalName(e)} ${e.aid || ''}`.toLowerCase().includes(needle)) return false

      return true
    })
  }, [all, site, q])

  const facets = useMemo(() => {
    const count = (vals: (string | undefined)[]) => {
      const m = new Map<string, number>()
      vals.forEach(v => v && m.set(v, (m.get(v) || 0) + 1))

      return Array.from(m.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([value, n]) => ({ value, label: value, count: n }))
    }
    const years = count(scoped.map(e => String(e.d || '').slice(0, 4)).map(y => (/^\d{4}$/.test(y) ? y : undefined)))
      .sort((a, b) => b.value.localeCompare(a.value))

    // No Status facet — the status dimension belongs to the All/Pending/Completed tabs.
    return [
      { key: 'year', label: 'Year', options: years },
      { key: 'cause', label: 'Cause of Death', options: count(scoped.map(e => e.m)) }
    ]
  }, [scoped])

  const filtered = useMemo(
    () =>
      scoped.filter(e => {
        const sel = (k: string) => extra[k] || []
        if (sel('year').length && !sel('year').includes(String(e.d || '').slice(0, 4))) return false
        if (sel('cause').length && !sel('cause').includes(e.m || '')) return false

        return true
      }),
    [scoped, extra]
  )

  const data = useMemo(
    () =>
      filtered
        .filter(e => statusTab === 'all' || necStatusOf(e.y) === statusTab)
        .map(e => ({
          ...e,
          animal: animalName(e),
          date: fmtDate(e.d),
          status: necStatusOf(e.y)
        })),
    [filtered, statusTab]
  )

  const table = useSortableTable(data, { field: 'd', sort: 'desc' }, 20)

  // Tab switches land on page 1 — a kept page index can outrun the shorter pile.
  const { setPaginationModel } = table
  useEffect(() => {
    setPaginationModel((p: any) => ({ ...p, page: 0 }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusTab])

  const pending = useMemo(() => filtered.filter(e => necStatusOf(e.y) === 'Pending').length, [filtered])
  const completed = filtered.length - pending

  const filterCount = Object.values(extra).reduce((n, v) => n + v.length, 0)

  const chips: { key: string; label: string; onClear: () => void }[] = [
    ...(site ? [{ key: 'site', label: site, onClear: () => setSite(null) }] : []),
    ...Object.entries(extra).flatMap(([k, vals]) =>
      vals.map(v => ({
        key: `${k}:${v}`,
        label: v,
        onClear: () => setExtra(prev => ({ ...prev, [k]: (prev[k] || []).filter(x => x !== v) }))
      }))
    )
  ]

  /* ── cards (Mobile V1 phone pass) — the table columns become the card's 2-col field
     grid, same colours / weights per field as the old cells ───────────────────── */

  // Card shows site only when the visible list spans >1 site (hard site rule).
  const cardShowsSite = multiSite && !site

  const fieldsOf = (r: (typeof data)[number]): DeathField[] => [
    { key: 'd', label: 'Date of Death', value: <DeathDateValue date={r.date} aid={r.aid} d={r.d} /> },
    {
      key: 'status',
      label: 'Necropsy',
      value: (
        <DeathValue color={r.status === 'Completed' ? theme.palette.primary.dark : theme.palette.warning.main} weight={600}>
          {r.status}
        </DeathValue>
      )
    },
    {
      key: 'm',
      label: 'Cause of Death',
      value: (
        <DeathValue color={cc.Tertiary} weight={600}>
          {r.m}
        </DeathValue>
      )
    }
  ]

  /* ── controls — Population's phone header ─────────────────────────────────── */

  const siteFilterCtl = multiSite && (
    // THE standard site dropdown (2026-09-02): bottom-sheet picker with per-site counts
    <Box sx={stretchSiteSx}>
      <SiteFilterSelect
        sites={sites.map(name => ({ site: name, caption: `${all.filter(e => e.s === name).length.toLocaleString()} records` }))}
        value={site}
        onChange={v => setSite(v)}
        allCaption={`${all.length.toLocaleString()} records`}
      />
    </Box>
  )

  // Sort sheet = the keys the table headers sorted by (field:dir into useSortableTable).
  const sortValue = `${table.sortModel[0]?.field}:${table.sortModel[0]?.sort}`
  const sortCtl = (
    <SortButton
      iconOnly
      options={NEC_SORTS}
      value={NEC_SORTS.some(o => o.key === sortValue) ? sortValue : NEC_SORTS[0].key}
      onChange={k => {
        const [field, sort] = k.split(':')
        table.handleSortModel([{ field, sort: sort as 'asc' | 'desc' }])
      }}
    />
  )

  const titleText = `Necropsies · ${table.total.toLocaleString()}`

  // Status control: with a MIX of statuses → equal-width underline sub-tabs with live
  // counts; single-status species → one quiet ledger line.
  const statusLine = hasMix ? (
    <Box sx={{ ...skin.equalRowSx, gap: 0, borderBottom: `1px solid ${skin.HAIR}`, mb: `${skin.CARD_PAD}px` }}>
      {(
        [
          { key: 'all', label: 'All', count: filtered.length },
          { key: 'Pending', label: 'Pending', count: pending },
          { key: 'Completed', label: 'Completed', count: completed }
        ] as const
      ).map(t => {
        const on = statusTab === t.key

        return (
          <Box
            key={t.key}
            onClick={() => setStatusTab(t.key)}
            role='tab'
            aria-selected={on}
            sx={{
              minWidth: 0,
              minHeight: skin.TAP,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: '-1px',
              borderBottom: '2.5px solid',
              borderColor: on ? theme.palette.primary.main : 'transparent',
              transition: skin.phoneTransition(['border-color', 'color']),
              cursor: 'pointer'
            }}
          >
            <Typography
              sx={{
                ...skin.bodySx,
                ...skin.ellipsisSx,
                fontWeight: 600,
                color: on ? theme.palette.primary.dark : cc.neutralSecondary,
                transition: skin.phoneTransition(['color'])
              }}
            >
              {t.label} ({t.count.toLocaleString()})
            </Typography>
          </Box>
        )
      })}
    </Box>
  ) : (
    <Typography sx={{ ...skin.bodySx, color: skin.FAINT, mb: `${skin.CARD_PAD}px` }}>
      All {filtered.length.toLocaleString()} necropsies{' '}
      <Box
        component='span'
        sx={{ color: pending ? theme.palette.warning.main : theme.palette.primary.dark, fontWeight: 600 }}
      >
        {pending ? 'pending' : 'completed'}
      </Box>
    </Typography>
  )

  if (!all.length) {
    return (
      <SectionCard title='Necropsies' sx={{ p: `${skin.CARD_PAD}px` }}>
        <EmptyState message='No necropsies recorded for this species' />
      </SectionCard>
    )
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
      <SectionCard sx={{ p: `${skin.CARD_PAD}px` }}>
        {/* Header: title + Sort → search (own row) → Site | Filters (equal) → one-row chips */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px', mb: `${skin.CARD_PAD}px` }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minWidth: 0 }}>
            <Typography sx={{ ...skin.titleSx, ...skin.ellipsisSx }}>{titleText}</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>{sortCtl}</Box>
          </Box>
          <SearchPill value={q} onChange={setQ} placeholder='Search animals…' sx={{ width: '100%' }} />
          <Box sx={skin.equalRowSx}>
            {siteFilterCtl}
            <FiltersButton count={filterCount} onClick={() => setSheetOpen(true)} />
          </Box>
          {chips.length > 0 && (
            <AppliedChipsRow
              chips={chips.map(c => ({ id: c.key, label: c.label, onRemove: c.onClear }))}
              onClearAll={() => {
                setSite(null)
                setExtra({})
              }}
            />
          )}
        </Box>

        {statusLine}

        {table.total ? (
          <Box sx={{ borderTop: `1px solid ${skin.HAIR}` }}>
            {table.rows.map((r, i) => (
              <DeathCard
                key={r.id}
                row={r}
                cardShowsSite={cardShowsSite}
                fields={fieldsOf(r)}
                last={i === table.rows.length - 1}
                onOpen={detailsRoute && r.aid ? () => window.location.assign(detailsRoute(r.aid as string)) : undefined}
              />
            ))}
          </Box>
        ) : (
          <EmptyState message='No necropsies match your filters' />
        )}

        {table.total > table.paginationModel.pageSize && (
          <Box sx={{ pt: `${skin.CARD_PAD}px`, borderTop: `1px solid ${skin.HAIR}` }}>
            <CardPager total={table.total} paginationModel={table.paginationModel} onChange={table.setPaginationModel} />
          </Box>
        )}
      </SectionCard>

      <SpeciesFilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title='Filters'
        sections={facets}
        selected={extra}
        onApply={setExtra}
      />
    </Box>
  )
}

export default NecropsyTab
