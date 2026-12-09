'use client'

/**
 * LIVE BIRTH tab (2026-09-11, locked chat wireframe): the mammal sibling of the Eggs tab.
 *
 * - ONE range control on top (1Y|2Y|3Y|Custom — the CoL grammar) governs EVERYTHING:
 *   the SignalsBand counts, the Birth Rhythm chart and both tables. Site filter beside it.
 * - SignalsBand: BORN · ALIVE · LOST · LITTERS — label + figure only (no sub-texts,
 *   hard rule 2026-09-11); every live cell drills to its list.
 * - ONE table, two faces behind the kit ViewToggle (user call — undecided which wins):
 *   Births (baby-animal rows: card · born · mother · father · litter) and Mothers
 *   (per-mother rollup: card · litters · born · alive · lost · last birth).
 * - Parentage grammar: plain id when known, `Probable (N)` when probable (tap → candidate
 *   sheet), `Unknown` otherwise — the antz offspring semantics, nothing beyond.
 * - Stillbirth/Abortion ride the Births view as lifecycle tabs (fetus records, not animals).
 * - Sheets are the standard white ListSheet — NO dark banner (user call 2026-09-11).
 */

import React, { useMemo, useState } from 'react'
import { Box, Typography, useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import type { GridColDef, GridRenderCellParams } from '@mui/x-data-grid'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import {
  AnimalIdCard,
  HeroPhotoContext,
  synthAnimalIdentity,
  genderTagOf,
  ControlsRow,
  DetailTable,
  EmptyState,
  SearchPill,
  SectionCard,
  StatusChip,
  ViewToggle,
  YearLinesChart,
  ListSheet,
  ColumnSettingsSheet,
  UnderlineTabs
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import Icon from 'src/@core/components/icon'
import { CTRL_H, RangeSelect, yearItemsFor } from 'src/views/pages/species-management/mobile1/detail/tabs/CircleOfLifeTab'
import type { ColumnPref, ListRow, SheetView, YearSeries } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import SignalsBand from 'src/views/pages/species-management/mobile1/detail/tabs/medical/SignalsBand'
import { SiteFilterControl } from 'src/views/pages/species-management/mobile1/detail/tabs/MedicalTab'
import { useSortableTable } from 'src/views/pages/species-management/mobile1/detail/useSortableTable'
import type { BabyRecord, FetusRec, LitterRec, LiveBirths, ParentRef } from 'src/lib/api/species-management/breeding-births'
import type { AnimalRecord } from 'src/types/species-management/detail'

const cc = (theme: any) => theme.palette.customColors as Record<string, string>

const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// dd MMM yyyy — the module's hard date rule.
const fmtD = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)

  return isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

/* ── DATA-ONLY identity helpers (user call 2026-09-11 — nothing invented on this tab):
   real ring/chip + AID when the record has one, the real AID alone when it doesn't. ── */

const realIdentifiers = (aid: string, identifier?: string, idType?: string) => {
  const hasRealId = !!identifier && identifier !== aid
  if (!hasRealId) return [{ label: 'AID', value: aid }]
  const t = (idType || '').toLowerCase()
  const idLabel = t.includes('ring') ? 'Ring' : t.includes('chip') || t.includes('transponder') ? 'Chip' : idType || 'ID'

  return [
    { label: idLabel, value: identifier as string },
    { label: 'AID', value: aid }
  ]
}

const rowOfBaby = (b: BabyRecord, rec: AnimalRecord | undefined, showSite: boolean, withDate = true): ListRow => ({
  key: b.antzId,
  isAnimal: true,
  aid: b.antzId,
  tag: genderTagOf(b.sex),
  title: b.name && b.name !== b.antzId ? b.name : b.antzId,
  enclosure: b.enclosure,
  site: showSite ? b.site : undefined,
  identifiers: realIdentifiers(b.antzId, rec?.ring || rec?.chip || undefined, rec?.idType),
  caption: withDate ? fmtD(b.birthDate) : undefined,
  trailing: b.alive ? undefined : <StatusChip label='Dead' tone='error' />
})

const rowOfAdult = (aid: string, rec: AnimalRecord | undefined, showSite: boolean): ListRow => ({
  key: aid,
  isAnimal: true,
  aid,
  tag: rec ? genderTagOf(rec.gender) : undefined,
  title: rec?.name && rec.name !== aid ? rec.name : aid,
  enclosure: rec?.enclosure,
  site: showSite ? rec?.site : undefined,
  identifiers: realIdentifiers(aid, rec?.ring || rec?.chip || undefined, rec?.idType)
})

/** The litter bottom sheet — header IS the litter's short detail (user call 2026-09-11):
 *  size + date in the title, Born/Alive/sex counts/Site as stats, babies with state below. */
const litterSheetView = (
  l: { start: string; site?: string; alive: number; males: number; females: number; undetermined: number },
  members: BabyRecord[],
  byId: Record<string, AnimalRecord>,
  multiSite: boolean
): SheetView => ({
  title: `Litter of ${members.length} — ${fmtD(l.start)}`,
  icon: 'mdi:baby-face-outline',
  stats: [
    { label: 'Born', value: members.length },
    { label: 'Alive', value: l.alive },
    ...(l.males > 0 ? [{ label: 'M', value: l.males }] : []),
    ...(l.females > 0 ? [{ label: 'F', value: l.females }] : []),
    ...(l.undetermined > 0 ? [{ label: 'UD', value: l.undetermined }] : []),
    ...(l.site ? [{ label: 'Site', value: l.site }] : [])
  ],
  rows: members.map(b => rowOfBaby(b, byId[b.antzId], multiSite, false))
})

/* ── settings-driven data columns (platform rule: every table gets the picker) ── */

const BIRTH_COL_LABELS: Record<string, string> = {
  born: 'Born',
  mother: 'Mother',
  father: 'Father',
  litter: 'Litter',
  site: 'Site',
  enclosure: 'Enclosure'
}
const BIRTH_DEFAULT_COLS: ColumnPref[] = [
  { key: 'born', on: true },
  { key: 'mother', on: true },
  { key: 'father', on: true },
  { key: 'litter', on: true },
  // the card's 3rd row already carries the location
  { key: 'site', on: false },
  { key: 'enclosure', on: false }
]

const MOTHER_COL_LABELS: Record<string, string> = {
  litters: 'Litters',
  born: 'Born',
  alive: 'Alive',
  lost: 'Lost',
  probable: 'Probable',
  lastBirth: 'Last Birth',
  site: 'Site',
  enclosure: 'Enclosure'
}
const MOTHER_DEFAULT_COLS: ColumnPref[] = [
  { key: 'litters', on: true },
  { key: 'born', on: true },
  { key: 'alive', on: true },
  { key: 'lost', on: true },
  { key: 'probable', on: true },
  { key: 'lastBirth', on: true },
  { key: 'site', on: false },
  { key: 'enclosure', on: false }
]

const loadColPrefs = (store: string, defaults: ColumnPref[], labels: Record<string, string>): ColumnPref[] => {
  try {
    const raw = window.localStorage.getItem(store)
    if (!raw) return defaults
    const saved = (JSON.parse(raw) as ColumnPref[]).filter(p => labels[p.key] && typeof p.on === 'boolean')
    const missing = defaults.filter(d => !saved.some(p => p.key === d.key))

    return saved.length ? [...saved, ...missing] : defaults
  } catch {
    return defaults
  }
}

const BIRTH_PREFS_STORE = 'mobile1:livebirth:births:tableprefs:v1'
const MOTHER_PREFS_STORE = 'mobile1:livebirth:mothers:tableprefs:v1'

/* ------------------------------------------------------------------ sheets */

type SheetSpec =
  | { kind: 'babies'; mode: 'all' | 'alive' | 'dead' }
  | { kind: 'litters' }
  | { kind: 'litter'; litterId: string }
  | { kind: 'parents'; which: 'mother' | 'father'; ids: string[] }
  | { kind: 'month'; y: number; m: number }

/** Births-view lifecycle tabs — babies split by fate; fetus records ride as their own tabs. */
type BirthTabKey = 'alive' | 'dead' | 'stillbirth' | 'abortion'

/* ══════════════════════════════════════════════════════════════════════════════
   THE MOTHER PAGE (2026-09-11, the egg FemalePage grammar verbatim): tapping a
   mother row swaps the tab to her full page — Go Back row + her AnimalIdCard +
   stat cells in ONE card, then her birth events (litters + single births) as a
   table under Confirmed | Probable tabs. Probability is PER EVENT (user call):
   each probable row carries ITS OWN Probable (N); row tap → the litter bottom
   sheet whose header is the litter's short detail. The only overlay is ListSheet.
   ══════════════════════════════════════════════════════════════════════════════ */

interface MotherEvent {
  key: string
  litter?: LitterRec
  date: string
  site?: string
  babies: BabyRecord[]
  father: ParentRef
  motherRef: ParentRef
  confirmed: boolean
}

const MotherPage: React.FC<{ data: LiveBirths; motherId: string; onBack: () => void }> = ({ data, motherId, onBack }) => {
  const theme = useTheme() as any
  const c = cc(theme)
  const heroPhoto = React.useContext(HeroPhotoContext)
  const byId = data.animalsById
  const rec = byId[motherId]

  const [tab, setTabRaw] = useState<'confirmed' | 'probable' | null>(null)
  const [localSheet, setLocalSheet] = useState<SheetView | null>(null)

  /* her birth events — litters plus loose single births, confirmed vs probable */
  const events = useMemo(() => {
    const out: MotherEvent[] = []
    const babiesByLitter = new Map<string, BabyRecord[]>()
    data.babies.forEach(b => {
      if (!b.litterId) return
      const g = babiesByLitter.get(b.litterId)
      if (g) g.push(b)
      else babiesByLitter.set(b.litterId, [b])
    })
    data.litters.forEach(l => {
      const mine = l.mother.kind === 'known' && l.mother.ids[0] === motherId
      const maybe = l.mother.kind === 'probable' && l.mother.ids.includes(motherId)
      if (!mine && !maybe) return
      out.push({
        key: l.litterId,
        litter: l,
        date: l.start,
        site: l.site,
        babies: babiesByLitter.get(l.litterId) ?? [],
        father: l.father,
        motherRef: l.mother,
        confirmed: mine
      })
    })
    data.babies.forEach(b => {
      if (b.litterId) return
      const mine = b.mother.kind === 'known' && b.mother.ids[0] === motherId
      const maybe = b.mother.kind === 'probable' && b.mother.ids.includes(motherId)
      if (!mine && !maybe) return
      out.push({ key: `sb:${b.antzId}`, date: b.birthDate, site: b.site, babies: [b], father: b.father, motherRef: b.mother, confirmed: mine })
    })

    return out
  }, [data, motherId])

  const confirmed = events.filter(e => e.confirmed)
  const probable = events.filter(e => !e.confirmed)
  const confirmedBabies = confirmed.flatMap(e => e.babies)

  const eventTabs = [
    { key: 'confirmed' as const, label: 'Confirmed', n: confirmed.length },
    { key: 'probable' as const, label: 'Probable', n: probable.length }
  ].filter(t => t.n > 0)
  const activeTab = tab && eventTabs.some(t => t.key === tab) ? tab : eventTabs[0]?.key
  const tabEvents = useMemo(
    () => (activeTab === 'probable' ? probable : confirmed).map(e => ({ ...e, id: e.key, dateMs: new Date(e.date).getTime() })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events, activeTab]
  )
  const table = useSortableTable(tabEvents, { field: 'dateMs', sort: 'desc' }, 10)
  const multiSite = new Set(events.map(e => e.site).filter(Boolean)).size > 1

  const openEventSheet = (e: MotherEvent) => {
    const ms = new Set(e.babies.map(b => b.site).filter(Boolean)).size > 1
    if (e.litter) setLocalSheet(litterSheetView(e.litter, e.babies, byId, ms))
    else {
      const b = e.babies[0]
      setLocalSheet({
        title: `Single birth — ${fmtD(e.date)}`,
        icon: 'mdi:baby-face-outline',
        stats: [
          { label: 'Born', value: 1 },
          { label: 'Alive', value: b?.alive ? 1 : 0 },
          ...(e.site ? [{ label: 'Site', value: e.site }] : [])
        ],
        rows: e.babies.map(bb => rowOfBaby(bb, byId[bb.antzId], false, false))
      })
    }
  }

  const candidatesSheet = (which: 'mother' | 'father', ids: string[]) => {
    const ms = new Set(ids.map(idd => byId[idd]?.site).filter(Boolean)).size > 1
    setLocalSheet({
      title: which === 'mother' ? 'Probable Mothers' : 'Probable Fathers',
      icon: which === 'mother' ? 'mdi:gender-female' : 'mdi:gender-male',
      stats: [{ label: 'Candidates', value: ids.length }],
      rows: ids.map(idd => rowOfAdult(idd, byId[idd], ms))
    })
  }

  const refCell = (ref: ParentRef, which: 'mother' | 'father') => {
    if (ref.kind === 'known') {
      const r = byId[ref.ids[0]]

      return (
        <Typography sx={{ fontSize: '1rem', fontWeight: 600, color: c.OnSurfaceVariant, fontVariantNumeric: 'tabular-nums' }}>
          {r?.ring || r?.chip || ref.ids[0]}
        </Typography>
      )
    }
    if (ref.kind === 'probable') {
      return (
        <Typography
          onClick={ev => {
            ev.stopPropagation()
            candidatesSheet(which, ref.ids)
          }}
          sx={{ fontSize: '1rem', fontWeight: 600, color: skin.ACCENT_INK, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', whiteSpace: 'nowrap' }}
        >
          Probable ({ref.ids.length})
        </Typography>
      )
    }

    return <Typography sx={{ fontSize: '1rem', color: c.neutralSecondary }}>Unknown</Typography>
  }

  const cols: GridColDef[] = [
    {
      minWidth: 150,
      flex: 1,
      sortable: false,
      field: 'litterCol',
      headerName: 'Litter',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', fontWeight: 600, color: c.OnSurfaceVariant, whiteSpace: 'nowrap' }}>
          {(p.row as MotherEvent).litter ? `Litter of ${(p.row as MotherEvent).babies.length}` : 'Single birth'}
        </Typography>
      )
    },
    {
      minWidth: 150,
      flex: 1,
      field: 'dateMs',
      headerName: 'Date',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', fontWeight: 500, color: c.OnSurfaceVariant, fontVariantNumeric: 'tabular-nums' }}>
          {fmtD((p.row as MotherEvent).date)}
        </Typography>
      )
    },
    ...(multiSite
      ? [
          {
            minWidth: 170,
            flex: 1,
            sortable: false,
            field: 'site',
            headerName: 'Site',
            renderCell: (p: GridRenderCellParams) => (
              <Typography sx={{ fontSize: '1rem', color: p.row.site ? c.OnSurfaceVariant : c.neutralSecondary }}>{p.row.site || '—'}</Typography>
            )
          } as GridColDef
        ]
      : []),
    {
      minWidth: 150,
      flex: 1,
      sortable: false,
      field: 'fatherCol',
      headerName: 'Father',
      renderCell: (p: GridRenderCellParams) => refCell((p.row as MotherEvent).father, 'father')
    },
    // her own candidacy — PER EVENT (the whole point): rides only the probable rows
    ...(activeTab === 'probable'
      ? [
          {
            minWidth: 150,
            flex: 1,
            sortable: false,
            field: 'motherCol',
            headerName: 'Mother',
            renderCell: (p: GridRenderCellParams) => refCell((p.row as MotherEvent).motherRef, 'mother')
          } as GridColDef
        ]
      : []),
    {
      minWidth: 100,
      flex: 0.6,
      sortable: false,
      field: 'bornCol',
      headerName: 'Born',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{(p.row as MotherEvent).babies.length}</Typography>
      )
    }
  ]

  const statCells = [
    { label: 'Litters', value: confirmed.length, ink: skin.VALUE },
    { label: 'Born', value: confirmedBabies.length, ink: skin.VALUE },
    { label: 'Alive', value: confirmedBabies.filter(b => b.alive).length, ink: skin.LIST_GREEN },
    { label: 'Probable', value: probable.length, ink: skin.ACCENT_INK }
  ]

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* identity + stats as ONE card — the egg FemalePage header verbatim */}
      <SectionCard>
        <Box onClick={onBack} sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, mb: 4, cursor: 'pointer', ...skin.cardPressSx }}>
          <Icon icon='mdi:chevron-left' fontSize='1.5rem' color={skin.ACCENT_INK} />
          <Typography sx={{ fontSize: 17, fontWeight: 700, color: skin.ACCENT_INK }}>Go Back</Typography>
        </Box>
        <Box sx={{ pb: 4, borderBottom: `1px solid ${skin.HAIR}` }}>
          <AnimalIdCard
            identifiers={realIdentifiers(motherId, rec?.ring || rec?.chip || undefined, rec?.idType)}
            enclosure={rec?.enclosure}
            site={rec?.site}
            tag='female'
            name={rec?.name && rec.name !== motherId ? rec.name : undefined}
            size={75}
            photo={synthAnimalIdentity(motherId).hasPhoto ? heroPhoto?.src : undefined}
            photoPos={heroPhoto?.bgPos}
          />
        </Box>
        <Box sx={{ display: 'flex', minWidth: 0, pt: 4 }}>
          {statCells.map((cell, i) => (
            <Box key={cell.label} sx={{ flex: 1, pl: i > 0 ? 5 : 0, pr: 5, py: 2, minWidth: 0, borderLeft: i > 0 ? `1px solid ${skin.HAIR}` : 'none' }}>
              <Typography sx={{ fontSize: 14, fontWeight: 700, letterSpacing: skin.TRACK_CAPS, textTransform: 'uppercase', color: skin.FAINT, whiteSpace: 'nowrap' }}>
                {cell.label}
              </Typography>
              <Typography sx={{ fontSize: 24, fontWeight: 700, color: cell.value > 0 ? cell.ink : skin.DASH_INK, mt: 1, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                {cell.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </SectionCard>

      {/* her birth events — Confirmed | Probable tabs over the standard table */}
      <SectionCard
        titleMb={3}
        title={
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%', minWidth: 0 }}>
            <Typography sx={{ fontSize: '20px', fontWeight: 600, color: skin.INK }}>Litters · {events.length}</Typography>
            {eventTabs.length > 0 && (
              <UnderlineTabs
                tabs={eventTabs.map(t => ({ key: t.key, label: `${t.label} (${t.n})` }))}
                value={activeTab}
                onChange={k => setTabRaw(k as 'confirmed' | 'probable')}
              />
            )}
          </Box>
        }
      >
        {table.total ? (
          <DetailTable
            columns={cols}
            rows={table.rows}
            total={table.total}
            paginationModel={table.paginationModel}
            setPaginationModel={table.setPaginationModel}
            sortModel={table.sortModel}
            handleSortModel={table.handleSortModel}
            onRowClick={(p: any) => openEventSheet(p.row as MotherEvent)}
          />
        ) : (
          <EmptyState message='No births here' />
        )}
      </SectionCard>

      <ListSheet view={localSheet} onClose={() => setLocalSheet(null)} />
    </Box>
  )
}

/* ------------------------------------------------------------------ the tab */

const LiveBirthTab: React.FC<{ data?: LiveBirths | null }> = ({ data }) => {
  const theme = useTheme() as any
  const c = cc(theme)
  const portrait = useMediaQuery('(orientation: portrait)')
  const heroPhoto = React.useContext(HeroPhotoContext)

  const babiesAll = useMemo(() => data?.babies ?? [], [data])
  const littersAll = useMemo(() => data?.litters ?? [], [data])
  const fetalAll = useMemo(() => data?.fetal ?? [], [data])
  const byId = data?.animalsById ?? {}

  /* ── page scope: range (governs everything) + site ── */
  const [periodMode, setPeriodMode] = useState<'quick' | 'range'>('quick')
  // 3Y default (user call 2026-09-11) — births are sparse; one year opens too empty
  const [preset, setPreset] = useState<'last_1y' | 'last_2y' | 'last_3y'>('last_3y')
  const [yearFrom, setYearFrom] = useState<number | null>(null)
  const [yearTo, setYearTo] = useState<number | null>(null)
  const [siteFilter, setSiteFilter] = useState<string | null>(null)

  // Mothers is the default face (user call 2026-09-11); Births stays behind the toggle
  const [view, setViewRaw] = useState<'births' | 'mothers'>('mothers')
  const [birthTab, setBirthTabRaw] = useState<BirthTabKey | null>(null)
  const [q, setQRaw] = useState('')
  const [sheet, setSheet] = useState<SheetSpec | null>(null)
  // a tapped mother swaps the tab to her full page (the egg FemalePage pattern)
  const [openMother, setOpenMother] = useState<string | null>(null)

  const [colsOpen, setColsOpen] = useState(false)
  const [birthPrefs, setBirthPrefs] = useState<ColumnPref[]>(BIRTH_DEFAULT_COLS)
  const [motherPrefs, setMotherPrefs] = useState<ColumnPref[]>(MOTHER_DEFAULT_COLS)
  React.useEffect(() => {
    setBirthPrefs(loadColPrefs(BIRTH_PREFS_STORE, BIRTH_DEFAULT_COLS, BIRTH_COL_LABELS))
    setMotherPrefs(loadColPrefs(MOTHER_PREFS_STORE, MOTHER_DEFAULT_COLS, MOTHER_COL_LABELS))
  }, [])

  const setView = (v: 'births' | 'mothers') => {
    setViewRaw(v)
    setQRaw('')
  }
  const setQ = (v: string) => setQRaw(v)
  const setBirthTab = (v: BirthTabKey) => setBirthTabRaw(v)

  /* years present in the data (babies + fetal), latest first — drives presets/custom */
  const years = useMemo(() => {
    const ys = new Set<number>()
    babiesAll.forEach(b => ys.add(Number(b.birthDate.slice(0, 4))))
    fetalAll.forEach(f => ys.add(Number(f.discovered.slice(0, 4))))

    return [...ys].sort((a, b) => b - a)
  }, [babiesAll, fetalAll])
  const latestYear = years[0] ?? new Date().getFullYear()
  const CAP = 5
  const enterCustom = () => {
    setPeriodMode('range')
    if (yearFrom == null && yearTo == null) {
      setYearFrom(Math.max(years[years.length - 1] ?? latestYear, latestYear - (CAP - 1)))
      setYearTo(latestYear)
    }
  }
  const win =
    periodMode === 'range'
      ? { from: yearFrom ?? latestYear - (CAP - 1), to: yearTo ?? latestYear }
      : { from: latestYear - (preset === 'last_1y' ? 0 : preset === 'last_2y' ? 1 : 2), to: latestYear }
  const inWin = (iso: string) => {
    const y = Number(iso.slice(0, 4))

    return y >= win.from && y <= win.to
  }

  /* ── everything below re-derives from the SAME scoped lists ── */
  const scopedBabies = useMemo(
    () => babiesAll.filter(b => inWin(b.birthDate) && (!siteFilter || b.site === siteFilter)),
    [babiesAll, siteFilter, win.from, win.to] // eslint-disable-line react-hooks/exhaustive-deps
  )
  const scopedLitters = useMemo(
    () => littersAll.filter(l => inWin(l.start) && (!siteFilter || l.site === siteFilter)),
    [littersAll, siteFilter, win.from, win.to] // eslint-disable-line react-hooks/exhaustive-deps
  )
  const scopedFetal = useMemo(
    () => fetalAll.filter(f => inWin(f.discovered) && (!siteFilter || f.site === siteFilter)),
    [fetalAll, siteFilter, win.from, win.to] // eslint-disable-line react-hooks/exhaustive-deps
  )

  const aliveN = scopedBabies.filter(b => b.alive).length
  const lostN = scopedBabies.length - aliveN

  /* site options — every site that saw a birth, biggest first */
  const siteOpts = useMemo(() => {
    const m = new Map<string, number>()
    babiesAll.forEach(b => b.site && m.set(b.site, (m.get(b.site) ?? 0) + 1))

    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([site, n]) => ({ site, n }))
  }, [babiesAll])

  /* rhythm — births/month, one line per year (site-scoped; the window picks the lines) */
  const rhythmSeries: YearSeries[] = useMemo(() => {
    const pool = siteFilter ? babiesAll.filter(b => b.site === siteFilter) : babiesAll

    return years
      .map(year => ({
        year,
        values: Array.from({ length: 12 }, (_, m) => pool.filter(b => Number(b.birthDate.slice(0, 4)) === year && Number(b.birthDate.slice(5, 7)) - 1 === m).length)
      }))
      .filter(sr => sr.values.some(v => v > 0))
  }, [babiesAll, siteFilter, years])
  const visibleRhythm = rhythmSeries.filter(sr => sr.year >= win.from && sr.year <= win.to)

  /* births-view lifecycle tabs — counts from the scoped lists, empties hidden, no All */
  const birthTabs = useMemo(() => {
    const defs: { key: BirthTabKey; label: string; n: number }[] = [
      { key: 'alive', label: 'Alive', n: aliveN },
      { key: 'dead', label: 'Dead', n: lostN },
      { key: 'stillbirth', label: 'Stillbirth', n: scopedFetal.filter(f => f.type === 'stillbirth').length },
      { key: 'abortion', label: 'Abortion', n: scopedFetal.filter(f => f.type === 'abortion').length }
    ]

    return defs.filter(t => t.n > 0)
  }, [aliveN, lostN, scopedFetal])
  const activeBirthTab: BirthTabKey | undefined =
    birthTab && birthTabs.some(t => t.key === birthTab) ? birthTab : birthTabs[0]?.key
  const fetalMode = activeBirthTab === 'stillbirth' || activeBirthTab === 'abortion'

  /* the visible lists (search applies last) */
  const query = q.trim().toLowerCase()
  const visibleBabies = useMemo(
    () =>
      scopedBabies
        .filter(b => (activeBirthTab === 'alive' ? b.alive : !b.alive))
        .filter(b => !query || `${b.antzId} ${b.name ?? ''} ${b.site ?? ''} ${b.enclosure ?? ''}`.toLowerCase().includes(query))
        .map(b => ({ ...b, id: b.antzId, bornMs: new Date(b.birthDate).getTime() })),
    [scopedBabies, activeBirthTab, query]
  )
  const visibleFetal = useMemo(
    () =>
      scopedFetal
        .filter(f => f.type === activeBirthTab)
        .filter(f => !query || `${f.code} ${f.site ?? ''}`.toLowerCase().includes(query))
        .map(f => ({ ...f, id: f.code, discMs: new Date(f.discovered).getTime() })),
    [scopedFetal, activeBirthTab, query]
  )

  /* mothers rollup — ONE row per REAL female (user calls 2026-09-11): confirmed columns
     from births where she IS the mother; Probable = the COUNT of birth events (litters /
     single births) where she's a candidate — probability itself lives per event, on her
     page. No candidate-set pseudo-rows, no marker on aggregated cards. */
  const motherRows = useMemo(() => {
    interface Agg {
      antzId: string
      events: Set<string>
      born: number
      alive: number
      lost: number
      probableEvents: Set<string>
      lastBirth?: string
      lastAny: string
    }
    const map = new Map<string, Agg>()
    const at = (mid: string, anyDate: string): Agg => {
      let row = map.get(mid)
      if (!row) {
        row = { antzId: mid, events: new Set(), born: 0, alive: 0, lost: 0, probableEvents: new Set(), lastAny: anyDate }
        map.set(mid, row)
      }
      if (anyDate > row.lastAny) row.lastAny = anyDate

      return row
    }
    scopedBabies.forEach(b => {
      const eventKey = b.litterId ?? `sb:${b.antzId}`
      if (b.mother.kind === 'known') {
        const row = at(b.mother.ids[0], b.birthDate)
        row.events.add(eventKey)
        row.born += 1
        if (b.alive) row.alive += 1
        else row.lost += 1
        if (!row.lastBirth || b.birthDate > row.lastBirth) row.lastBirth = b.birthDate
      } else if (b.mother.kind === 'probable') {
        b.mother.ids.forEach(mid => at(mid, b.birthDate).probableEvents.add(eventKey))
      }
    })

    return [...map.values()]
      .map(r => {
        const rec = byId[r.antzId]

        return {
          id: r.antzId,
          antzId: r.antzId,
          name: rec?.name,
          site: rec?.site,
          enclosure: rec?.enclosure,
          idType: rec?.idType,
          identifier: rec?.ring || rec?.chip || undefined,
          litters: r.events.size,
          born: r.born,
          alive: r.alive,
          lost: r.lost,
          probable: r.probableEvents.size,
          lastBirth: r.lastBirth,
          lastBirthMs: new Date(r.lastAny).getTime()
        }
      })
      .filter(r => !query || `${r.antzId} ${r.name ?? ''} ${r.site ?? ''} ${r.enclosure ?? ''}`.toLowerCase().includes(query))
  }, [scopedBabies, byId, query])

  const babyTable = useSortableTable(visibleBabies, { field: 'bornMs', sort: 'desc' }, 10)
  const fetalTable = useSortableTable(visibleFetal, { field: 'discMs', sort: 'desc' }, 10)
  const motherTable = useSortableTable(motherRows, { field: 'lastBirthMs', sort: 'desc' }, 10)

  /* site rides the card ONLY when the visible list spans >1 site (hard rule) */
  const babiesMultiSite = useMemo(() => !siteFilter && new Set(visibleBabies.map(b => b.site).filter(Boolean)).size > 1, [visibleBabies, siteFilter])
  const fetalMultiSite = useMemo(() => !siteFilter && new Set(visibleFetal.map(f => f.site).filter(Boolean)).size > 1, [visibleFetal, siteFilter])
  const mothersMultiSite = useMemo(() => !siteFilter && new Set(motherRows.map(m => m.site).filter(Boolean)).size > 1, [motherRows, siteFilter])

  /* ── cells ── */

  const animalCardCell = (aid: string, opts: { name?: string; site?: string; enclosure?: string; sex?: string; multiSite: boolean; identifier?: string; idType?: string; probable?: number }) => (
    <AnimalIdCard
      identifiers={realIdentifiers(aid, opts.identifier, opts.idType)}
      enclosure={opts.multiSite ? undefined : opts.enclosure}
      site={opts.multiSite ? opts.site : undefined}
      tag={opts.sex ? genderTagOf(opts.sex) : undefined}
      name={opts.name && opts.name !== opts.identifier && opts.name !== aid ? opts.name : undefined}
      size={75}
      photo={synthAnimalIdentity(aid).hasPhoto ? heroPhoto?.src : undefined}
      photoPos={heroPhoto?.bgPos}
      // the GLOBAL probable condition (kit AnimalIdCard, user call 2026-09-11)
      probable={opts.probable}
    />
  )

  /** Fetal-row Mother cell (user call 2026-09-11): the mother as THE animal card. A
   *  probable mother shows the first candidate's card wearing a `Probable (N)` marker as
   *  the stack's FIRST row (4 text rows); tap opens the candidate sheet. Unknown stays text. */
  const motherCardCell = (ref: ParentRef) => {
    if (ref.kind === 'unknown' || !ref.ids.length) {
      return <Typography sx={{ fontSize: '1rem', color: c.neutralSecondary }}>Unknown</Typography>
    }
    const aid = ref.ids[0]
    const rec = byId[aid]
    const probable = ref.kind === 'probable'
    const card = animalCardCell(aid, {
      name: rec?.name,
      site: rec?.site,
      enclosure: rec?.enclosure,
      sex: 'female',
      multiSite: fetalMultiSite,
      identifier: rec?.ring || rec?.chip || undefined,
      idType: rec?.idType,
      probable: probable ? ref.ids.length : undefined
    })

    if (!probable) return card

    return (
      <Box
        onClick={e => {
          e.stopPropagation()
          setSheet({ kind: 'parents', which: 'mother', ids: ref.ids })
        }}
        sx={{ cursor: 'pointer', minWidth: 0, width: '100%' }}
      >
        {card}
      </Box>
    )
  }

  /** Parentage grammar: id when known · `Probable (N)` when probable · `Unknown`. */
  const parentCell = (ref: ParentRef, which: 'mother' | 'father') => {
    if (ref.kind === 'known') {
      const rec = byId[ref.ids[0]]
      const label = rec?.ring || rec?.chip || ref.ids[0]

      return <Typography sx={{ fontSize: '1rem', fontWeight: 600, color: c.OnSurfaceVariant, fontVariantNumeric: 'tabular-nums' }}>{label}</Typography>
    }
    if (ref.kind === 'probable') {
      return (
        <Typography
          onClick={e => {
            e.stopPropagation()
            setSheet({ kind: 'parents', which, ids: ref.ids })
          }}
          sx={{ fontSize: '1rem', fontWeight: 600, color: skin.ACCENT_INK, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', whiteSpace: 'nowrap' }}
        >
          Probable ({ref.ids.length})
        </Typography>
      )
    }

    return <Typography sx={{ fontSize: '1rem', color: c.neutralSecondary }}>Unknown</Typography>
  }

  /* ── column registries ── */

  const birthColDefs: Record<string, GridColDef> = {
    born: {
      minWidth: 150,
      flex: 0.9,
      field: 'bornMs',
      headerName: 'Born',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', fontWeight: 500, color: c.OnSurfaceVariant, fontVariantNumeric: 'tabular-nums' }}>{fmtD((p.row as BabyRecord).birthDate)}</Typography>
      )
    },
    mother: {
      minWidth: 150,
      flex: 1,
      sortable: false,
      field: 'motherCol',
      headerName: 'Mother',
      renderCell: (p: GridRenderCellParams) => parentCell((p.row as BabyRecord).mother, 'mother')
    },
    father: {
      minWidth: 150,
      flex: 1,
      sortable: false,
      field: 'fatherCol',
      headerName: 'Father',
      renderCell: (p: GridRenderCellParams) => parentCell((p.row as BabyRecord).father, 'father')
    },
    litter: {
      minWidth: 130,
      flex: 0.8,
      sortable: false,
      field: 'litterCol',
      headerName: 'Litter',
      renderCell: (p: GridRenderCellParams) => {
        const b = p.row as BabyRecord
        // NO species-wide ordinal (user-caught 2026-09-11: "Litter 86" reads as her 86th) —
        // antz litter_no is per-mother context only; here the litter shows as its SIZE.
        const l = b.litterId ? littersAll.find(x => x.litterId === b.litterId) : undefined
        if (!l) return <Typography sx={{ fontSize: '1rem', color: c.neutralSecondary }}>—</Typography>

        return (
          <Typography
            onClick={e => {
              e.stopPropagation()
              setSheet({ kind: 'litter', litterId: l.litterId })
            }}
            sx={{ fontSize: '1rem', fontWeight: 600, color: skin.ACCENT_INK, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}
          >
            Litter of {l.babyIds.length}
          </Typography>
        )
      }
    },
    site: {
      minWidth: 160,
      flex: 1,
      sortable: false,
      field: 'site',
      headerName: 'Site',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', color: p.row.site ? c.OnSurfaceVariant : c.neutralSecondary }}>{p.row.site || '—'}</Typography>
      )
    },
    enclosure: {
      minWidth: 170,
      flex: 1,
      sortable: false,
      field: 'enclosure',
      headerName: 'Enclosure',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', color: p.row.enclosure ? c.OnSurfaceVariant : c.neutralSecondary }}>{p.row.enclosure || '—'}</Typography>
      )
    }
  }

  const babyCols: GridColDef[] = [
    {
      minWidth: 380,
      flex: 1.4,
      sortable: false,
      field: 'animal',
      headerName: 'Animal',
      renderCell: (p: GridRenderCellParams) => {
        const b = p.row as BabyRecord

        return animalCardCell(b.antzId, { name: b.name, site: b.site, enclosure: b.enclosure, sex: b.sex, multiSite: babiesMultiSite })
      }
    },
    ...birthPrefs.filter(p => p.on).map(p => birthColDefs[p.key]).filter(Boolean)
  ]

  const fetalCols: GridColDef[] = [
    {
      minWidth: 170,
      flex: 1,
      sortable: false,
      field: 'code',
      headerName: 'Fetus',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', fontWeight: 700, color: skin.CARD_ID_INK, fontVariantNumeric: 'tabular-nums' }}>{(p.row as FetusRec).code}</Typography>
      )
    },
    {
      minWidth: 160,
      flex: 1,
      field: 'discMs',
      headerName: 'Discovered',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', fontWeight: 500, color: c.OnSurfaceVariant, fontVariantNumeric: 'tabular-nums' }}>{fmtD((p.row as FetusRec).discovered)}</Typography>
      )
    },
    {
      minWidth: 360,
      flex: 1.4,
      sortable: false,
      field: 'motherCol',
      headerName: 'Mother',
      renderCell: (p: GridRenderCellParams) => motherCardCell((p.row as FetusRec).mother)
    },
    {
      minWidth: 180,
      flex: 1,
      sortable: false,
      field: 'site',
      headerName: 'Site',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', color: p.row.site ? c.OnSurfaceVariant : c.neutralSecondary }}>{p.row.site || '—'}</Typography>
      )
    }
  ]

  const motherColDefs: Record<string, GridColDef> = {
    litters: {
      minWidth: 110,
      flex: 0.7,
      field: 'litters',
      headerName: 'Litters',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{p.row.litters}</Typography>
      )
    },
    born: {
      minWidth: 100,
      flex: 0.7,
      field: 'born',
      headerName: 'Born',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{p.row.born}</Typography>
      )
    },
    alive: {
      minWidth: 100,
      flex: 0.7,
      field: 'alive',
      headerName: 'Alive',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', fontWeight: 600, color: skin.LIST_GREEN, fontVariantNumeric: 'tabular-nums' }}>{p.row.alive}</Typography>
      )
    },
    lost: {
      minWidth: 100,
      flex: 0.7,
      field: 'lost',
      headerName: 'Lost',
      renderCell: (p: GridRenderCellParams) => (
        <Typography sx={{ fontSize: '1rem', fontWeight: 600, color: p.row.lost > 0 ? c.OnSurfaceVariant : c.neutralSecondary, fontVariantNumeric: 'tabular-nums' }}>
          {p.row.lost}
        </Typography>
      )
    },
    probable: {
      // the COUNT of events she's a candidate on — the per-event truth lives on her page
      minWidth: 120,
      flex: 0.7,
      field: 'probable',
      headerName: 'Probable',
      renderCell: (p: GridRenderCellParams) =>
        p.row.probable > 0 ? (
          <Typography sx={{ fontSize: '1rem', fontWeight: 600, color: skin.ACCENT_INK, fontVariantNumeric: 'tabular-nums' }}>{p.row.probable}</Typography>
        ) : (
          <Typography sx={{ fontSize: '1rem', color: c.neutralSecondary }}>—</Typography>
        )
    },
    lastBirth: {
      minWidth: 160,
      flex: 1,
      field: 'lastBirthMs',
      headerName: 'Last Birth',
      renderCell: (p: GridRenderCellParams) =>
        p.row.lastBirth ? (
          <Typography sx={{ fontSize: '1rem', fontWeight: 500, color: c.OnSurfaceVariant, fontVariantNumeric: 'tabular-nums' }}>{fmtD(p.row.lastBirth)}</Typography>
        ) : (
          <Typography sx={{ fontSize: '1rem', color: c.neutralSecondary }}>—</Typography>
        )
    },
    site: birthColDefs.site,
    enclosure: birthColDefs.enclosure
  }

  const motherCols: GridColDef[] = [
    {
      minWidth: 380,
      flex: 1.4,
      sortable: false,
      field: 'animal',
      headerName: 'Mother',
      renderCell: (p: GridRenderCellParams) =>
        // NO probable marker on aggregated mother rows (user call 2026-09-11): probability
        // is per BIRTH EVENT — a row spanning 8 litters can't carry one marker. The truth
        // lives one tap in: the row's births sheet titles "Probable (N)" (clickable).
        animalCardCell(p.row.antzId, {
          name: p.row.name,
          site: p.row.site,
          enclosure: p.row.enclosure,
          sex: 'female',
          multiSite: mothersMultiSite,
          identifier: p.row.identifier,
          idType: p.row.idType
        })
    },
    ...motherPrefs.filter(p => p.on).map(p => motherColDefs[p.key]).filter(Boolean)
  ]

  /* ── sheets — the standard white ListSheet for every drill ── */

  const babyRow = (b: BabyRecord, showSite: boolean, withDate = true): ListRow => rowOfBaby(b, byId[b.antzId], showSite, withDate)
  const adultRow = (aid: string, showSite: boolean): ListRow => rowOfAdult(aid, byId[aid], showSite)

  const sheetView: SheetView | null = useMemo(() => {
    if (!sheet) return null
    const multiSite = (sites: (string | undefined)[]) => !siteFilter && new Set(sites.filter(Boolean)).size > 1

    switch (sheet.kind) {
      case 'babies': {
        const list = sheet.mode === 'all' ? scopedBabies : scopedBabies.filter(b => (sheet.mode === 'alive' ? b.alive : !b.alive))
        const ms = multiSite(list.map(b => b.site))
        const title = sheet.mode === 'all' ? 'Born' : sheet.mode === 'alive' ? 'Alive' : 'Lost'

        return {
          title,
          icon: 'mdi:baby-face-outline',
          stats: [{ label: title, value: list.length }],
          rows: [...list].sort((a, b) => b.birthDate.localeCompare(a.birthDate)).map(b => babyRow(b, ms))
        }
      }
      case 'litters': {
        return {
          title: 'Litters',
          icon: 'mdi:baby-face-outline',
          stats: [{ label: 'Litters', value: scopedLitters.length }],
          rows: [...scopedLitters]
            .sort((a, b) => b.start.localeCompare(a.start))
            .map(l => ({
              key: l.litterId,
              title: `Litter of ${l.babyIds.length}`,
              caption: fmtD(l.start) === fmtD(l.end) ? fmtD(l.start) : `${fmtD(l.start)} – ${fmtD(l.end)}`,
              onOpen: () => setSheet({ kind: 'litter', litterId: l.litterId })
            }))
        }
      }
      case 'litter': {
        const l = littersAll.find(x => x.litterId === sheet.litterId)
        if (!l) return null
        const members = l.babyIds.map(idd => babiesAll.find(b => b.antzId === idd)).filter(Boolean) as BabyRecord[]

        return litterSheetView(l, members, byId, multiSite(members.map(b => b.site)))
      }
      case 'parents': {
        const ms = multiSite(sheet.ids.map(idd => byId[idd]?.site))

        return {
          title: sheet.which === 'mother' ? 'Probable Mothers' : 'Probable Fathers',
          icon: sheet.which === 'mother' ? 'mdi:gender-female' : 'mdi:gender-male',
          stats: [{ label: 'Candidates', value: sheet.ids.length }],
          rows: sheet.ids.map(idd => adultRow(idd, ms))
        }
      }
      case 'month': {
        const list = scopedBabies.filter(b => Number(b.birthDate.slice(0, 4)) === sheet.y && Number(b.birthDate.slice(5, 7)) - 1 === sheet.m)
        const ms = multiSite(list.map(b => b.site))

        return {
          title: `${MONTH_FULL[sheet.m]} ${sheet.y} — Births`,
          icon: 'mdi:calendar-month-outline',
          stats: [
            { label: 'Born', value: list.length },
            { label: 'Alive', value: list.filter(b => b.alive).length }
          ],
          rows: list.map(b => babyRow(b, ms))
        }
      }
    }
  }, [sheet, scopedBabies, scopedLitters, littersAll, babiesAll, motherRows, siteFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ── the headline strip — label + figure ONLY (hard rule 2026-09-11) ── */
  const bandCells = [
    { key: 'born', label: 'Born', count: scopedBabies.length, tone: 'neutral' as const, onOpen: () => setSheet({ kind: 'babies', mode: 'all' }) },
    { key: 'alive', label: 'Alive', count: aliveN, tone: 'good' as const, onOpen: () => setSheet({ kind: 'babies', mode: 'alive' }) },
    { key: 'lost', label: 'Lost', count: lostN, tone: 'neutral' as const, onOpen: () => setSheet({ kind: 'babies', mode: 'dead' }) },
    { key: 'litters', label: 'Litters', count: scopedLitters.length, tone: 'neutral' as const, onOpen: () => setSheet({ kind: 'litters' }) }
  ]

  /* ── table section header: view toggle (+ tabs in births view) ── */
  const viewToggle = (
    <ViewToggle
      height={CTRL_H}
      items={[
        { key: 'mothers', label: `Mothers · ${motherRows.length}` },
        { key: 'births', label: `Births · ${scopedBabies.length}` }
      ]}
      value={view}
      onChange={k => setView(k as 'births' | 'mothers')}
    />
  )
  const settingsBtn = (
    <Box
      onClick={() => setColsOpen(true)}
      aria-label='Table columns'
      sx={{
        width: 44,
        height: 44,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        borderRadius: '50%',
        bgcolor: '#ffffff',
        border: `1px solid ${skin.HAIR}`,
        cursor: 'pointer',
        ...skin.cardPressSx,
        '&:hover': { bgcolor: skin.ROW_HOVER }
      }}
    >
      <Icon icon='mdi:cog-outline' fontSize='1.25rem' color={skin.INK2} />
    </Box>
  )
  const searchCtl = <SearchPill elastic value={q} onChange={setQ} placeholder={view === 'births' ? 'Search animals…' : 'Search mothers…'} />

  const tableHeader = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%', minWidth: 0 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        {viewToggle}
        {portrait && settingsBtn}
      </Box>
      {portrait && <ControlsRow>{searchCtl}</ControlsRow>}
      {view === 'births' && birthTabs.length > 0 && (
        <UnderlineTabs
          tabs={birthTabs.map(t => ({ key: t.key, label: `${t.label} (${t.n})` }))}
          value={activeBirthTab}
          onChange={k => setBirthTab(k as BirthTabKey)}
        />
      )}
    </Box>
  )

  if (!data) return <EmptyState message='Loading…' />
  if (!babiesAll.length) return <EmptyState message='No live births recorded for this species.' />

  // her full page replaces the tab body; Back restores the tables exactly as left
  if (openMother) return <MotherPage data={data} motherId={openMother} onBack={() => setOpenMother(null)} />

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* ── ZONE 0 · page scope: the range governs EVERY number below; site beside it ── */}
      <Box
        sx={{
          borderRadius: skin.CARD_RADIUS,
          border: `1px solid ${skin.HAIR}`,
          bgcolor: '#ffffff',
          p: 3,
          display: 'flex',
          alignItems: 'center',
          gap: 2
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, whiteSpace: 'nowrap', '& > *': { flexShrink: 0 } }}>
          <ViewToggle
            height={CTRL_H}
            items={[
              { key: 'last_1y', label: '1Y' },
              { key: 'last_2y', label: '2Y' },
              { key: 'last_3y', label: '3Y' },
              { key: 'custom', label: 'Custom' }
            ]}
            value={periodMode === 'range' ? 'custom' : preset}
            onChange={k => {
              if (k === 'custom') enterCustom()
              else {
                setPeriodMode('quick')
                setPreset(k as 'last_1y' | 'last_2y' | 'last_3y')
              }
            }}
          />
          {periodMode === 'range' && (
            <>
              <RangeSelect value={yearFrom} onPick={setYearFrom} items={yearItemsFor(years, yearTo, CAP, 'from')} anyLabel='From' />
              <Typography sx={{ color: c.neutralSecondary }}>–</Typography>
              <RangeSelect value={yearTo} onPick={setYearTo} items={yearItemsFor(years, yearFrom, CAP, 'to')} anyLabel='To' />
            </>
          )}
        </Box>
        <Box sx={{ flex: 1 }} />
        {siteOpts.length > 1 && (
          <SiteFilterControl
            sites={siteOpts as any}
            sitesTotal={siteOpts.length}
            tracked={babiesAll.length}
            value={siteFilter}
            onChange={v => setSiteFilter(v)}
            overdueWord='overdue'
            caption={(x: any) => `${x.n} births`}
          />
        )}
      </Box>

      {/* ── ZONE 1 · the window at a glance ── */}
      <SignalsBand cells={bandCells} />

      {/* ── ZONE 2 · rhythm — kit YearLinesChart, every point drills to its month ── */}
      <SectionCard title='Birth Rhythm' titleMb={3}>
        {visibleRhythm.length ? (
          <YearLinesChart
            series={visibleRhythm}
            accent={skin.ACCENT_FILL}
            noun='births'
            onPoint={(y, m) => {
              const sr = visibleRhythm.find(s => s.year === y)
              if (sr && sr.values[m] > 0) setSheet({ kind: 'month', y, m })
            }}
          />
        ) : (
          <EmptyState message='No births in this window.' />
        )}
      </SectionCard>

      {/* ── ZONE 3 · ONE table, two faces (Births | Mothers) ── */}
      <SectionCard
        title={tableHeader}
        titleMb={2}
        action={
          portrait ? undefined : (
            <ControlsRow sx={{ width: 'auto', flex: '1 1 auto', justifyContent: 'flex-end', ml: 3, maxWidth: 560 }}>
              {searchCtl}
              {settingsBtn}
            </ControlsRow>
          )
        }
      >
        {view === 'births' ? (
          fetalMode ? (
            fetalTable.total ? (
              <DetailTable
                columns={fetalCols}
                rows={fetalTable.rows}
                total={fetalTable.total}
                rowHeight={128}
                paginationModel={fetalTable.paginationModel}
                setPaginationModel={fetalTable.setPaginationModel}
                sortModel={fetalTable.sortModel}
                handleSortModel={fetalTable.handleSortModel}
              />
            ) : (
              <EmptyState message='Nothing here.' />
            )
          ) : babyTable.total ? (
            <DetailTable
              columns={babyCols}
              rows={babyTable.rows}
              total={babyTable.total}
              rowHeight={128}
              stickyFields={['animal']}
              paginationModel={babyTable.paginationModel}
              setPaginationModel={babyTable.setPaginationModel}
              sortModel={babyTable.sortModel}
              handleSortModel={babyTable.handleSortModel}
            />
          ) : (
            <EmptyState message='No births match.' />
          )
        ) : motherTable.total ? (
          <DetailTable
            columns={motherCols}
            rows={motherTable.rows}
            total={motherTable.total}
            rowHeight={128}
            stickyFields={['animal']}
            paginationModel={motherTable.paginationModel}
            setPaginationModel={motherTable.setPaginationModel}
            sortModel={motherTable.sortModel}
            handleSortModel={motherTable.handleSortModel}
            onRowClick={(p: any) => setOpenMother(p.row.antzId)}
          />
        ) : (
          <EmptyState message='No mothers in this window.' />
        )}
      </SectionCard>

      <ListSheet view={sheetView} onClose={() => setSheet(null)} />

      {/* Settings — data columns per view (choose + order), saved per user */}
      <ColumnSettingsSheet
        open={colsOpen}
        onClose={() => setColsOpen(false)}
        labels={view === 'births' ? BIRTH_COL_LABELS : MOTHER_COL_LABELS}
        value={view === 'births' ? birthPrefs : motherPrefs}
        defaults={view === 'births' ? BIRTH_DEFAULT_COLS : MOTHER_DEFAULT_COLS}
        onApply={cols => {
          if (view === 'births') {
            setBirthPrefs(cols)
            try {
              globalThis.localStorage.setItem(BIRTH_PREFS_STORE, JSON.stringify(cols))
            } catch {
              /* prefs just don't persist */
            }
          } else {
            setMotherPrefs(cols)
            try {
              globalThis.localStorage.setItem(MOTHER_PREFS_STORE, JSON.stringify(cols))
            } catch {
              /* prefs just don't persist */
            }
          }
        }}
      />
    </Box>
  )
}

export default LiveBirthTab
