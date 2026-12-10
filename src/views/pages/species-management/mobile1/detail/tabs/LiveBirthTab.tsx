'use client'

/**
 * LIVE BIRTH tab (2026-09-11, locked chat wireframe): the mammal sibling of the Eggs tab.
 *
 * - ONE range control on top (1Y|2Y|3Y|Custom — the CoL grammar) governs EVERYTHING:
 *   the stat counts, the Birth Rhythm chart and both lists. Site filter beside it.
 * - Stat strip: BORN · ALIVE · LOST · LITTERS — label + figure only (no sub-texts,
 *   hard rule 2026-09-11); every live cell drills to its list.
 * - ONE list, two faces behind a TabRail (user call — undecided which wins):
 *   Births (baby-animal rows: card · born · mother · father · litter) and Mothers
 *   (per-mother rollup: card · litters · born · alive · lost · last birth).
 * - Parentage grammar: plain id when known, `Probable (N)` when probable (tap → candidate
 *   sheet), `Unknown` otherwise — the antz offspring semantics, nothing beyond.
 * - Stillbirth/Abortion ride the Births view as lifecycle tabs (fetus records, not animals).
 * - Sheets are the standard white ListSheet — NO dark banner (user call 2026-09-11).
 * Mobile V1 phone pass (2026-12-10): PageHead + ChipControls (kit TrendPeriodChip · site) →
 * SignalsGrid → Birth Rhythm ChartSlot (in-card scroll) → ListHeaderCard rails + kit
 * FigureCards; mother page = PageHead back + kit ProfileStatsCard + litter FigureCards.
 */

import React, { useMemo, useState } from 'react'
import { Box, Typography } from '@mui/material'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import {
  AnimalIdCard,
  HeroPhotoContext,
  synthAnimalIdentity,
  genderTagOf,
  CardList,
  ChartSlot,
  chartScrollWidth,
  EmptyState,
  IconSquare,
  ListControls,
  ListHeaderCard,
  SignalsGrid,
  StatusChip,
  YearLinesChart,
  ListSheet,
  ColumnSettingsSheet,
  TabRail
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import { ChipControls, FigureCard } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import { factLine, LinkText, RecordHead, ToneText } from 'src/views/pages/species-management/mobile1/kit/RecordHead'
import { PageHead } from 'src/views/pages/species-management/mobile1/kit/PageHead'
import { ParentRefText } from 'src/views/pages/species-management/mobile1/kit/ParentRef'
import { ProfileStatsCard } from 'src/views/pages/species-management/mobile1/kit/ProfileStatsCard'
import { TrendPeriodChip } from 'src/views/pages/species-management/mobile1/kit/TrendPeriodChip'
import type { ColumnPref, ListRow, SheetView, YearSeries } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { SiteFilterControl } from 'src/views/pages/species-management/mobile1/detail/tabs/MedicalTab'
import { useSortableTable } from 'src/views/pages/species-management/mobile1/detail/useSortableTable'
import type { BabyRecord, FetusRec, LitterRec, LiveBirths, ParentRef } from 'src/lib/api/species-management/breeding-births'
import type { AnimalRecord } from 'src/types/species-management/detail'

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

  const labelOf = (aid: string) => byId[aid]?.ring || byId[aid]?.chip || aid

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
      <PageHead title='Mother' onBack={onBack} />

      {/* identity + stats as ONE card — kit ProfileStatsCard (the egg FemalePage head) */}
      <ProfileStatsCard
        identity={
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
        }
        cells={[
          { key: 'litters', label: 'Litters', value: confirmed.length },
          { key: 'born', label: 'Born', value: confirmedBabies.length },
          { key: 'alive', label: 'Alive', value: confirmedBabies.filter(b => b.alive).length, tone: 'good' },
          { key: 'probable', label: 'Probable', value: probable.length, tone: 'accent' }
        ]}
      />

      {/* her birth events — Confirmed | Probable rail; each event its own card. Probability
          is PER EVENT: a probable card names its own Probable (N) mother candidates */}
      <ListHeaderCard
        title='Litters'
        count={events.length}
        tabs={
          eventTabs.length > 0 ? (
            <TabRail
              tabs={eventTabs.map(t => ({ key: t.key, label: t.label, count: t.n }))}
              value={activeTab as 'confirmed' | 'probable'}
              onChange={k => setTabRaw(k as 'confirmed' | 'probable')}
              equal
              inset={skin.CARD_PAD}
            />
          ) : undefined
        }
      />
      <CardList empty='No births here'>
        {table.rows.map(e => (
          <FigureCard
            key={e.key}
            head={<RecordHead icon='mdi:baby-face-outline' title={e.litter ? `Litter of ${e.babies.length}` : 'Single birth'} sub={fmtD(e.date)} />}
            lines={[
              factLine([
                multiSite ? e.site : null,
                <>
                  Father <ParentRefText parent={e.father} labelOf={labelOf} onProbable={ids => candidatesSheet('father', ids)} />
                </>
              ]),
              activeTab === 'probable' ? (
                <>
                  Mother <ParentRefText parent={e.motherRef} labelOf={labelOf} onProbable={ids => candidatesSheet('mother', ids)} />
                </>
              ) : null
            ]}
            figure={e.babies.length.toLocaleString()}
            figureSub='born'
            onClick={() => openEventSheet(e)}
          />
        ))}
      </CardList>
      <CardPager total={table.total} paginationModel={table.paginationModel} onChange={table.setPaginationModel} scrollTop={false} />

      <ListSheet view={localSheet} onClose={() => setLocalSheet(null)} />
    </Box>
  )
}

