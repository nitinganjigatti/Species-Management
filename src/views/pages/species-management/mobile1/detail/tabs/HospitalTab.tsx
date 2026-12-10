'use client'

/*
 * Hospital tab — species-scoped hospitalisation rollup, derived from the clinical sidecar
 * (see ./hospital/hospital.ts). Management lens: how many of THIS species' animals are in
 * hospital care now, the admissions trend over time, who keeps coming back, which hospital
 * carries the load, length-of-stay + outcome shape, and surgery (hospital + field).
 * Kit-first: detailUi charts + the Medical SignalDrawer/AnimalHealthRecord flow.
 * Mobile V1 phone pass (2026-12-10): PageHead (title + page window) → ONE SignalsGrid (In
 * Care Now + triage + flow) → ChartStack of ChartSlots (admissions/month with the kit
 * TrendPeriodChip, Length of Stay, Surgery) → the patients as kit FigureCards.
 */
import React, { useMemo, useState } from 'react'
import { Box, Typography } from '@mui/material'
import type { SpeciesClinical } from 'src/lib/api/species-management/detail'
import {
  SiteFilterSelect,
  AnimalIdCard,
  CardList,
  ChartSlot,
  ChartStack,
  chartScrollWidth,
  EmptyState,
  GappedSegmentBar,
  HeroPhotoContext,
  ListControls,
  ListHeaderCard,
  PeriodDropChip,
  SignalsGrid,
  synthAnimalIdentity,
  TabRail,
  YearLinesChart,
  type YearSeries
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import SpeciesFilterSheet from 'src/views/pages/species-management/mobile1/SpeciesFilterSheet'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import { FigureCard } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import { factLine, ToneText } from 'src/views/pages/species-management/mobile1/kit/RecordHead'
import { PageHead } from 'src/views/pages/species-management/mobile1/kit/PageHead'
import { TrendPeriodChip } from 'src/views/pages/species-management/mobile1/kit/TrendPeriodChip'
import { useSortableTable } from 'src/views/pages/species-management/mobile1/detail/useSortableTable'
import {
  resolveRange,
  type RangeSelection
} from 'src/views/pages/species-management/mobile1/dashboard/DashboardDateRange'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import SignalDrawer, { type SignalDrawerPayload } from './medical/SignalDrawer'
import AnimalHealthRecord from './medical/AnimalHealthRecord'
import type { SignalAnimal } from './medical/signals'
import {
  buildAdmissions,
  computeHospital,
  losBuckets,
  monthlyAdmissions,
  MONTH_ABBR,
  type Admission,
  type HospAnimal
} from './hospital/hospital'

const useWindow = (range: RangeSelection) => {
  const { from, to } = resolveRange(range, new Date())
  const lo = from ? from.getTime() : null
  const hi = to.getTime()

  return (s?: string) => {
    if (!s) return true
    const t = new Date(s).getTime()
    if (isNaN(t)) return true

    return (lo == null || t >= lo) && t <= hi
  }
}

/* ── admission / animal → SignalAnimal drill row ─────────────────────────── */
const admissionRow = (a: Admission): SignalAnimal => ({
  aid: a.aid,
  name: a.name,
  site: a.site,
  enclosure: `${a.enclosure} • ${a.hospital}`,
  condition: a.condition,
  detail: '',
  date: a.admittedOn,
  pill: a.outcome === 'died' ? 'Died' : a.status === 'active' ? `Admitted • ${a.durationDays} D` : `Discharged • ${a.durationDays} D`,
  pillTone: a.outcome === 'died' ? 'error' : a.status === 'active' ? 'warning' : 'success'
})

/* Tag = the drill's own number (stay "110D" / "3 times"), NOT a redundant Active; no
   "admitted N days" caption line (user call 2026-09-07). */
const animalRow = (g: HospAnimal, tag: string, tone: SignalAnimal['pillTone']): SignalAnimal => ({
  aid: g.aid,
  name: g.name,
  site: g.site,
  enclosure: g.enclosure,
  condition: g.admissions[g.admissions.length - 1]?.condition,
  detail: '',
  date: g.admissions[g.admissions.length - 1]?.admittedOn,
  tag,
  pillTone: tone
})

const fmtDate = (v?: string) => {
  if (!v) return '—'
  const d = new Date(v)

  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
const addDays = (iso: string, days: number) => new Date(new Date(iso).getTime() + days * 86400000).toISOString().slice(0, 10)

/* ── Hospitalised Animals — the tab's working list (user call 2026-09-02, replacing the
 *  Outcomes donut + Admissions-by-Hospital rollup): Admitted / Discharged / Mortality tabs
 *  over the standard animal cards. Search + Site + Period + Hospital filter every tab;
 *  counts follow the filters. Row → the animal's full health record.
 *  Mobile V1 kit pass (2026-12-09, the Population layout): ONE white header card = the
 *  status TabRail + the ONE ListControls row (Site ▾ · Period ▾ · expand search · filter
 *  square); Hospital + Sort moved into the filter sheet (max 2 drop chips at 390); each
 *  admission its own white card (kit CardTable) with the pager strip below. */
type AdmTab = 'admitted' | 'discharged' | 'mortality'

const ADM_SORTS = [
  { key: 'admittedOn:desc', label: 'Admitted (newest)' },
  { key: 'admittedOn:asc', label: 'Admitted (oldest)' },
  { key: 'durationDays:desc', label: 'Stay (longest)' },
  { key: 'durationDays:asc', label: 'Stay (shortest)' },
  { key: 'name:asc', label: 'Animal (A–Z)' },
  { key: 'condition:asc', label: 'Condition (A–Z)' },
  { key: 'hospital:asc', label: 'Hospital (A–Z)' }
]
const ADM_SORT_DEFAULT = ADM_SORTS[0].key

const AdmissionsSection: React.FC<{ admissions: Admission[]; onAnimal: (aid: string) => void }> = ({ admissions, onAnimal }) => {
  const heroPhoto = React.useContext(HeroPhotoContext)
  const [tab, setTab] = useState<AdmTab>('admitted')
  const [q, setQ] = useState('')
  const [site, setSite] = useState<string | null>(null)
  const [hospital, setHospital] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  // the section's OWN period filter (user call 2026-09-02) — defaults to All time and works
  // on the full admission history, independent of the page window up top
  const [range, setRange] = useState<RangeSelection>({ preset: 'all', start: null, end: null })
  const inWin = useWindow(range)

  const sites = useMemo(() => Array.from(new Set(admissions.map(a => a.site).filter(Boolean))).sort(), [admissions])
  const hospitals = useMemo(() => Array.from(new Set(admissions.map(a => a.hospital).filter(Boolean))).sort(), [admissions])

  // period + site + search scope (the hospital facet's live counts come from here)
  const preHospital = useMemo(() => {
    const needle = q.trim().toLowerCase()

    return admissions.filter(
      a =>
        inWin(a.admittedOn) &&
        (!site || a.site === site) &&
        (!needle || `${a.name} ${a.aid} ${a.site} ${a.hospital} ${a.condition}`.toLowerCase().includes(needle))
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admissions, site, q, range])

  // search + filters scope EVERY tab — the tab counts follow so a tab never lies about its rows
  const scoped = useMemo(
    () => (hospital ? preHospital.filter(a => a.hospital === hospital) : preHospital),
    [preHospital, hospital]
  )

  const statusOf = (a: Admission): AdmTab => (a.outcome === 'died' ? 'mortality' : a.status === 'active' ? 'admitted' : 'discharged')
  const counts = useMemo(() => {
    const n: Record<AdmTab, number> = { admitted: 0, discharged: 0, mortality: 0 }
    for (const a of scoped) n[statusOf(a)]++

    return n
  }, [scoped])

  const rows = useMemo(
    () =>
      scoped
        .filter(a => statusOf(a) === tab)
        .map((a, i) => ({
          id: `${a.aid}-${a.admittedOn}-${i}`,
          ...a,
          endDate: a.status === 'resolved' ? addDays(a.admittedOn, a.durationDays) : undefined
        })),
    [scoped, tab]
  )
  const tbl = useSortableTable(rows, { field: 'admittedOn', sort: 'desc' })
  const resetPage = () => tbl.setPaginationModel(p => ({ ...p, page: 0 }))

  // Phone card (Mobile V1 2026-12-10, kit FigureCard): the minimal AnimalIdCard leads (the
  // Population grammar — two identifiers + ONE location line: SITE while the visible list
  // spans sites, ENCLOSURE once one site is in scope); the STAY is the one key figure
  // (coral past 7 days while still admitted — the old cell's rule); the condition and
  // the dates · hospital ride as two quiet lines. No column labels: the tab names the dates.
  const showCardSite = !site && new Set(rows.map(r => r.site)).size > 1
  const animalCardCell = (a: Admission) => {
    const syn = synthAnimalIdentity(a.aid)

    return (
      <AnimalIdCard
        identifiers={syn.identifiers}
        enclosure={showCardSite ? undefined : a.enclosure || syn.enclosure}
        site={showCardSite ? a.site : undefined}
        tag={tab === 'mortality' ? 'mortality' : syn.tag}
        size={75}
        photo={syn.hasPhoto ? heroPhoto?.src : undefined}
        photoPos={heroPhoto?.bgPos}
      />
    )
  }
  const datesOf = (a: Admission & { endDate?: string }) =>
    tab === 'admitted' ? fmtDate(a.admittedOn) : `${fmtDate(a.admittedOn)} → ${a.endDate ? fmtDate(a.endDate) : '—'}`

  const TABS: { key: AdmTab; label: string }[] = [
    // "Currently Admitted" (demo review 2026-09-04) — the tab lists animals in care NOW
    { key: 'admitted', label: 'Currently Admitted' },
    { key: 'discharged', label: 'Discharged' },
    { key: 'mortality', label: 'Mortality' }
  ]

  /* ── filter sheet: Hospital (ONE hospital or all — the old single-choice dropdown;
     tapping the picked one clears it) + Sort (single, uncounted) ── */
  const sortValue = `${tbl.sortModel[0]?.field}:${tbl.sortModel[0]?.sort}`
  const hospitalOptions = hospitals.map(h => ({ value: h, label: h, count: preHospital.filter(a => a.hospital === h).length }))
  const sheetSections = [
    ...(hospitals.length > 1 ? [{ key: 'hospital', label: 'Hospital', single: true, clearable: true, options: hospitalOptions }] : []),
    { key: 'sort', label: 'Sort', single: true, uncounted: true, options: ADM_SORTS.map(o => ({ value: o.key, label: o.label })) }
  ]
  const applySheet = (sel: Record<string, string[]>) => {
    setHospital(sel.hospital?.[0] ?? null)
    const [field, sort] = (sel.sort?.[0] || ADM_SORT_DEFAULT).split(':')
    tbl.handleSortModel([{ field, sort: sort as 'asc' | 'desc' }])
    resetPage()
  }

  // Filter badge = every applied filter (site + period chips, the hospital pick); Clear all
  // in the sheet resets all of them.
  const filterCount = (site ? 1 : 0) + (range.preset !== 'all' ? 1 : 0) + (hospital ? 1 : 0)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
      {/* Top block: status tabs → the ONE controls row */}
      <ListHeaderCard
        tabs={
          <TabRail
            tabs={TABS.map(m => ({ key: m.key, label: m.label, count: counts[m.key] }))}
            value={tab}
            onChange={k => {
              setTab(k)
              resetPage()
            }}
            inset={skin.CARD_PAD}
          />
        }
      >
        <ListControls
          search={q}
          onSearch={v => {
            setQ(v)
            resetPage()
          }}
          searchPlaceholder='Search animals…'
          onFilter={() => setSheetOpen(true)}
          filterCount={filterCount}
        >
          {sites.length > 1 && (
            // THE standard site dropdown (2026-09-02): bottom-sheet picker with per-site counts
            <SiteFilterSelect
              fill
              sites={sites.map(name => ({ site: name, caption: `${admissions.filter(a => a.site === name).length.toLocaleString()} admissions` }))}
              value={site}
              onChange={v => {
                setSite(v)
                resetPage()
              }}
              allCaption={`${admissions.length.toLocaleString()} admissions`}
            />
          )}
          <PeriodDropChip
            fill
            value={range}
            onChange={r => {
              setRange(r)
              resetPage()
            }}
          />
        </ListControls>
      </ListHeaderCard>

      <CardList
        empty={
          tab === 'admitted' ? 'No animals admitted right now' : tab === 'discharged' ? 'No discharges in this period' : 'No deaths in care this period'
        }
      >
        {tbl.rows.map(r => (
          <FigureCard
            key={r.id}
            head={animalCardCell(r)}
            lines={[r.condition, factLine([datesOf(r), r.hospital])]}
            figure={`${Number(r.durationDays).toLocaleString()} D`}
            figureColor={tab === 'admitted' && r.durationDays > 7 ? skin.CORAL : undefined}
            figureSub='Stay'
            onClick={() => onAnimal(r.aid)}
          />
        ))}
      </CardList>
      <CardPager total={tbl.total} paginationModel={tbl.paginationModel} onChange={tbl.setPaginationModel} />

      <SpeciesFilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title='Filters'
        sections={sheetSections}
        selected={{ hospital: hospital ? [hospital] : [], sort: [ADM_SORTS.some(o => o.key === sortValue) ? sortValue : ADM_SORT_DEFAULT] }}
        onApply={applySheet}
        onClearAll={() => {
          setSite(null)
          setRange({ preset: 'all', start: null, end: null })
        }}
      />
    </Box>
  )
}

/* ── main tab ────────────────────────────────────────────────────────────── */
interface Props {
  clinical?: SpeciesClinical | null
}

const HospitalTab: React.FC<Props> = ({ clinical }) => {
  const [range, setRange] = useState<RangeSelection>({ preset: 'all', start: null, end: null })

  /* THE standard period control (user call 2026-09-06): 1Y | 2Y | 3Y | Custom — the CoL
     grammar; 'All' retired (demo review 2026-09-04). Custom = year From/To, cap 5. */
  const [trendRange, setTrendRange] = useState<'last_1y' | 'last_2y' | 'last_3y' | 'custom'>('last_1y')
  const [yearFrom, setYearFrom] = useState<number | null>(null)
  const [yearTo, setYearTo] = useState<number | null>(null)
  const [drill, setDrill] = useState<SignalDrawerPayload | null>(null)
  const [recordAid, setRecordAid] = useState<string | null>(null)
  const NOW = useMemo(() => new Date(), [])
  const inWin = useWindow(range)

  const rollup = useMemo(() => computeHospital(clinical, inWin), [clinical, range])
  const allAdmissions = useMemo(() => buildAdmissions(clinical), [clinical])

  // Years the data actually covers — from the all-time trend's span back from today.
  const years = useMemo(() => {
    const span = monthlyAdmissions(allAdmissions, null, NOW).labels.length
    const first = new Date(NOW.getFullYear(), NOW.getMonth() - (span - 1), 1).getFullYear()

    return Array.from({ length: NOW.getFullYear() - first + 1 }, (_, i) => NOW.getFullYear() - i)
  }, [allAdmissions, NOW])
  const CAP = 5
  const enterCustom = () => {
    setTrendRange('custom')
    if (yearFrom == null && yearTo == null) {
      setYearFrom(Math.max(years[years.length - 1] ?? NOW.getFullYear(), NOW.getFullYear() - (CAP - 1)))
      setYearTo(NOW.getFullYear())
    }
  }

  // Admissions Trend as the kit YearLinesChart (demo review 2026-09-04): one line per
  // calendar year over Jan–Dec, ≤5 lines, counted from the SAME admissions the month
  // drill lists. Presets = last 12/24/36 months anchored at today; Custom = whole years
  // [from..to], anchored at the range's end (today when it ends this year).
  const trend = useMemo(() => {
    let winStart: Date
    let winEnd: Date
    if (trendRange === 'custom') {
      const to = yearTo ?? NOW.getFullYear()
      const from = yearFrom ?? to
      winEnd = to >= NOW.getFullYear() ? NOW : new Date(to, 11, 31, 23, 59, 59)
      winStart = new Date(from, 0, 1)
    } else {
      const n = trendRange === 'last_2y' ? 24 : trendRange === 'last_3y' ? 36 : 12
      winStart = new Date(NOW.getFullYear(), NOW.getMonth() - (n - 1), 1)
      winEnd = NOW
    }
    const lo = winStart.getTime()
    const hi = winEnd.getTime()
    const counts = new Map<number, number[]>()
    const items = new Map<string, Admission[]>()
    for (const a of allAdmissions) {
      const t = new Date(a.admittedOn).getTime()
      if (isNaN(t) || t < lo || t > hi) continue
      const y = Number(a.admittedOn.slice(0, 4))
      const m = Number(a.admittedOn.slice(5, 7)) - 1
      if (!Number.isFinite(y) || m < 0 || m > 11) continue
      const arr = counts.get(y) ?? Array(12).fill(0)
      arr[m]++
      counts.set(y, arr)
      const k = `${y}-${m}`
      items.set(k, [...(items.get(k) ?? []), a])
    }
    // newest year first — drives the chart's lightness ladder; ≤5 lines (the kit rule)
    const series: YearSeries[] = [...counts.entries()]
      .sort((a, b) => b[0] - a[0])
      .slice(0, CAP)
      .map(([year, values]) => ({ year, values }))

    return { series, items }
  }, [allAdmissions, trendRange, yearFrom, yearTo, NOW])
  const buckets = useMemo(() => losBuckets(rollup?.admissions ?? []), [rollup])

  /* ── drawer openers ── */
  const openNow = () =>
    setDrill({
      title: 'Hospitalised Now',
      explainer: 'Animals with an active admission right now — inpatient and outpatient.',
      icon: 'mdi:hospital-box-outline',
      tone: 'neutral',
      animals: (rollup?.animals ?? [])
        .filter(a => a.currentlyAdmitted)
        .sort((x, y) => y.currentStayDays - x.currentStayDays)
        .map(a => animalRow(a, `${a.currentStayDays}D`, 'warning'))
    })

  const openRepeat = () =>
    setDrill({
      title: 'Repeatedly Hospitalised',
      explainer: 'Animals admitted 2 or more times — fragile animals that keep needing hospital care.',
      icon: 'mdi:repeat',
      tone: 'error',
      animals: (rollup?.animals ?? [])
        .filter(a => a.admissionCount >= 2)
        .sort((x, y) => y.admissionCount - x.admissionCount)
        .map(a => animalRow(a, `${a.admissionCount} times`, 'error'))
    })

  const openLong = () =>
    setDrill({
      title: 'Long Stay — Over 7 Days',
      explainer: 'Animals currently admitted longer than 7 days — not recovering on the current course, or overdue a review.',
      icon: 'mdi:timer-sand',
      tone: 'warning',
      animals: (rollup?.longStay ?? []).map(a => animalRow(a, `${a.currentStayDays}D`, 'warning'))
    })

  const openMortality = () =>
    setDrill({
      title: 'Mortality This Period',
      explainer: 'Admissions that ended in death rather than discharge — case review recommended.',
      icon: 'mdi:heart-pulse',
      tone: 'error',
      animals: (rollup?.mortality ?? []).map(admissionRow)
    })

  // Dot tap → that year-month's admissions (the sheet must match the dot's number).
  const openMonth = (year: number, monthIdx: number) => {
    const list = trend.items.get(`${year}-${monthIdx}`)
    if (!list?.length) return
    const label = `${MONTH_ABBR[monthIdx]} ${year}`
    setDrill({
      title: `${label} — admissions`,
      explainer: `${list.length} admissions started in ${label}.`,
      icon: 'mdi:chart-line',
      tone: 'neutral',
      animals: list.map(admissionRow)
    })
  }

  const openBucket = (label: string) => {
    const b = buckets.find(x => x.label === label)
    if (!b?.items.length) return
    setDrill({
      title: `Length of stay ${label}`,
      explainer: 'Admissions whose stay falls in this band. Long bands = recovery is dragging.',
      icon: 'mdi:timer-sand',
      tone: 'neutral',
      animals: b.items.map(admissionRow)
    })
  }

  const openAdmissions = () =>
    setDrill({
      title: 'Admissions This Period',
      explainer: 'Every admission of this species in the selected window, newest first.',
      icon: 'mdi:hospital-box-outline',
      tone: 'neutral',
      animals: [...(rollup?.admissions ?? [])]
        .sort((x, y) => new Date(y.admittedOn).getTime() - new Date(x.admittedOn).getTime())
        .map(admissionRow)
    })

  const openStays = () =>
    setDrill({
      title: 'Length of Stay',
      explainer: 'The same admissions sorted longest stay first — what the average is made of.',
      icon: 'mdi:timer-sand',
      tone: 'neutral',
      animals: [...(rollup?.admissions ?? [])].sort((x, y) => y.durationDays - x.durationDays).map(admissionRow)
    })

  const openSurgery = (loc: 'hospital' | 'field') =>
    setDrill({
      title: loc === 'field' ? 'On-site (field) surgery' : 'In-hospital surgery',
      explainer:
        loc === 'field'
          ? 'Surgeries performed at the animal’s enclosure — the doctor travelled to the site.'
          : 'Surgeries performed inside a hospital during an admission.',
      icon: 'mdi:medical-bag',
      tone: loc === 'field' ? 'warning' : 'neutral',
      animals: (rollup?.admissions ?? []).filter(a => a.surgery === loc).map(admissionRow)
    })

  if (!rollup || (rollup.admissions.length === 0 && rollup.animalCount === 0)) {
    return <EmptyState message='No hospital data for this species' />
  }

  const adms = rollup.admissions

  /* ── flow derivations (capacity/flow stats, NOT the risk signals) ── */
  const durations = adms.map(a => a.durationDays).filter(d => d > 0).sort((x, y) => x - y)
  const avgStay = durations.length ? Math.round((durations.reduce((s2, d) => s2 + d, 0) / durations.length) * 10) / 10 : 0

  const s = rollup.surgery
  const rate = (compl: number, total: number) => (total ? Math.round((compl / total) * 100) : 0)

  const losTotal = Math.max(1, buckets.reduce((n, b) => n + b.items.length, 0))
  const past14Pct = Math.round((((buckets[3]?.items.length ?? 0) + (buckets[4]?.items.length ?? 0)) / losTotal) * 100)

  /* Mobile V1 phone pass (2026-12-10). First screen = the ONE thing a manager needs: who is
     in hospital care now and what needs a look — ONE SignalsGrid: In Care Now leads (the
     old flow strip's headline figure), the three triage signals (Long Stay > 7 Days,
     Repeatedly Hospitalised, Died in Care — coral, the old band's ink) and the two flow
     volumes (Admissions, Avg Stay — neutral). The flow strip's micro-sparkline + stay-mix
     bars are dropped from the first screen: the trend and Length of Stay cards below carry
     the same data at full width. Every cell still opens the same drill. Then one chart per
     card, stacked (ChartStack): Admissions per month (own 1Y|2Y|3Y|Custom chip, 12 months
     scroll inside the card), Length of Stay, Surgery; then the patients list. */
  const cells = [
    { key: 'now', label: 'In Care Now', count: rollup.hospitalisedNow, tone: 'neutral' as const, onOpen: openNow },
    { key: 'long', label: 'Long Stay > 7 Days', count: rollup.longStay.length, onOpen: openLong },
    { key: 'repeat', label: 'Repeatedly Hospitalised', count: rollup.repeatCount, onOpen: openRepeat },
    { key: 'mortality', label: 'Died in Care', count: rollup.mortality.length, onOpen: openMortality },
    { key: 'admissions', label: 'Admissions', count: adms.length, tone: 'neutral' as const, onOpen: openAdmissions },
    { key: 'stay', label: 'Avg Stay', count: durations.length, display: `${avgStay} D`, tone: 'neutral' as const, onOpen: openStays }
  ]

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
      {/* the screen's one headline — the page window rides its row (Medical Overview grammar) */}
      <PageHead title='Hospital Overview' action={<PeriodDropChip value={range} onChange={setRange} />} />

      <SignalsGrid cells={cells} />

      <ChartStack>
        {/* kit YearLinesChart (THE line standard) — one line per calendar year, Jan–Dec;
            a dot tap opens that month's admissions (the sheet matches the dot) */}
        <ChartSlot
          title='Admissions per Month'
          action={
            <TrendPeriodChip
              value={trendRange}
              onChange={k => (k === 'custom' ? enterCustom() : setTrendRange(k))}
              yearFrom={yearFrom}
              yearTo={yearTo}
              onFrom={setYearFrom}
              onTo={setYearTo}
              years={years}
              cap={CAP}
            />
          }
          minWidth={trend.series.length ? chartScrollWidth(12) : undefined}
        >
          {trend.series.length ? (
            <YearLinesChart series={trend.series} accent={skin.ACCENT_FILL} noun='admissions' height={240} onPoint={openMonth} />
          ) : (
            <EmptyState message='No admissions in this period' />
          )}
        </ChartSlot>

        {/* gapped blocks (user call 2026-09-06): each stay band its own block + label */}
        <ChartSlot title='Length of Stay'>
          <Typography sx={{ ...skin.bodySx, color: skin.MUTED, mb: `${skin.CARD_PAD}px` }}>
            <ToneText tone='critical'>{past14Pct}%</ToneText> of {losTotal.toLocaleString()} admissions run past 14 days
          </Typography>
          <GappedSegmentBar
            segments={buckets.map((b, i) => ({
              key: b.label,
              count: b.items.length,
              color: [skin.ACCENT_FILL, skin.ACCENT_FILL, skin.TONE_FILL.warn, skin.CORAL][i] ?? skin.CORAL,
              text: String(b.items.length),
              sub: b.label,
              onClick: () => openBucket(b.label)
            }))}
          />
        </ChartSlot>

        {/* where surgeries happen — the explainer sub-line dropped (the title says it) */}
        <ChartSlot title={`Surgery · ${s.total.toLocaleString()}`}>
          <GappedSegmentBar
            segments={[
              {
                key: 'hospital',
                count: s.hospital,
                color: skin.TAB_PILL,
                text: `In hospital • ${s.hospital}`,
                sub: `${rate(s.hospital, s.total)}%`,
                onClick: () => openSurgery('hospital')
              },
              {
                key: 'field',
                count: s.field,
                color: skin.ACCENT_FILL,
                text: `Field • ${s.field}`,
                sub: `${rate(s.field, s.total)}%`,
                onClick: () => openSurgery('field')
              }
            ]}
          />
        </ChartSlot>
      </ChartStack>

      {/* the patients themselves — Admitted / Discharged / Mortality */}
      <AdmissionsSection admissions={allAdmissions} onAnimal={aid => setRecordAid(aid)} />

      <SignalDrawer payload={drill} onClose={() => setDrill(null)} onAnimal={aid => setRecordAid(aid)} />
      <AnimalHealthRecord aid={recordAid} clinical={clinical} onClose={() => setRecordAid(null)} />
    </Box>
  )
}

export default HospitalTab
