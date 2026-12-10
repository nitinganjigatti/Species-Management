'use client'

/*
 * Lab Module tab — species-scoped LIMS rollup for management users, derived from the clinical
 * sidecar (see ./lab/lab.ts). Post-feedback layout (lab_8_1_3 mock, stakeholder 2026-07-30;
 * Tests by Lab retired 2026-09-02): pulse (request stats + trend) → Recurring Tests card
 * (Frequently Repeated | Long-term Monitoring underline sub-tabs) → All Tests, all on the
 * standard pagination (footer only past 10 rows) → drill sheets ending in per-animal result
 * trends. Tests are THE primary cut. Every drill is the 2026-09-02 sheet anatomy (animal
 * cards → trend / request detail) — SignalDrawer + AnimalHealthRecord retired from this tab.
 * Mobile V1 phone pass (2026-12-10): PageHead → SignalsGrid (Requests · Pending) → ChartSlot
 * trend (kit TrendPeriodChip, scrolls in-card) → Recurring / All Tests as kit FigureCards;
 * scope page = PageHead back + ListHeaderCard rails + ListControls; sheets list rows.
 */
import React, { useMemo, useState } from 'react'
import { Box } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import type { SpeciesClinical } from 'src/lib/api/species-management/detail'
import {
  AnimalCardRow,
  AnimalIdCard,
  CardList,
  CategoryFilter,
  ChartSlot,
  EmptyState,
  HeroPhotoContext,
  ListControls,
  ListHeaderCard,
  PeriodDropChip,
  RowMetaText,
  Sheet,
  SheetDrawer,
  SheetEmpty,
  SheetHeader,
  SheetRow,
  SheetSection,
  SheetTabs,
  sheetPaperSx,
  SHEET_PX,
  SignalsGrid,
  StatusChip,
  synthAnimalIdentity,
  TabRail,
  TrendAreaChart
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import {
  resolveRange,
  type RangeSelection
} from 'src/views/pages/species-management/mobile1/dashboard/DashboardDateRange'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import { FigureCard } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import { factLine, RecordHead, ToneText } from 'src/views/pages/species-management/mobile1/kit/RecordHead'
import { PageHead } from 'src/views/pages/species-management/mobile1/kit/PageHead'
import { TrendPeriodChip } from 'src/views/pages/species-management/mobile1/kit/TrendPeriodChip'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import SpeciesFilterSheet from 'src/views/pages/species-management/mobile1/SpeciesFilterSheet'
import {
  buildLabRequests,
  computeLab,
  MONITORED_CONDITION,
  monitoredAnimals,
  monthlyLabRequests,
  TEST_MEASURES,
  type LabRequest,
  type LabTestResult,
  type MonitoredAnimal,
  type RepeatSameTest
} from './lab/lab'
import ResultTrendChart from './lab/ResultTrendChart'

const cc = (theme: any) => theme.palette.customColors as Record<string, string>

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

const STATUS_LABEL: Record<LabRequest['status'], string> = {
  completed: 'Completed',
  pending: 'Pending'
}
type PillTone = 'success' | 'warning' | 'error' | 'neutral'
const STATUS_TONE: Record<LabRequest['status'], PillTone> = {
  completed: 'success',
  pending: 'neutral'
}
const RESULT_LABEL: Record<LabTestResult, string> = {
  normal: 'Normal',
  high: 'High',
  low: 'Low',
  positive: 'Positive',
  detected: 'Detected'
}
const RESULT_TONE: Record<LabTestResult, 'success' | 'warning' | 'error'> = {
  normal: 'success',
  high: 'warning',
  low: 'warning',
  positive: 'error',
  detected: 'error'
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fmtDMY = (iso: string): string => {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso

  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

/** "Since Feb 2025" — monitored-from meta line. */
const fmtMY = (iso: string): string => {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso

  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

const pageSlice = <T,>(rows: T[], pm: { page: number; pageSize: number }): T[] =>
  rows.slice(pm.page * pm.pageSize, (pm.page + 1) * pm.pageSize)

/* ── scope page — stat cells + trend months open THIS, not a sheet (user call 2026-09-02:
 * list-level drills are pages with a back button, the Vaccination pattern; sheets are for
 * leaves only). Animal Wise | Request Wise underline tabs; Request Wise splits Single / Pool
 * (a pool = ONE request covering several animals, its result counted for every member).
 * Animal row → that animal's requests in a bottom sheet (no further click); request rows are
 * NOT wired — the real app's lab-request detail page owns that navigation. */
/* ── shared table identity cells (scope page + test sheet) ─────────────────── */
const AnimalIdCell: React.FC<{ aid: string; name?: string; site?: string; enclosure?: string; showSite?: boolean }> = ({
  aid,
  name,
  site,
  enclosure,
  showSite
}) => {
  const heroPhoto = React.useContext(HeroPhotoContext)
  const s = synthAnimalIdentity(aid)

  return (
    // TABLE-VIEW minimal card = the Population grammar (user call 2026-09-05): EXACTLY
    // 3 text rows — two identifiers + ONE location line (site while the visible list
    // spans sites, enclosure once it's a single site); photo 94 → 75.
    <AnimalIdCard
      identifiers={s.identifiers}
      enclosure={showSite ? undefined : enclosure || s.enclosure}
      site={showSite ? site : undefined}
      tag={s.tag}
      name={name && name !== aid ? name : undefined}
      size={75}
      photo={s.hasPhoto ? heroPhoto?.src : undefined}
      photoPos={heroPhoto?.bgPos}
    />
  )
}

type StatusFilter = 'all' | LabRequest['status']

const ScopePage: React.FC<{
  title: string
  /** The FULL request universe — the scope the user arrived with is just the initial filter. */
  requests: LabRequest[]
  initialStatus: StatusFilter
  initialRange: RangeSelection
  /** Extra pre-applied facets (e.g. a tapped test → { test: ['Glucose'] }). */
  initialExtra?: Record<string, string[]>
  /** When exactly ONE numeric test is filtered, an animal row opens its result trend here. */
  onTrend?: (aid: string, test: string) => void
  onBack: () => void
}> = ({ title, requests: universe, initialStatus, initialRange, initialExtra, onTrend, onBack }) => {
  const [tab, setTab] = useState<'animals' | 'requests'>('animals')
  const [reqKind, setReqKind] = useState<'single' | 'pool'>('single')
  const [q, setQ] = useState('')
  const [animPm, setAnimPm] = useState({ page: 0, pageSize: 10 })
  const [reqPm, setReqPm] = useState({ page: 0, pageSize: 10 })
  const [animalSheet, setAnimalSheet] = useState<{ aid: string; name?: string; items: LabRequest[] } | null>(null)

  /* filters — ALL facets live inside the ONE Filters sheet beside the search (user call
   * 2026-09-02: no upfront dropdowns). The arrival scope pre-fills status/period; the period
   * shows as a clearable chip. */
  const [range, setRange] = useState<RangeSelection>(initialRange)
  const [extra, setExtra] = useState<Record<string, string[]>>(() => ({
    ...(initialStatus === 'all' ? {} : { status: [STATUS_LABEL[initialStatus]] }),
    ...(initialExtra ?? {})
  }))
  const [sheetOpen, setSheetOpen] = useState(false)
  const resetPages = () => {
    setAnimPm(p => ({ ...p, page: 0 }))
    setReqPm(p => ({ ...p, page: 0 }))
  }


  /* status + period first (the scope), then site, then the sheet facets */
  const { from: rFrom, to: rTo } = resolveRange(range, new Date())
  const inRange = (s: string) => {
    const t = new Date(s).getTime()
    if (isNaN(t)) return true

    return (!rFrom || t >= rFrom.getTime()) && t <= rTo.getTime()
  }
  const scoped = universe.filter(r => inRange(r.date))
  const statusSel = extra.status || []
  const siteSel = extra.site || []
  const testSel = extra.test || []
  const labSel = extra.lab || []
  const items = scoped.filter(
    r =>
      (!statusSel.length || statusSel.includes(STATUS_LABEL[r.status])) &&
      (!siteSel.length || siteSel.includes(r.site)) &&
      (!testSel.length || r.tests.some(t => testSel.includes(t.name))) &&
      (!labSel.length || labSel.includes(r.lab))
  )

  /* the ONE filter sheet's facets — all counted from the period-scoped universe */
  const facets = (() => {
    const count = (vals: string[]) => {
      const m = new Map<string, number>()
      vals.forEach(v => m.set(v, (m.get(v) ?? 0) + 1))

      return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([value, n]) => ({ value, label: value, count: n }))
    }

    return [
      { key: 'status', label: 'Status', options: count(scoped.map(r => STATUS_LABEL[r.status])) },
      { key: 'site', label: 'Site', options: count(scoped.map(r => r.site)) },
      { key: 'test', label: 'Test', options: count(scoped.flatMap(r => r.tests.map(t => t.name))) },
      { key: 'lab', label: 'Lab', options: count(scoped.map(r => r.lab)) }
    ]
  })()
  const filterCount = statusSel.length + siteSel.length + testSel.length + labSel.length
  // Card location-line rule (user 2026-09-05): SITE while the VISIBLE list spans >1 site,
  // ENCLOSURE once a site filter narrows it (or all rows sit on one site) — so the check
  // reads the filtered items, not the universe.
  const multiSite = new Set(items.map(r => r.site)).size > 1
  const needle = q.trim().toLowerCase()

  /* animal-wise rollup — POOL requests count for EVERY member animal (the shared result
   * applies to each of them). */
  const animalsAll = (() => {
    const membersOf = (r: LabRequest) => r.pool ?? [{ aid: r.aid, name: r.name, site: r.site, enclosure: r.enclosure }]
    const m = new Map<string, LabRequest[]>()
    const meta = new Map<string, { name: string; site: string; enclosure: string }>()
    for (const r of items)
      for (const a of membersOf(r)) {
        const list = m.get(a.aid)
        if (list) list.push(r)
        else m.set(a.aid, [r])
        if (!meta.has(a.aid)) meta.set(a.aid, a)
      }

    return [...m.entries()]
      .map(([aid, rs]) => {
        const sorted = [...rs].sort((a, b) => (a.date < b.date ? 1 : -1))
        const a = meta.get(aid)!

        return {
          id: aid,
          aid,
          name: a.name,
          site: a.site,
          enclosure: a.enclosure,
          requests: rs.length,
          tests: rs.reduce((s2, r) => s2 + r.tests.length, 0),
          last: sorted[0].date,
          items: sorted
        }
      })
      .sort((a, b) => b.requests - a.requests)
  })()
  const animals = needle
    ? animalsAll.filter(a => a.aid.toLowerCase().includes(needle) || (a.name || '').toLowerCase().includes(needle))
    : animalsAll

  const requestsAll = [...items].sort((a, b) => (a.date < b.date ? 1 : -1))
  const singles = requestsAll.filter(r => !r.pool)
  const pools = requestsAll.filter(r => r.pool)
  const kindAll = reqKind === 'single' ? singles : pools
  const requests = needle
    ? kindAll.filter(
        r =>
          r.id.toLowerCase().includes(needle) ||
          r.aid.toLowerCase().includes(needle) ||
          (r.name || '').toLowerCase().includes(needle) ||
          r.lab.toLowerCase().includes(needle) ||
          r.doctor.toLowerCase().includes(needle)
      )
    : kindAll

  /* Phone cards (Mobile V1 2026-12-10, kit FigureCard). Animal Wise: the minimal card leads,
   * REQUESTS is the key figure, tests · last request ride one quiet line. Single requests:
   * the animal leads (one animal per request), the status chip sits on the request line.
   * Pool requests: the request leads (RecordHead), its member count is the figure. */
  const openAnimal = (row: (typeof animalsAll)[number]) => {
    const soloTest = testSel.length === 1 ? testSel[0] : null
    if (soloTest && TEST_MEASURES[soloTest] && onTrend) onTrend(row.aid, soloTest)
    else setAnimalSheet(row)
  }
  const statusChip = (r: LabRequest) => <StatusChip label={STATUS_LABEL[r.status]} tone={STATUS_TONE[r.status]} />

  // Filter badge = the sheet facets + the period chip (the old applied-chip row, now a count).
  const badge = filterCount + (range.preset !== 'all' ? 1 : 0)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
      {/* back + scope title (the inner-page grammar) */}
      <PageHead title={title} onBack={onBack} />

      <ListHeaderCard
        tabs={
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.CARD_PAD}px` }}>
            <TabRail
              tabs={[
                { key: 'animals', label: 'Animal Wise', count: animalsAll.length },
                { key: 'requests', label: 'Request Wise', count: requestsAll.length }
              ]}
              value={tab}
              onChange={k => setTab(k as 'animals' | 'requests')}
              equal
              inset={skin.CARD_PAD}
            />
            {/* Single | Pool — a pool is ONE request for several animals, one shared result */}
            {tab === 'requests' && (
              <TabRail
                variant='pill'
                equal
                tabs={[
                  { key: 'single', label: 'Single', count: singles.length },
                  { key: 'pool', label: 'Pool', count: pools.length }
                ]}
                value={reqKind}
                onChange={k => {
                  setReqKind(k as typeof reqKind)
                  setReqPm({ page: 0, pageSize: 10 })
                }}
              />
            )}
          </Box>
        }
      >
        <ListControls
          search={q}
          onSearch={v => {
            setQ(v)
            resetPages()
          }}
          searchPlaceholder='Search animal or request…'
          onFilter={() => setSheetOpen(true)}
          filterCount={badge}
        >
          <PeriodDropChip
            fill
            value={range}
            onChange={r => {
              setRange(r)
              resetPages()
            }}
          />
        </ListControls>
      </ListHeaderCard>

      {tab === 'animals' ? (
        <>
          <CardList empty='No animals match your search'>
            {pageSlice(animals, animPm).map(a => (
              <FigureCard
                key={a.id}
                head={<AnimalIdCell {...a} showSite={multiSite} />}
                lines={[factLine([`${a.tests.toLocaleString()} ${a.tests === 1 ? 'test' : 'tests'}`, fmtDMY(a.last)])]}
                figure={a.requests.toLocaleString()}
                figureSub={a.requests === 1 ? 'request' : 'requests'}
                onClick={() => openAnimal(a)}
              />
            ))}
          </CardList>
          <CardPager total={animals.length} paginationModel={animPm} onChange={setAnimPm} scrollTop={false} />
        </>
      ) : (
        <>
          {/* request cards are deliberately NOT tappable — the real app's lab-request
              detail page owns that navigation */}
          <CardList empty={needle ? 'No requests match your search' : `No ${reqKind} requests in this scope`}>
            {pageSlice(requests, reqPm).map(r =>
              reqKind === 'single' ? (
                <FigureCard
                  key={r.id}
                  head={<AnimalIdCell {...r} showSite={multiSite} />}
                  details={
                    <RecordHead
                      icon='mdi:flask-outline'
                      title={r.id}
                      sub={factLine([r.lab, `${r.tests.length} ${r.tests.length === 1 ? 'test' : 'tests'}`, fmtDMY(r.date)])}
                      trailing={statusChip(r)}
                    />
                  }
                />
              ) : (
                <FigureCard
                  key={r.id}
                  head={<RecordHead icon='mdi:flask-outline' title={r.id} sub={r.lab} trailing={statusChip(r)} />}
                  lines={[factLine([r.doctor, fmtDMY(r.date), `${r.tests.length} ${r.tests.length === 1 ? 'test' : 'tests'}`])]}
                  figure={(r.pool?.length ?? 1).toLocaleString()}
                  figureSub='animals'
                />
              )
            )}
          </CardList>
          <CardPager total={requests.length} paginationModel={reqPm} onChange={setReqPm} scrollTop={false} />
        </>
      )}

      {/* Animal row tap → that animal's requests, one bottom sheet, read-only (no click). */}
      <SheetDrawer open={!!animalSheet} onClose={() => setAnimalSheet(null)} PaperProps={{ sx: sheetPaperSx('lg') }}>
        {animalSheet && (
          <Sheet>
            <SheetHeader
              avatar
              title={animalSheet.name && animalSheet.name !== animalSheet.aid ? animalSheet.name : `AID: ${animalSheet.aid}`}
              stats={[{ label: 'Requests', value: animalSheet.items.length }]}
              onClose={() => setAnimalSheet(null)}
            />
            <Box sx={{ flex: 1, overflowY: 'auto', px: SHEET_PX, pb: 3, mt: 1 }}>
              {animalSheet.items.map((r, i) => {
                return (
                  <SheetRow
                    key={r.id}
                    icon='mdi:flask-outline'
                    title={r.id}
                    caption={`${r.doctor} · ${r.lab}${r.pool ? ` · Pool of ${r.pool.length}` : ''}`}
                    when={fmtDMY(r.date)}
                    trailing={<StatusChip label={STATUS_LABEL[r.status]} tone={STATUS_TONE[r.status]} />}
                    last={i === animalSheet.items.length - 1}
                  />
                )
              })}
            </Box>
          </Sheet>
        )}
      </SheetDrawer>

      <SpeciesFilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title='Filters'
        sections={facets}
        selected={extra}
        onApply={sel => {
          setExtra(sel)
          resetPages()
        }}
        onClearAll={() => setRange({ preset: 'all', start: null, end: null })}
      />
    </Box>
  )
}

/* ── main tab ────────────────────────────────────────────────────────────── */
interface Props {
  clinical?: SpeciesClinical | null
}

const LabTab: React.FC<Props> = ({ clinical }) => {
  const theme = useTheme() as any
  const c = cc(theme)
  const [range, setRange] = useState<RangeSelection>({ preset: 'all', start: null, end: null })
  /* THE standard period control (user call 2026-09-06): 1Y | 2Y | 3Y | Custom — the CoL
     grammar; 'All' retired into Custom (demo review 2026-09-04). Custom = year From/To, cap 5. */
  const [trendRange, setTrendRange] = useState<'last_1y' | 'last_2y' | 'last_3y' | 'custom'>('last_1y')
  const [yearFrom, setYearFrom] = useState<number | null>(null)
  const [yearTo, setYearTo] = useState<number | null>(null)
  // Request drills (pulse stats + trend months): scope PAGE (back button) with its own filter
  // bar — the arrival scope is just the pre-applied status/period (user call 2026-09-02).
  const [scope, setScope] = useState<{ status: StatusFilter; range: RangeSelection; extra?: Record<string, string[]> } | null>(null)
  const [trendEntry, setTrendEntry] = useState<RepeatSameTest | null>(null)
  const [monitorTest, setMonitorTest] = useState<string | null>(null)
  // Test drill sheet — bottom sheet with the PAGE-STYLE tables inside (user call 2026-09-02):
  // Animal Wise / Request Wise tabs, standard pagination; an animal row opens its trend.
  const [testSheet, setTestSheet] = useState<string | null>(null)
  const [testSheetTab, setTestSheetTab] = useState<'animals' | 'requests'>('animals')
  const [testAnimPm, setTestAnimPm] = useState({ page: 0, pageSize: 10 })
  const [testReqPm, setTestReqPm] = useState({ page: 0, pageSize: 10 })
  const openTestSheet = (test: string) => {
    setTestSheetTab('animals')
    setTestAnimPm({ page: 0, pageSize: 10 })
    setTestReqPm({ page: 0, pageSize: 10 })
    setTestSheet(test)
  }
  // Recurring Tests card — underline sub-tabs (Necropsy pattern) + standard pagination
  // (footer shows itself only past 10 rows — DetailTable's built-in rule).
  const [chronicTab, setChronicTab] = useState<'repeat' | 'monitor'>('repeat')
  const [testsPm, setTestsPm] = useState({ page: 0, pageSize: 10 })
  const [repeatPm, setRepeatPm] = useState({ page: 0, pageSize: 10 })
  const [monitorPm, setMonitorPm] = useState({ page: 0, pageSize: 10 })
  // Table searches (shown only past 10 rows) — typing resets the page.
  const [testsQ, setTestsQ] = useState('')
  // department-wise filter on All Tests (demo review 2026-09-04)
  const [testsDept, setTestsDept] = useState<string | null>(null)
  const [chronicQ, setChronicQ] = useState('')
  const inWin = useWindow(range)

  const now = useMemo(() => new Date(), [])
  const rollup = useMemo(() => computeLab(clinical, inWin, now), [clinical, range, now])
  const allRequests = useMemo(() => buildLabRequests(clinical, now), [clinical, now])
  // Long-term monitoring pairs — UNWINDOWED on purpose (a lifelong signal must not drop off
  // the table because the page period is "Last 1 year"); test-wise rollup happens below.
  const monitoring = useMemo(() => monitoredAnimals(allRequests, now), [allRequests, now])

  // Years the data actually covers — for the Custom year From/To pickers.
  const years = useMemo(() => {
    let first = now.getFullYear()
    for (const r of allRequests) {
      const y = new Date(r.date).getFullYear()
      if (!isNaN(y) && y < first) first = y
    }

    return Array.from({ length: now.getFullYear() - first + 1 }, (_, i) => now.getFullYear() - i)
  }, [allRequests, now])
  const CAP = 5
  const enterCustom = () => {
    setTrendRange('custom')
    if (yearFrom == null && yearTo == null) {
      setYearFrom(Math.max(years[years.length - 1] ?? now.getFullYear(), now.getFullYear() - (CAP - 1)))
      setYearTo(now.getFullYear())
    }
  }

  const trend = useMemo(() => {
    if (trendRange === 'custom') {
      const to = yearTo ?? now.getFullYear()
      const from = yearFrom ?? to
      // anchor at the window's end (or today when it ends this year); span = whole years
      const anchor = to >= now.getFullYear() ? now : new Date(to, 11, 31)
      const months = (to - from) * 12 + anchor.getMonth() + 1

      return monthlyLabRequests(allRequests, Math.max(1, months), anchor)
    }

    return monthlyLabRequests(allRequests, trendRange === 'last_2y' ? 24 : trendRange === 'last_3y' ? 36 : 12, now)
  }, [allRequests, trendRange, yearFrom, yearTo, now])

  /* ── scope openers — stat cells + trend months open the inner PAGE; the tapped thing
   * becomes the page's pre-applied filter (status or a custom month range) ── */
  const openMonth = (i: number) => {
    if (!trend.perMonth[i]?.length) return
    const [mon, yr] = trend.labels[i].split(' ')
    const mi = MONTHS.indexOf(mon)
    const y = Number(yr)
    if (mi < 0 || !y) return
    setScope({ status: 'all', range: { preset: 'custom', start: new Date(y, mi, 1), end: new Date(y, mi + 1, 0) } })
  }

  const openStatus = (k: LabRequest['status']) => setScope({ status: k, range })

  if (!rollup) {
    return <EmptyState message='No lab data for this species' />
  }

  const reqTotal = rollup.requests.length

  /* THE primary cut — every test used on this species: unique animals + test count, busiest
   * first. items = requests carrying the test (deduped) for the drill sheet. */
  const allTests = (() => {
    const m = new Map<string, { animals: Set<string>; tests: number; items: LabRequest[]; dept: string }>()
    for (const r of rollup.requests) {
      const seenInReq = new Set<string>()
      for (const t of r.tests) {
        let e = m.get(t.name)
        if (!e) {
          e = { animals: new Set(), tests: 0, items: [], dept: t.dept }
          m.set(t.name, e)
        }
        e.tests++
        e.animals.add(r.aid)
        if (!seenInReq.has(t.name)) {
          e.items.push(r)
          seenInReq.add(t.name)
        }
      }
    }

    return [...m.entries()]
      .map(([test, e]) => ({ test, animals: e.animals.size, tests: e.tests, items: e.items, dept: e.dept }))
      .sort((a, b) => b.tests - a.tests)
  })()

  /* Frequently repeated tests — the rollup's repeatSameTest signal (same test ≥3 times on one
   * animal inside the rolling window) aggregated TEST-wise. Numeric analytes only: the drill
   * ends in a per-animal result TREND, and only measured tests can trend (user call 2026-09-02 —
   * trend-only scope; qualitative repeats deliberately out until asked for). */
  const repeatTests = (() => {
    const m = new Map<string, RepeatSameTest[]>()
    for (const e of rollup.repeatSameTest) {
      if (!TEST_MEASURES[e.test]) continue
      const list = m.get(e.test)
      if (list) list.push(e)
      else m.set(e.test, [e])
    }

    return [...m.entries()]
      .map(([test, entries]) => {
        let tests = 0
        let abnormal = 0
        let last = ''
        for (const e of entries) {
          tests += e.times
          for (const r of e.requests) {
            const t = r.tests.find(x => x.name === test)
            if (t?.result && t.result !== 'normal') abnormal++
            if (r.date > last) last = r.date
          }
        }
        const dept = entries[0]?.requests[0]?.tests.find(t => t.name === test)?.dept ?? ''

        return { test, dept, animals: entries.length, tests, abnormal, last, entries }
      })
      .sort((a, b) => b.animals - a.animals || b.tests - a.tests)
  })()
  /* ONE animal's full (unwindowed) history for one test — feeds the trend leaf from the
   * scope page. Pool requests count when the animal is a member (shared result). */
  const animalTestEntry = (aid: string, test: string): RepeatSameTest | null => {
    const items = allRequests.filter(
      r => (r.aid === aid || r.pool?.some(a2 => a2.aid === aid)) && r.tests.some(t => t.name === test)
    )
    if (!items.length) return null
    const sorted = [...items].sort((a2, b2) => (a2.date < b2.date ? -1 : 1))
    const dates = sorted.map(r => new Date(r.date).getTime())
    let lastResult: LabTestResult | undefined
    for (let i = sorted.length - 1; i >= 0; i--) {
      const t = sorted[i].tests.find(x => x.name === test)
      if (t?.result) {
        lastResult = t.result
        break
      }
    }
    const rec = sorted[sorted.length - 1]

    return {
      aid,
      name: rec.pool ? rec.pool.find(a2 => a2.aid === aid)?.name ?? rec.name : rec.name,
      site: rec.site,
      enclosure: rec.enclosure,
      test,
      times: sorted.length,
      spanDays: Math.max(1, Math.round((dates[dates.length - 1] - dates[0]) / 86400000)),
      lastResult,
      requests: sorted
    }
  }

  /* Long-term monitoring — chronic-case tests, TEST-wise (pairs derived above, unwindowed).
   * Condition = reference map (what the analyte classically monitors), never a per-animal
   * diagnosis (the Medical no-synth-chronic rule). */
  const monitorTests = (() => {
    const m = new Map<string, MonitoredAnimal[]>()
    for (const e of monitoring) {
      const list = m.get(e.test)
      if (list) list.push(e)
      else m.set(e.test, [e])
    }

    return [...m.entries()]
      .map(([test, entries]) => ({
        test,
        measure: TEST_MEASURES[test],
        condition: MONITORED_CONDITION[test] ?? '—',
        animals: entries.length,
        outOfRange: entries.filter(e => e.lastResult === 'high' || e.lastResult === 'low').length,
        tests: entries.reduce((s2, e) => s2 + e.times, 0),
        entries
      }))
      .sort((a, b) => b.animals - a.animals)
  })()
  const monitorSel = monitorTest ? monitorTests.find(t => t.test === monitorTest) ?? null : null

  /* Δ vs the previous window of equal length (hidden on "All time"). */
  const { from: winFrom, to: winTo } = resolveRange(range, new Date())
  let deltaPct: number | null = null
  if (winFrom) {
    const span = winTo.getTime() - winFrom.getTime()
    const prevCount = allRequests.filter(r => {
      const t = new Date(r.date).getTime()

      return !isNaN(t) && t >= winFrom.getTime() - span && t < winFrom.getTime()
    }).length
    if (prevCount > 0) deltaPct = Math.round(((reqTotal - prevCount) / prevCount) * 100)
  }

  const testAvg = allTests.length ? allTests.reduce((s2, t) => s2 + t.tests, 0) / allTests.length : 0
  const testRowsAll = allTests.map((t, i) => ({ ...t, id: i }))
  const testDepts = [...new Set(allTests.map(t => t.dept))].sort()
  const testsNeedle = testsQ.trim().toLowerCase()
  const testRows = testRowsAll.filter(
    t => (!testsDept || t.dept === testsDept) && (!testsNeedle || t.test.toLowerCase().includes(testsNeedle))
  )

  const chronicNeedle = chronicQ.trim().toLowerCase()
  const repeatRowsAll = repeatTests.map((t, i) => ({ ...t, id: i }))
  const repeatRows = chronicNeedle
    ? repeatRowsAll.filter(r => r.test.toLowerCase().includes(chronicNeedle) || r.dept.toLowerCase().includes(chronicNeedle))
    : repeatRowsAll
  const monitorRowsAll = monitorTests.map((t, i) => ({ ...t, id: i }))
  const monitorRows = chronicNeedle
    ? monitorRowsAll.filter(
        r =>
          r.test.toLowerCase().includes(chronicNeedle) ||
          r.condition.toLowerCase().includes(chronicNeedle) ||
          (r.measure?.measure ?? '').toLowerCase().includes(chronicNeedle)
      )
    : monitorRowsAll
  const testsWord = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'test' : 'tests'}`

  /* Mobile V1 phone pass (2026-12-10). First screen = the lab's pulse: requests raised in the
     window and how many still wait (Pending) — ONE SignalsGrid (the two-status lifecycle,
     nothing added); the vs-previous change rides inline in the Requests figure (it compares
     the same window). Then the monthly trend (own 1Y|2Y|3Y|Custom chip, scrolls inside its
     card), Recurring Tests and All Tests as card lists. The three act headers are dropped
     (one headline per screen — each section is titled by its own header card). Every stat,
     month, test and animal still opens the same page / sheet. */
  const delta = deltaPct != null ? ` ${deltaPct > 0 ? '▲' : '▼'}${Math.abs(deltaPct)}%` : ''
  const cells = [
    { key: 'requests', label: 'Requests', count: reqTotal, display: `${reqTotal.toLocaleString()}${delta}`, tone: 'neutral' as const, onOpen: () => setScope({ status: 'all', range }) },
    { key: 'pending', label: 'Pending', count: rollup.totals.pending, tone: 'neutral' as const, onOpen: () => openStatus('pending') }
  ]

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
      {scope && (
        <ScopePage
          key={`${scope.status}|${scope.range.preset}|${scope.range.start ?? ''}|${JSON.stringify(scope.extra ?? {})}`}
          title='Lab Requests'
          requests={allRequests}
          initialStatus={scope.status}
          initialRange={scope.range}
          initialExtra={scope.extra}
          onTrend={(aid, test) => {
            const e = animalTestEntry(aid, test)
            if (e) setTrendEntry(e)
          }}
          onBack={() => setScope(null)}
        />
      )}

      {!scope && (
        <>
          <PageHead title='Lab Overview' action={<PeriodDropChip value={range} onChange={setRange} />} />

          <SignalsGrid cells={cells} />

          {/* month tap → the scope page pre-filtered to that month */}
          <ChartSlot
            title='Requests per Month'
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
          >
            <TrendAreaChart values={trend.values} labels={trend.labels} color={skin.ACCENT_FILL} name='Lab requests' height={230} onPointClick={openMonth} scrollable />
          </ChartSlot>

          {/* RECURRING TESTS — Frequently Repeated (dense bursts) | Long-term Monitoring
              (year+ cadence); card → drill sheet → per-animal trend */}
          {(repeatTests.length > 0 || monitorTests.length > 0) && (
            <>
              <ListHeaderCard
                title='Recurring Tests'
                tabs={
                  <TabRail
                    tabs={[
                      { key: 'repeat', label: 'Frequently Repeated', count: repeatTests.length },
                      { key: 'monitor', label: 'Long-term Monitoring', count: monitorTests.length }
                    ]}
                    value={chronicTab}
                    onChange={k => setChronicTab(k as 'repeat' | 'monitor')}
                    inset={skin.CARD_PAD}
                  />
                }
              >
                <ListControls
                  search={chronicQ}
                  onSearch={v => {
                    setChronicQ(v)
                    setRepeatPm(p => ({ ...p, page: 0 }))
                    setMonitorPm(p => ({ ...p, page: 0 }))
                  }}
                  searchPlaceholder='Search tests…'
                />
              </ListHeaderCard>

              {chronicTab === 'repeat' ? (
                <>
                  <CardList empty={chronicNeedle ? 'No tests match your search' : 'No frequently repeated tests in this period'}>
                    {pageSlice(repeatRows, repeatPm).map(r => (
                      <FigureCard
                        key={r.id}
                        title={r.test}
                        lines={[
                          r.dept,
                          factLine([
                            testsWord(r.tests),
                            r.abnormal ? <ToneText tone='critical'>{r.abnormal.toLocaleString()} abnormal</ToneText> : null,
                            `Last ${fmtDMY(r.last)}`
                          ])
                        ]}
                        figure={r.animals.toLocaleString()}
                        figureSub='animals'
                        onClick={() => openTestSheet(r.test)}
                      />
                    ))}
                  </CardList>
                  <CardPager total={repeatRows.length} paginationModel={repeatPm} onChange={setRepeatPm} scrollTop={false} />
                </>
              ) : (
                <>
                  <CardList empty={chronicNeedle ? 'No tests match your search' : 'No animals on long-term monitoring'}>
                    {pageSlice(monitorRows, monitorPm).map(r => (
                      <FigureCard
                        key={r.id}
                        title={r.test}
                        lines={[
                          r.condition,
                          factLine([
                            r.measure ? `${r.measure.measure} · ${r.measure.unit}` : null,
                            r.outOfRange ? <ToneText tone='critical'>{r.outOfRange.toLocaleString()} out of range</ToneText> : null,
                            testsWord(r.tests)
                          ])
                        ]}
                        figure={r.animals.toLocaleString()}
                        figureSub='animals'
                        onClick={() => setMonitorTest(r.test)}
                      />
                    ))}
                  </CardList>
                  <CardPager total={monitorRows.length} paginationModel={monitorPm} onChange={setMonitorPm} scrollTop={false} />
                </>
              )}
            </>
          )}

          {/* ALL TESTS — the primary cut: department chip + search; tests the key figure
              (coral when well above this species' average, the old cell's rule) */}
          <ListHeaderCard title='All Tests' count={testRows.length}>
            <ListControls
              search={testsQ}
              onSearch={v => {
                setTestsQ(v)
                setTestsPm(p => ({ ...p, page: 0 }))
              }}
              searchPlaceholder='Search tests…'
            >
              <CategoryFilter
                fill
                options={testDepts}
                value={testsDept}
                onChange={v => {
                  setTestsDept(v)
                  setTestsPm(p => ({ ...p, page: 0 }))
                }}
                placeholder='All Departments'
                title='Department'
              />
            </ListControls>
          </ListHeaderCard>
          <CardList empty='No tests match your search'>
            {pageSlice(testRows, testsPm).map(t => (
              <FigureCard
                key={t.id}
                title={t.test}
                lines={[factLine([t.dept, `${t.animals.toLocaleString()} ${t.animals === 1 ? 'animal' : 'animals'}`])]}
                figure={t.tests.toLocaleString()}
                figureColor={t.tests >= testAvg * 1.3 ? skin.CORAL : undefined}
                figureSub='tests'
                onClick={() => openTestSheet(t.test)}
              />
            ))}
          </CardList>
          <CardPager total={testRows.length} paginationModel={testsPm} onChange={setTestsPm} scrollTop={false} />
        </>
      )}

      {/* Test drill sheet — the page-style TABLES inside a bottom sheet (user call
          2026-09-02): Animal Wise / Request Wise tabs; animal row → result trend. */}
      <SheetDrawer open={!!testSheet} onClose={() => setTestSheet(null)} PaperProps={{ sx: sheetPaperSx('xl') }}>
        {testSheet &&
          (() => {
            const items = rollup.requests.filter(r => r.tests.some(t => t.name === testSheet))
            const multiSite = new Set(items.map(r => r.site)).size > 1

            /* animal-wise — pool members each count the shared result */
            const membersOf = (r: LabRequest) => r.pool ?? [{ aid: r.aid, name: r.name, site: r.site, enclosure: r.enclosure }]
            const am = new Map<string, LabRequest[]>()
            const meta = new Map<string, { name: string; site: string; enclosure: string }>()
            for (const r of items)
              for (const a of membersOf(r)) {
                const list = am.get(a.aid)
                if (list) list.push(r)
                else am.set(a.aid, [r])
                if (!meta.has(a.aid)) meta.set(a.aid, a)
              }
            const animalRows = [...am.entries()]
              .map(([aid, rs]) => {
                const sorted = [...rs].sort((a, b) => (a.date < b.date ? 1 : -1))
                let lastResult: LabTestResult | undefined
                for (const r of sorted) {
                  const t = r.tests.find(x => x.name === testSheet)
                  if (t?.result) {
                    lastResult = t.result
                    break
                  }
                }

                return { id: aid, aid, ...meta.get(aid)!, tests: rs.length, lastResult, last: sorted[0].date }
              })
              .sort((a, b) => b.tests - a.tests)

            const requestRows = [...items].sort((a, b) => (a.date < b.date ? 1 : -1))

            const resultChip = (r?: LabTestResult) =>
              r ? <StatusChip label={RESULT_LABEL[r]} tone={RESULT_TONE[r]} /> : <StatusChip label='Awaiting Result' tone='neutral' />

            return (
              <Sheet>
                <SheetHeader
                  title={testSheet}
                  icon='mdi:chart-line-variant'
                  iconTone={{ bg: c.displaybgPrimary, fg: c.OnPrimaryContainer }}
                  stats={[
                    { label: 'Animals', value: animalRows.length },
                    { label: 'Tests', value: items.length }
                  ]}
                  onClose={() => setTestSheet(null)}
                />
                <SheetTabs
                  tabs={[
                    { key: 'animals' as const, label: `Animal Wise (${animalRows.length})` },
                    { key: 'requests' as const, label: `Request Wise (${requestRows.length})` }
                  ]}
                  value={testSheetTab}
                  onPick={setTestSheetTab}
                />
                <Box sx={{ flex: 1, overflowY: 'auto', px: SHEET_PX, pb: 3, pt: 3 }}>
                  {/* Phone: the sheet's list rows (AnimalCardRow / SheetRow — the sheet
                      list standard) replace the in-sheet tables; same rows, same taps, the
                      standard pager strip under them. */}
                  {testSheetTab === 'animals' ? (
                    <>
                      {pageSlice(animalRows, testAnimPm).map((a, i, arr) => (
                        <AnimalCardRow
                          key={a.aid}
                          aid={a.aid}
                          site={multiSite ? a.site : undefined}
                          enclosure={multiSite ? '' : a.enclosure}
                          name={a.name && a.name !== a.aid ? a.name : undefined}
                          size={75}
                          trailing={resultChip(a.lastResult)}
                          meta={
                            <>
                              <RowMetaText strong>{a.tests} {a.tests === 1 ? 'time' : 'times'}</RowMetaText>
                              <RowMetaText>{fmtDMY(a.last)}</RowMetaText>
                            </>
                          }
                          chevron
                          last={i === arr.length - 1}
                          onClick={() => {
                            const entry = animalTestEntry(a.aid, testSheet)
                            if (entry) setTrendEntry(entry)
                          }}
                        />
                      ))}
                      <Box sx={{ mt: 3 }}>
                        <CardPager total={animalRows.length} paginationModel={testAnimPm} onChange={setTestAnimPm} scrollTop={false} />
                      </Box>
                    </>
                  ) : (
                    // Rows deliberately NOT wired — the real app's lab-request detail page owns this tap.
                    <>
                      {pageSlice(requestRows, testReqPm).map((r, i, arr) => (
                        <SheetRow
                          key={r.id}
                          icon='mdi:flask-outline'
                          title={r.id}
                          caption={`${r.doctor} · ${r.lab}${r.pool ? ` · Pool of ${r.pool.length}` : ''} · ${r.tests.length} ${r.tests.length === 1 ? 'test' : 'tests'}`}
                          when={fmtDMY(r.date)}
                          trailing={<StatusChip label={STATUS_LABEL[r.status]} tone={STATUS_TONE[r.status]} />}
                          last={i === arr.length - 1}
                        />
                      ))}
                      <Box sx={{ mt: 3 }}>
                        <CardPager total={requestRows.length} paginationModel={testReqPm} onChange={setTestReqPm} scrollTop={false} />
                      </Box>
                    </>
                  )}
                </Box>
              </Sheet>
            )
          })()}
      </SheetDrawer>

      {/* Monitoring drill sheet — the animals on lifelong monitoring for ONE test; an animal
          opens the shared per-animal trend sheet. */}
      <SheetDrawer open={!!monitorSel} onClose={() => setMonitorTest(null)} PaperProps={{ sx: sheetPaperSx('lg') }}>
        {monitorSel &&
          (() => {
            const multiSite = new Set(monitorSel.entries.map(e => e.site)).size > 1

            return (
              <Sheet>
                <SheetHeader
                  title={monitorSel.test}
                  chip={<StatusChip label={monitorSel.condition} tone='neutral' />}
                  icon='mdi:heart-pulse'
                  iconTone={{ bg: c.displaybgPrimary, fg: c.OnPrimaryContainer }}
                  stats={[
                    { label: 'Animals', value: monitorSel.animals },
                    { label: 'Out of Range', value: monitorSel.outOfRange },
                    { label: 'Tests', value: monitorSel.tests }
                  ]}
                  onClose={() => setMonitorTest(null)}
                />
                <Box sx={{ flex: 1, overflowY: 'auto', px: SHEET_PX, pb: 3 }}>
                  {monitorSel.entries.map((e, i) => (
                    <AnimalCardRow
                      key={e.aid}
                      aid={e.aid}
                      // ONE location line (user rule 2026-09-05): site while the list spans
                      // sites, enclosure once it's a single site — never both. '' (not
                      // undefined) blocks AnimalCardRow's synth-enclosure backfill.
                      site={multiSite ? e.site : undefined}
                      enclosure={multiSite ? '' : e.enclosure}
                      size={75} // the standard minimal card size (Population grammar)
                      trailing={
                        e.lastResult ? (
                          <StatusChip label={RESULT_LABEL[e.lastResult]} tone={RESULT_TONE[e.lastResult]} />
                        ) : (
                          <StatusChip label='Awaiting Result' tone='neutral' />
                        )
                      }
                      meta={
                        <>
                          {e.lastValue != null && (
                            <RowMetaText strong>
                              {e.lastValue} {monitorSel.measure?.unit}
                            </RowMetaText>
                          )}
                          <RowMetaText>Since {fmtMY(e.firstDate)}</RowMetaText>
                          <RowMetaText>{e.times} times</RowMetaText>
                          <RowMetaText>every ~{Math.max(1, Math.round(e.cadenceDays / 7))} wk</RowMetaText>
                        </>
                      }
                      chevron
                      last={i === monitorSel.entries.length - 1}
                      onClick={() =>
                        setTrendEntry({
                          aid: e.aid,
                          name: e.name,
                          site: e.site,
                          enclosure: e.enclosure,
                          test: e.test,
                          times: e.times,
                          spanDays: e.spanDays,
                          lastResult: e.lastResult,
                          requests: e.requests
                        })
                      }
                    />
                  ))}
                </Box>
              </Sheet>
            )
          })()}
      </SheetDrawer>


      {/* Per-animal result trend — the leaf of the repeat drill: every completed reading of
          ONE test on ONE animal over time, then that animal's requests for the test. */}
      <SheetDrawer open={!!trendEntry} onClose={() => setTrendEntry(null)} PaperProps={{ sx: sheetPaperSx('lg') }}>
        {trendEntry &&
          (() => {
            // Qualitative tests (no measure) still get the sheet — request history without a chart.
            const measure = TEST_MEASURES[trendEntry.test]
            const seq = [...trendEntry.requests].sort((a, b) => (a.date < b.date ? -1 : 1))
            const pts = seq
              .map(r => ({ r, t: r.tests.find(x => x.name === trendEntry.test) }))
              .filter(x => x.t?.result && x.t.value != null)
              .map(x => ({ date: x.r.date, value: x.t!.value!, result: x.t!.result! }))

            return (
              <Sheet>
                {/* Title = the TEST alone (user calls 2026-09-02) — no chip, no stat strip;
                    the trend and the request list below carry the numbers. */}
                <SheetHeader
                  icon='mdi:chart-line-variant'
                  iconTone={{ bg: c.displaybgPrimary, fg: c.OnPrimaryContainer }}
                  title={trendEntry.test}
                  onClose={() => setTrendEntry(null)}
                />
                <Box sx={{ flex: 1, overflowY: 'auto', px: SHEET_PX, pb: 3 }}>
                  {/* Qualitative tests have nothing to trend — the section itself goes. */}
                  {measure && (
                    <SheetSection label='Result Trend' first noDivider>
                      {pts.length >= 2 ? (
                        <ResultTrendChart points={pts} measure={measure} />
                      ) : (
                        <SheetEmpty>Not enough completed results to draw a trend.</SheetEmpty>
                      )}
                    </SheetSection>
                  )}
                  <SheetSection label='Lab Requests' chip={<StatusChip label={seq.length} tone='neutral' />} first={!measure} noDivider>
                    {[...seq].reverse().map((r, i) => {
                      const t = r.tests.find(x => x.name === trendEntry.test)

                      return (
                        <SheetRow
                          key={r.id}
                          icon='mdi:flask-outline'
                          title={r.id}
                          caption={`${r.doctor} · ${r.lab}`}
                          when={fmtDMY(r.date)}
                          trailing={
                            t?.result ? (
                              <>
                                <StatusChip label={RESULT_LABEL[t.result]} tone={RESULT_TONE[t.result]} />
                                {t.value != null && (
                                  <RowMetaText strong>
                                    {t.value} {measure?.unit}
                                  </RowMetaText>
                                )}
                              </>
                            ) : (
                              <StatusChip label='Awaiting Result' tone='neutral' />
                            )
                          }
                          last={i === seq.length - 1}
                        />
                      )
                    })}
                  </SheetSection>
                </Box>
              </Sheet>
            )
          })()}
      </SheetDrawer>

    </Box>
  )
}

export default LabTab