/* ------------------------------------------------------------------ the tab */

const LiveBirthTab: React.FC<{ data?: LiveBirths | null }> = ({ data }) => {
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
      return <Typography sx={{ ...skin.bodySx, color: skin.MUTED }}>Mother unknown</Typography>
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

  /* Phone cards (Mobile V1 2026-12-10, kit FigureCard): the AnimalIdCard leads every
     animal record; the Card Settings picks (the old column picker) decide which facts ride
     the two quiet lines, in order. Births: born · litter (tap → litter sheet) · site ·
     enclosure / Mother · Father in the parentage grammar (kit ParentRefText — Probable (N)
     taps to the candidates). Mothers: LITTERS is the key figure; born · alive · lost /
     probable · last birth · site · enclosure. Fetal records lead with the code; the mother
     rides as THE animal card under a hairline (user call 2026-09-11). */
  const labelOf = (aid: string) => byId[aid]?.ring || byId[aid]?.chip || aid
  const birthPicked = birthPrefs.filter(p => p.on).map(p => p.key)
  const motherPicked = motherPrefs.filter(p => p.on).map(p => p.key)

  const babyLines = (b: BabyRecord): React.ReactNode[] => {
    const one: React.ReactNode[] = []
    const two: React.ReactNode[] = []
    birthPicked.forEach(k => {
      if (k === 'born') one.push(fmtD(b.birthDate))
      else if (k === 'litter') {
        // the litter shows as its SIZE — never a species-wide ordinal (user-caught 2026-09-11)
        const l = b.litterId ? littersAll.find(x => x.litterId === b.litterId) : undefined
        if (l) one.push(<LinkText onClick={() => setSheet({ kind: 'litter', litterId: l.litterId })}>Litter of {l.babyIds.length}</LinkText>)
      } else if (k === 'site' && b.site) one.push(b.site)
      else if (k === 'enclosure' && b.enclosure) one.push(b.enclosure)
      else if (k === 'mother' || k === 'father')
        two.push(
          <>
            {k === 'mother' ? 'Mother' : 'Father'}{' '}
            <ParentRefText parent={b[k]} labelOf={labelOf} onProbable={ids => setSheet({ kind: 'parents', which: k, ids })} />
          </>
        )
    })

    return [factLine(one), factLine(two)]
  }

  type MotherRow = (typeof motherRows)[number]
  const motherLines = (m: MotherRow): React.ReactNode[] => {
    const one: React.ReactNode[] = []
    const two: React.ReactNode[] = []
    motherPicked.forEach(k => {
      if (k === 'born') one.push(`${m.born} born`)
      else if (k === 'alive') one.push(m.alive ? <ToneText tone='good'>{m.alive} alive</ToneText> : '0 alive')
      else if (k === 'lost') one.push(`${m.lost} lost`)
      else if (k === 'probable' && m.probable > 0) two.push(<ToneText tone='accent'>Probable {m.probable}</ToneText>)
      else if (k === 'lastBirth' && m.lastBirth) two.push(`Last birth ${fmtD(m.lastBirth)}`)
      else if (k === 'site' && m.site) two.push(m.site)
      else if (k === 'enclosure' && m.enclosure) two.push(m.enclosure)
    })

    return [factLine(one), factLine(two)]
  }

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

  if (!data) return <EmptyState message='Loading…' />
  if (!babiesAll.length) return <EmptyState message='No live births recorded for this species.' />

  // her full page replaces the tab body; Back restores the lists exactly as left
  if (openMother) return <MotherPage data={data} motherId={openMother} onBack={() => setOpenMother(null)} />

  /* Mobile V1 phone pass (2026-12-10). First screen = what the window produced: Born ·
     Alive · Lost · Litters (ONE SignalsGrid) under the screen's one headline card, whose
     chip row holds the page scope — the window (governs every number; 3Y default) and the
     site. Then the birth rhythm (scrolls inside its card) and ONE list with two faces
     (Mothers | Births rail; Births adds the lifecycle pill rail), each record its own card. */
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
      <PageHead title='Live Births'>
        <ChipControls>
          <TrendPeriodChip
            fill
            defaultKey='last_3y'
            value={periodMode === 'range' ? 'custom' : preset}
            onChange={k => {
              if (k === 'custom') enterCustom()
              else {
                setPeriodMode('quick')
                setPreset(k)
              }
            }}
            yearFrom={yearFrom}
            yearTo={yearTo}
            onFrom={setYearFrom}
            onTo={setYearTo}
            years={years}
            cap={CAP}
          />
          {siteOpts.length > 1 && (
            <SiteFilterControl
              fill
              sites={siteOpts as any}
              tracked={babiesAll.length}
              value={siteFilter}
              onChange={v => setSiteFilter(v)}
              overdueWord='overdue'
              caption={(x: any) => `${x.n} births`}
            />
          )}
        </ChipControls>
      </PageHead>

      <SignalsGrid cells={bandCells} />

      {/* rhythm — kit YearLinesChart, every point drills to its month */}
      <ChartSlot title='Birth Rhythm' minWidth={visibleRhythm.length ? chartScrollWidth(12) : undefined}>
        {visibleRhythm.length ? (
          <YearLinesChart
            series={visibleRhythm}
            accent={skin.ACCENT_FILL}
            noun='births'
            height={240}
            onPoint={(y, m) => {
              const sr = visibleRhythm.find(x => x.year === y)
              if (sr && sr.values[m] > 0) setSheet({ kind: 'month', y, m })
            }}
          />
        ) : (
          <EmptyState message='No births in this window.' />
        )}
      </ChartSlot>

      {/* ONE list, two faces — Mothers leads (user call 2026-09-11) */}
      <ListHeaderCard
        title='Mothers & Births'
        action={<IconSquare icon='mdi:cog-outline' onClick={() => setColsOpen(true)} ariaLabel='Card settings' />}
        tabs={
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.CARD_PAD}px` }}>
            <TabRail
              tabs={[
                { key: 'mothers', label: 'Mothers', count: motherRows.length },
                { key: 'births', label: 'Births', count: scopedBabies.length }
              ]}
              value={view}
              onChange={k => setView(k as 'births' | 'mothers')}
              equal
              inset={skin.CARD_PAD}
            />
            {view === 'births' && birthTabs.length > 0 && (
              <TabRail
                variant='pill'
                tabs={birthTabs.map(t => ({ key: t.key, label: t.label, count: t.n }))}
                value={activeBirthTab as BirthTabKey}
                onChange={k => setBirthTab(k as BirthTabKey)}
              />
            )}
          </Box>
        }
      >
        <ListControls search={q} onSearch={setQ} searchPlaceholder={view === 'births' ? 'Search animals…' : 'Search mothers…'} />
      </ListHeaderCard>

      {view === 'mothers' ? (
        <>
          <CardList empty='No mothers in this window.'>
            {motherTable.rows.map(m => (
              <FigureCard
                key={m.antzId}
                // NO probable marker on aggregated mother cards (user call 2026-09-11):
                // probability is per BIRTH EVENT — it lives one tap in, on her page
                head={animalCardCell(m.antzId, {
                  name: m.name,
                  site: m.site,
                  enclosure: m.enclosure,
                  sex: 'female',
                  multiSite: mothersMultiSite,
                  identifier: m.identifier,
                  idType: m.idType
                })}
                lines={motherLines(m)}
                figure={motherPicked.includes('litters') ? m.litters.toLocaleString() : undefined}
                figureSub={motherPicked.includes('litters') ? (m.litters === 1 ? 'litter' : 'litters') : undefined}
                onClick={() => setOpenMother(m.antzId)}
              />
            ))}
          </CardList>
          <CardPager total={motherTable.total} paginationModel={motherTable.paginationModel} onChange={motherTable.setPaginationModel} scrollTop={false} />
        </>
      ) : fetalMode ? (
        <>
          <CardList empty='Nothing here.'>
            {fetalTable.rows.map(f => (
              <FigureCard
                key={f.code}
                head={<RecordHead icon='mdi:baby-face-outline' title={f.code} sub={fmtD(f.discovered)} />}
                lines={[f.site]}
                details={motherCardCell(f.mother)}
              />
            ))}
          </CardList>
          <CardPager total={fetalTable.total} paginationModel={fetalTable.paginationModel} onChange={fetalTable.setPaginationModel} scrollTop={false} />
        </>
      ) : (
        <>
          <CardList empty='No births match.'>
            {babyTable.rows.map(b => (
              <FigureCard
                key={b.antzId}
                head={animalCardCell(b.antzId, { name: b.name, site: b.site, enclosure: b.enclosure, sex: b.sex, multiSite: babiesMultiSite })}
                lines={babyLines(b)}
              />
            ))}
          </CardList>
          <CardPager total={babyTable.total} paginationModel={babyTable.paginationModel} onChange={babyTable.setPaginationModel} scrollTop={false} />
        </>
      )}

      <ListSheet view={sheetView} onClose={() => setSheet(null)} />

      {/* Card Settings — fields per face (choose + order), saved per user */}
      <ColumnSettingsSheet
        open={colsOpen}
        onClose={() => setColsOpen(false)}
        labels={view === 'births' ? BIRTH_COL_LABELS : MOTHER_COL_LABELS}
        value={view === 'births' ? birthPrefs : motherPrefs}
        defaults={view === 'births' ? BIRTH_DEFAULT_COLS : MOTHER_DEFAULT_COLS}
        title='Card Settings'
        noun='Fields'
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
