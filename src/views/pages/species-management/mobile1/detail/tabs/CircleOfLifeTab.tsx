'use client'

import { AnimalCardScope } from 'src/views/pages/species-management/mobile1/kit/AnimalCard'
import React, { useEffect, useMemo, useState } from 'react'
import { Box, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { BarColumns, FactRows, Slices } from 'src/views/pages/species-management/mobile1/marks'
import SpeciesFilterSheet from 'src/views/pages/species-management/mobile1/SpeciesFilterSheet'
import type {
  CircleSubTab,
  LifecycleBirth,
  LifecycleDeath,
  SpeciesBirths,
  SpeciesDeaths,
  SpeciesLifecycle
} from 'src/types/species-management/detail'
import {
  idTypeLabel,
  AnimalCell,
  AnimalIdCard,
  CardList,
  CategoryFilter,
  ChartHoverCard,
  ChartSlot,
  ChartStack,
  chartScrollWidth,
  DropChip,
  EmptyState,
  genderTagOf,
  HeroPhotoContext,
  ListControls,
  ListHeaderCard,
  PinControls,
  PinDock,
  usePinJump,
  ListSheet,
  PillSelect,
  SignalsGrid,
  synthAnimalIdentity,
  TabRail,
  YearLinesChart,
  OptionSheet
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import type { ListRow, SheetView, YearSeries } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import {
  resolveRange,
  type RangePreset,
  type RangeSelection
} from 'src/views/pages/species-management/mobile1/dashboard/DashboardDateRange'
import { EMPTY_ANALYSIS, type AnalysisFilter } from 'src/views/pages/species-management/mobile1/list/speciesListing.utils'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import { TrendPeriodChip, type PeriodKey } from 'src/views/pages/species-management/mobile1/kit/TrendPeriodChip'
import { ChipControls, FigureCard, NecropsyStrip, RankedFinding, SplitCells, sexSplitCells } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import { factLine } from 'src/views/pages/species-management/mobile1/kit/RecordHead'

// Mobile V1 phone pass (2026-12-10): ONE controls card (Period + Gender drop chips, Other
// Filters square) → Births / Deaths SignalsGrid (the donut totals) → ChartStack: Births vs
// Deaths over time = ONE ChartSlot with a Births | Deaths switcher (12-month chart scrolls in
// its card), By Gender = one slot, then Survival / Cause of Death (CountRows) / Age at Death
// each its own slot → the births/deaths list as FigureCards (animal card head; deaths lead
// with Age). Same data, same drills, same sheets.


// Shared height for the table-card header controls (view toggle + search) so they line up.
const TABLE_CTRL_H = 44

// Gender breakdown — donut in the DOMAIN color (green Births / orange Deaths, from theme
// tokens). Within a donut, gender is a lightness ramp of that one hue: Male 100% ·
// Female 72% · Unsexed 44%. Phone: the BODY only — it rides a ChartSlot (Births | Deaths).
const GenderPie: React.FC<{
  male: number
  female: number
  other: number
  otherLabel?: string
  centerLabel: string
  accent: string
  /** Slice click → the animals behind that slice ('Male' | 'Female' | otherLabel). */
  onSlice?: (label: string) => void
}> = ({ male, female, other, otherLabel = 'Unsexed', centerLabel, accent, onSlice }) => {
  const raw = [
    { label: 'Male', value: male, fill: accent },
    { label: 'Female', value: female, fill: skin.mixOverWhite(accent, 0.72) },
    { label: otherLabel, value: other, fill: skin.mixOverWhite(accent, 0.44) }
  ].filter(d => d.value > 0)
  const total = male + female + other

  if (!total) return <EmptyState message='No gender data for this period' />

  return (
    <>
      <Slices
        items={raw.map(d => ({ label: d.label, value: d.value }))}
        centre={[total.toLocaleString(), centerLabel]}
        fills={raw.map(d => d.fill)}
        onSelect={onSlice ? sl => onSlice(sl.label) : undefined}
      />
      {/* Key wears the SAME ramp fills as the slices; each key row is a 44px tap target. */}
      <Box sx={{ display: 'flex', justifyContent: 'center', columnGap: `${skin.BAR_PAD}px`, mt: '4px', flexWrap: 'wrap' }}>
        {raw.map(d => (
          <Box
            key={d.label}
            onClick={onSlice ? () => onSlice(d.label) : undefined}
            sx={{ display: 'flex', alignItems: 'center', gap: '6px', minHeight: skin.TAP, cursor: onSlice ? 'pointer' : 'default' }}
          >
            <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: d.fill }} />
            <Typography sx={{ ...skin.bodySx }}>{d.label}</Typography>
            <Typography sx={{ ...skin.bodySx, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{d.value.toLocaleString()}</Typography>
          </Box>
        ))}
      </Box>
    </>
  )
}

// Gender filter dropdown — mirrors the species-list Gender facet (Male / Female / Unsexed; all = cleared).
const GENDER_OPTS = [
  { key: 'male', label: 'Male' },
  { key: 'female', label: 'Female' },
  { key: 'unsexed', label: 'Unsexed' }
]
/** Mobile V1 Gender drop chip — Male / Female / Unsexed (multi;
 *  all three ticked = cleared) on the kit DropChip + OptionSheet, for a ChipControls row. */
export const GenderChip: React.FC<{ selected: string[]; onChange: (s: string[]) => void }> = ({ selected, onChange }) => {
  const [open, setOpen] = useState(false)
  const apply = (next: string[]) => onChange(next.length >= GENDER_OPTS.length ? [] : next)
  const label = !selected.length
    ? 'All genders'
    : GENDER_OPTS.filter(o => selected.includes(o.key))
        .map(o => o.label)
        .join(' & ')

  return (
    <>
      <DropChip label={label} set={selected.length > 0} onClick={() => setOpen(true)} fill ariaLabel='Gender' />
      <OptionSheet<string>
        multiple
        open={open}
        onClose={() => setOpen(false)}
        title='Gender'
        options={GENDER_OPTS.map(o => ({ value: o.key, label: o.label }))}
        value={selected}
        onChange={apply}
      />
    </>
  )
}

/** "Other Filters" facets — Site / Enclosure / (Cause or Breed) built from the events. */
export interface FacetDef {
  key: string
  label: string
  options: { value: string; count: number }[]
}
/** "YYYY-MM" → "Jan '46" (the prototype's month labels on the trend charts). */
const fmtYm = (k: string) => {
  const mm = /^(\d{4})-(\d{2})$/.exec(k)

  return mm ? `${MONTHS[+mm[2] - 1]} ${mm[1]}` : k
}

// The 1Y·2Y·3Y·All underline tabs (now shared via detailUi). Picking one here drives the
// SHARED period filter, so the top Quick preset changes with it.

/** Trend series for the chart: bounded year-presets get a contiguous zero-filled month
 *  window (prototype's _buildLastNMonths); everything else shows the months that have data.
 *  `key` keeps the raw "YYYY-MM" so a clicked point can filter the day-level events. */

/* ── Births/Deaths Over Time — THE year-per-line line-graph standard (demo review
   2026-09-04): kit YearLinesChart, one line per calendar year (<=5, capped upstream),
   Jan-Dec axis w/ no year in the labels, tap = pinned year-wise tooltip, dot tap =
   that year-month's records sheet. Phone: the BODY of the ONE Births | Deaths ChartSlot. ── */
const YearLinesBody: React.FC<{
  series: YearSeries[]
  accent: string
  noun: string
  empty: string
  onPoint?: (year: number, monthIdx: number) => void
}> = ({ series, accent, noun, empty, onPoint }) => {
  const cells = series.flatMap(sr => sr.values.filter(v => v > 0))

  // Zero state (user call 2026-09-21): the zero is a FINDING, not missing UI — the view
  // keeps its place and states it as a figure in the side's own hue.
  if (!cells.length) {
    return (
      <Box sx={{ minHeight: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
        <Typography sx={{ fontSize: `${skin.FS_FIGURE}px`, fontWeight: 600, lineHeight: 1, color: accent }}>0</Typography>
        <Typography sx={{ ...skin.bodySx, color: 'customColors.neutralSecondary' }}>{empty}</Typography>
      </Box>
    )
  }

  // Sparse guard (stakeholder call 2026-08-27): under 3 populated points the events
  // print as plain figures — a one-dot chart says nothing.
  if (cells.length < 3) {
    const rows: { label: string; value: string; onClick?: () => void }[] = []
    series.forEach(sr =>
      sr.values.forEach(
        (v, m) => v > 0 && rows.push({ label: `${MONTHS_S[m]} ${sr.year}`, value: v.toLocaleString(), onClick: onPoint ? () => onPoint(sr.year, m) : undefined })
      )
    )

    return <FactRows rows={rows} />
  }

  return <YearLinesChart series={series} accent={accent} noun={noun} height={240} onPoint={onPoint} />
}

/** The Over Time slot scrolls the 12-month chart inside its card only when it is a chart. */
const yearLinesWidth = (series: YearSeries[]) =>
  series.flatMap(sr => sr.values.filter(v => v > 0)).length >= 3 ? chartScrollWidth(12) : undefined

const MONTHS_S = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const monthOf = (s?: string) => Number(String(s || '').slice(5, 7)) // "YYYY-MM..." → 1-12

/* ── chart drill sheets — standard ListSheet rows off the raw day-level events ──
   Events name the animal when the record has one (idv/aid → avatar row); group or
   unnamed records lead with the enclosure. Trailing = the event date. */
// dd MMM yyyy — the module's hard date rule; sheet trailing dates go through this.
const fmtD = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)

  return isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const trail = (txt: string) => (
  <Typography
    sx={{ fontSize: `${skin.FS_BODY}px`, fontWeight: 700, color: 'customColors.OnSurfaceVariant', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
  >
    {txt}
  </Typography>
)
const capWord = (s?: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : undefined)
const sumK = (recs: { k?: number }[]) => recs.reduce((s, r) => s + (r.k || 1), 0)
const byDateDesc = <T extends { d: string }>(recs: T[]) => [...recs].sort((a, b) => (a.d < b.d ? 1 : -1))

// Real gender → card badge kind — the kit's shared mapping (UD / ID / G split).
const genderTag = (g?: string): ListRow['tag'] => genderTagOf(g)

/* Animal-card upgrade (2026-09-02): rows WITH an aid render as the standard AnimalCardRow
 * (ListSheet does the swap) — real gender badge on births, maroon mortality badge on
 * deaths, real enclosure + site on the card (these chart drills span sites — no site
 * scope). Card rows keep in the caption only what the card cannot say (breed, cause,
 * necropsy, group count). Group / idv-only rows WITHOUT an aid keep the classic avatar row. */
const birthRow = (e: LifecycleBirth, i: number): ListRow => {
  const card = !!e.aid

  return {
    key: `${e.aid || 'b'}-${e.d}-${i}`,
    isAnimal: !!(e.idv || e.aid),
    title: e.idv || e.e || e.s || 'Unrecorded animal',
    caption: [card ? null : capWord(e.g), e.b, (e.k || 1) > 1 ? `${e.k} animals` : null].filter(Boolean).join(' • ') || undefined,
    subline: !card && (e.idv || e.aid) ? e.e : undefined,
    trailing: trail(fmtD(e.d)),
    ...(card
      ? {
          aid: e.aid,
          enclosure: e.e,
          site: e.s,
          tag: genderTag(e.g),
          name: e.idv && e.idv !== e.aid ? e.idv : undefined,
          // the standard card states the birth date itself
          birthDate: e.d
        }
      : null)
  }
}
const deathRow = (e: LifecycleDeath, i: number): ListRow => {
  const card = !!e.aid

  return {
    key: `${e.aid || 'd'}-${e.d}-${i}`,
    isAnimal: !!(e.idv || e.aid),
    title: e.idv || e.e || e.s || 'Unrecorded animal',
    // card list rows: ONE item per right-side row (kit splits on the bullet) —
    // date leads (trailing), then Cause, then Necropsy ONLY when one exists (no NA row).
    // card rows: date, age, cause and necropsy all ride the STANDARD card (facts only here)
    caption: card
      ? undefined
      : [e.m, e.y && e.y !== 'NA' ? `Necropsy ${e.y}` : null, (e.k || 1) > 1 ? `${e.k} animals` : null].filter(Boolean).join(' • ') ||
        undefined,
    subline: !card && (e.idv || e.aid) ? e.e : undefined,
    trailing: trail(fmtD(e.d)),
    ...(card
      ? {
          aid: e.aid,
          enclosure: e.e,
          site: e.s,
          tag: genderTag(e.g),
          name: e.idv && e.idv !== e.aid ? e.idv : undefined,
          mortalityDate: fmtD(e.d),
          ageAtDeath: typeof e.a === 'number' ? e.a : undefined,
          causeOfDeath: e.m,
          necropsy: e.y && e.y !== 'NA' ? e.y : undefined
        }
      : null)
  }
}

// Survival Analysis — accession → death, bucketed (mirrors the prototype's 5-band chart).
// Bands live at module scope so the drill-sheet opener reuses the same ranges
// (`match` mirrors the bucket cutoffs in buildDeaths — keep them in sync).
export type SurvBand = { key: 'd7' | 'd30' | 'd90' | 'd365' | 'over365'; label: string; desc: string; opacity: number; match: (days: number) => boolean }
const SURV_BANDS: SurvBand[] = [
  { key: 'd7', label: '0–7d', desc: 'Died within first week', opacity: 1, match: d => d <= 7 },
  { key: 'd30', label: '8–30d', desc: 'Died within first month', opacity: 0.82, match: d => d > 7 && d <= 30 },
  { key: 'd90', label: '31–90d', desc: 'Died within 3 months', opacity: 0.64, match: d => d > 30 && d <= 90 },
  { key: 'd365', label: '91–365d', desc: 'Died within first year', opacity: 0.46, match: d => d > 90 && d <= 365 },
  { key: 'over365', label: '365+d', desc: 'Survived over a year', opacity: 0.32, match: d => d > 365 }
]

const SurvivalBody: React.FC<{
  deaths?: SpeciesDeaths
  onBarClick?: (band: SurvBand) => void
  /** Year-wise breakup rows for a band's tooltip (demo review 2026-09-04). */
  yearRowsOf?: (band: SurvBand) => { year: number; count: number }[]
}> = ({ deaths, onBarClick, yearRowsOf }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors as Record<string, string>
  const sb = deaths?.survivalBuckets
  const survTotal = sb ? SURV_BANDS.reduce((s, b) => s + (sb[b.key] || 0), 0) : 0

  if (!sb || survTotal <= 0) return <EmptyState message='No survival data for this period' />

  const max = Math.max(1, ...SURV_BANDS.map(b => sb[b.key] || 0))

  // Phone: five equal columns fit the card (the per-band explainer lines live in the
  // hover card + drill sheet titles, not under the bars).
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '8px', '& > *': { flex: '1 1 0', minWidth: 0 } }}>
      {SURV_BANDS.map(b => {
        const v = sb[b.key] || 0
        const pct = survTotal ? Math.round((v / survTotal) * 1000) / 10 : 0
        const bh = v > 0 ? Math.max(6, Math.round((v / max) * 120)) : 0
        const clickable = v > 0 && !!onBarClick

        return (
          <ChartHoverCard
            key={b.key}
            title={`${b.label} — ${b.desc}`}
            rows={[
              { color: skin.CORAL, label: 'Deaths', value: v.toLocaleString() },
              { label: 'Share', value: `${pct}%` },
              // year-wise breakup (demo review 2026-09-04) — latest 5 years
              ...(yearRowsOf ? yearRowsOf(b).map(r => ({ label: String(r.year), value: r.count.toLocaleString() })) : [])
            ]}
            disabled={v === 0}
          >
            <Box
              onClick={clickable ? () => onBarClick(b) : undefined}
              sx={{
                minWidth: 0,
                minHeight: skin.TAP,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                borderRadius: `${skin.RADIUS}px`,
                ...(clickable && { cursor: 'pointer', ...skin.cardPressSx, '&:active': { bgcolor: 'customColors.Surface' } })
              }}
            >
              {/* Figures wear the deep death ink (CC rule: brights are fills only). */}
              <Typography sx={{ ...skin.bodySx, fontWeight: 700, color: skin.CORAL, opacity: v ? 1 : 0.4 }}>{v || '–'}</Typography>
              <Typography sx={{ ...skin.subSx, mb: '2px', visibility: v > 0 ? 'visible' : 'hidden' }}>{pct}%</Typography>
              <Box
                sx={{
                  width: '100%',
                  maxWidth: 56,
                  height: bh,
                  // Lightness steps flattened over white (CC rule: never opacity).
                  bgcolor: skin.mixOverWhite(cc.Tertiary, b.opacity),
                  borderRadius: '4px 4px 0 0'
                }}
              />
              <Typography sx={{ ...skin.subSx, fontWeight: 700, color: skin.CORAL, mt: '4px', whiteSpace: 'nowrap' }}>{b.label}</Typography>
            </Box>
          </ChartHoverCard>
        )
      })}
    </Box>
  )
}

// Cause of Death — the kit RankedFinding (top cause block + ranked rows), each opening its deaths
// sheet; the first 8 show, the rest behind "View all".
const CauseOfDeathBody: React.FC<{ deaths?: SpeciesDeaths; onOpenCause: (manner: string) => void }> = ({ deaths, onOpenCause }) => {
  if (!deaths?.byManner?.length) return <EmptyState message='No cause-of-death data for this period' />

  // the kit ranked finding (user call 2026-12-12): top cause as the block, the rest ranked
  return (
    <RankedFinding
      items={deaths.byManner.map(m => ({ key: m.manner, label: m.manner, count: m.count }))}
      noun='deaths'
      topLabel='Top cause'
      onOpen={onOpenCause}
    />
  )
}

// ── Period filtering over real day-level events ────────────────────────────────
const inYear = (y: number, f: number | null, t: number | null) => (f == null || y >= f) && (t == null || y <= t)
const inMonth = (m: number, f: number | null, t: number | null) => {
  if (f == null && t == null) return true
  const lo = f ?? t!
  const hi = t ?? f!

  return lo <= hi ? m >= lo && m <= hi : m >= lo || m <= hi // wrap-around (Dec→Jan)
}

/** Build the predicate the active period (preset window OR month/year range) applies to an event date. */
export function makeMatcher(range: RangeSelection, analysis: AnalysisFilter): (d: string) => boolean {
  if (range.preset !== 'all') {
    const { from, to } = resolveRange(range, new Date())
    const fromMs = from ? from.getTime() : -Infinity
    const end = new Date(to)
    end.setHours(23, 59, 59, 999)
    const toMs = end.getTime()

    return d => {
      const t = Date.parse(`${d}T00:00:00`)

      return t >= fromMs && t <= toMs
    }
  }

  return d => inYear(+d.slice(0, 4), analysis.yearFrom, analysis.yearTo) && inMonth(+d.slice(5, 7), analysis.monthFrom, analysis.monthTo)
}

const kOf = (e: { k?: number }) => e.k || 1
const g3 = (g?: string): 'male' | 'female' | 'undetermined' =>
  g === 'male' ? 'male' : g === 'female' ? 'female' : 'undetermined'

/** Reshape filtered birth events into the SpeciesBirths shape the comparison cards render. */
function buildBirths(evs: LifecycleBirth[]): SpeciesBirths {
  const total = evs.reduce((s, e) => s + kOf(e), 0)
  const ym = new Map<string, number>()
  const seasonal = Array.from({ length: 12 }, () => 0)
  const gender = { male: 0, female: 0, undetermined: 0 }
  const sites = new Map<string, { count: number; male: number; female: number; unsexed: number }>()
  for (const e of evs) {
    const k = kOf(e)
    ym.set(e.d.slice(0, 7), (ym.get(e.d.slice(0, 7)) || 0) + k)
    seasonal[+e.d.slice(5, 7) - 1] += k
    gender[g3(e.g)] += k
    if (e.s) {
      const row = sites.get(e.s) || { count: 0, male: 0, female: 0, unsexed: 0 }
      row.count += k
      if (e.g === 'male') row.male += k
      else if (e.g === 'female') row.female += k
      else row.unsexed += k
      sites.set(e.s, row)
    }
  }
  const sexed = gender.male + gender.female

  return {
    total,
    byYearMonth: Array.from(ym.entries()).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([label, value]) => ({ label, value })),
    byGender: gender,
    seasonal: MONTHS.map((label, i) => ({ label, value: seasonal[i] })),
    bySite: Array.from(sites.entries()).sort((a, b) => b[1].count - a[1].count).map(([site, r]) => ({ site, ...r })),
    recent: evs.slice(0, 30).map(e => ({ date: e.d, site: e.s, enclosure: e.e, gender: e.g, breed: e.b })),
    sexedPct: total ? Math.round((sexed / total) * 100) : 0
  }
}

/** Reshape filtered death events into the SpeciesDeaths shape the comparison/detail cards render. */
function buildDeaths(evs: LifecycleDeath[]): SpeciesDeaths {
  const total = evs.reduce((s, e) => s + kOf(e), 0)
  const ym = new Map<string, number>()
  const manner = new Map<string, number>()
  const carcass: Record<string, number> = {}
  const gender = { male: 0, female: 0, unsexed: 0 }
  const sites = new Map<string, { count: number; male: number; female: number; unsexed: number }>()
  const ages: number[] = [] // age-at-death in years, one entry per animal
  const survDays: number[] = [] // survival days (accession → death), expanded by count
  const survBuckets = { d7: 0, d30: 0, d90: 0, d365: 0, over365: 0 }
  for (const e of evs) {
    const k = kOf(e)
    ym.set(e.d.slice(0, 7), (ym.get(e.d.slice(0, 7)) || 0) + k)
    if (e.m) manner.set(e.m, (manner.get(e.m) || 0) + k)
    if (e.c) carcass[e.c] = (carcass[e.c] || 0) + k
    if (e.g === 'male') gender.male += k
    else if (e.g === 'female') gender.female += k
    else gender.unsexed += k
    if (e.s) {
      const row = sites.get(e.s) || { count: 0, male: 0, female: 0, unsexed: 0 }
      row.count += k
      sites.set(e.s, row)
    }
    if (typeof e.a === 'number') ages.push(e.a)
    if (typeof e.sv === 'number') {
      const days = e.sv
      for (let i = 0; i < k; i++) survDays.push(days)
      if (days <= 7) survBuckets.d7 += k
      else if (days <= 30) survBuckets.d30 += k
      else if (days <= 90) survBuckets.d90 += k
      else if (days <= 365) survBuckets.d365 += k
      else survBuckets.over365 += k
    }
  }

  // Age-at-death summary (years) — avg/min/max/count for the 4-metric card.
  const ageAtDeath = ages.length
    ? {
        avg: Math.round((ages.reduce((s, a) => s + a, 0) / ages.length) * 10) / 10,
        min: Math.min(...ages),
        max: Math.max(...ages),
        count: ages.length
      }
    : undefined

  // Survival stats (days) — avg + median over the count-expanded list.
  const survTotal = survDays.length
  const sortedSurv = [...survDays].sort((a, b) => a - b)
  const avgSurvivalDays = survTotal ? Math.round(survDays.reduce((s, d) => s + d, 0) / survTotal) : undefined
  const medianSurvivalDays = survTotal ? sortedSurv[Math.floor(survTotal / 2)] : undefined

  return {
    total,
    byYearMonth: Array.from(ym.entries()).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([label, value]) => ({ label, value })),
    byManner: Array.from(manner.entries()).sort((a, b) => b[1] - a[1]).map(([m, count]) => ({ manner: m, count })),
    seasonal: [],
    carcassCondition: carcass,
    byGender: gender,
    ageAtDeath,
    survivalBuckets: survTotal ? survBuckets : undefined,
    avgSurvivalDays,
    medianSurvivalDays,
    bySite: Array.from(sites.entries()).sort((a, b) => b[1].count - a[1].count).map(([site, r]) => ({ site, ...r })),
    recent: evs.slice(0, 50).map(e => ({ date: e.d, site: e.s, enclosure: e.e, manner: e.m, necropsy: e.y }))
  } as SpeciesDeaths
}

// ── Lifespan view (age-at-death distribution) ──────────────────────────────────
const AGE_BUCKETS: { label: string; lo: number; hi: number }[] = [
  { label: '< 1y', lo: 0, hi: 1 },
  { label: '1–3y', lo: 1, hi: 3 },
  { label: '3–7y', lo: 3, hi: 7 },
  { label: '7–15y', lo: 7, hi: 15 },
  { label: '15–30y', lo: 15, hi: 30 },
  { label: '30–60y', lo: 30, hi: 60 },
  { label: '60y +', lo: 60, hi: Infinity }
]

// Age at Death — the clubbed Lifespan story (stakeholder call 2026-08-27: Death and
// Lifespan are ONE section now). Phone: the BODY of its ChartSlot — three figure blocks,
// then the distribution columns, each bucket drilling to its animals.
const AgeAtDeathBody: React.FC<{ deaths: LifecycleDeath[] }> = ({ deaths }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors as Record<string, string>
  const [sheet, setSheet] = useState<SheetView | null>(null)

  const aged = useMemo(() => deaths.filter(d => typeof d.a === 'number') as (LifecycleDeath & { a: number })[], [deaths])

  const stats = useMemo(() => {
    if (!aged.length) return null
    const adult = aged.filter(d => d.a >= 1)
    const avgAdult = adult.length ? adult.reduce((sum, d) => sum + d.a, 0) / adult.length : null
    const avgAll = aged.reduce((sum, d) => sum + d.a, 0) / aged.length
    const max = Math.max(...aged.map(d => d.a))

    return { avgAdult, avgAll, max, count: aged.length }
  }, [aged])

  const buckets = useMemo(
    () => AGE_BUCKETS.map(b => ({ ...b, items: aged.filter(d => d.a >= b.lo && d.a < b.hi) })),
    [aged]
  )

  if (!stats) return <EmptyState message='No age-at-death data for this period' />

  const openBucket = (label: string, items: (LifecycleDeath & { a: number })[]) =>
    setSheet({
      title: `Age at Death — ${label}`,
      icon: 'mdi:chart-timeline-variant',
      stats: [{ label: 'Animals', value: items.length }],
      rows: [...items]
        .sort((a, b) => b.a - a.a)
        .map((d, i) => ({
          ...deathRow(d, i),
          caption: [`${d.a} yrs`, d.m].filter(Boolean).join(' • ') || undefined
        }))
    })

  const fmtY = (y: number) => `${(+y).toFixed(1)}y`

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.BAR_PAD}px` }}>
      {/* three figure blocks, each on the light fill of its ink (user call 2026-12-12);
          the record count left out — the bars below add up to it */}
      <SplitCells
        size='lg'
        tiles
        columns={3}
        cells={[
          { key: 'avg', label: 'Average', value: fmtY(stats.avgAll), color: cc.OnSurfaceVariant },
          {
            key: 'adult',
            label: 'Adult Avg',
            value: stats.avgAdult != null ? fmtY(stats.avgAdult) : null,
            color: theme.palette.secondary.main,
            bg: cc.antzSecondaryBg
          },
          { key: 'max', label: 'Oldest', value: fmtY(stats.max), color: theme.palette.primary.main, bg: cc.OnBackground }
        ]}
      />
      <BarColumns
        bars={buckets.map(b => [b.label, b.items.length] as [string, number])}
        fill={theme.palette.secondary.main}
        noun='animals'
        height={200}
        minSlot={48}
        onSelect={label => {
          const b = buckets.find(x => x.label === String(label))
          if (b?.items.length) openBucket(b.label, b.items)
        }}
      />

      <ListSheet view={sheet} onClose={() => setSheet(null)} />
    </Box>
  )
}

// ── Animal events datatable (sticky No + animal cell, horizontal scroll, pagination) ──
const necStatusOf = (y?: string): 'Pending' | 'Completed' | 'NA' => (y === 'Completed' ? 'Completed' : y === 'Pending' ? 'Pending' : 'NA')
const genderLabel = (g?: string) => (g === 'male' ? 'Male' : g === 'female' ? 'Female' : 'Unsexed')

// Compact animal identity cell — the classic AnimalCell. Kept ONLY for rows/cells that
// cannot wear the standard card: no-aid group/unnamed events and the parent reference
// columns (Mother/Father are supplementary cells, not the row's animal).
const AnimalIdCell: React.FC<{ aid?: string; idv?: string; idn?: string }> = ({ aid, idv, idn }) => {
  const name = idv || idn || (aid ? `Animal ${aid}` : 'Unknown')

  return (
    <Box sx={{ py: 1 }}>
      <AnimalCell name={name} sub={aid ? `AID: ${aid}` : undefined} size={40} />
    </Box>
  )
}

// Standard animal card cell (2026-09-02) — real fields beat synthesis: the record's own
// AID (plus its local identifier when that is a tag, e.g. "Ring"; a plain "Name" rides
// name — shown only when AID is the sole identifier), real gender badge on births / maroon mortality badge on deaths+lifespan,
// real enclosure; site only when the visible list spans >1 site (the card's hard rule).
const AnimalCardCell: React.FC<{ row: any; mode: CircleSubTab; showSite: boolean }> = ({ row, mode, showSite }) => {
  const heroPhoto = React.useContext(HeroPhotoContext)
  const s = synthAnimalIdentity(String(row.aid))
  const named = !row.idn || /name/i.test(String(row.idn))
  const identifiers =
    !named && row.idv
      ? [
          { label: idTypeLabel(String(row.idn)), value: String(row.idv) },
          { label: 'AID', value: String(row.aid) }
        ]
      : [{ label: 'AID', value: String(row.aid) }]
  const name = row.idv || undefined

  return (
    <AnimalIdCard
      identifiers={identifiers}
      enclosure={row.e}
      site={showSite ? row.s : undefined}
      // the card shows the sex on both lists, and the date as its own Birth / Mortality row
      tag={genderTag(row.g)}
      birthDate={mode === 'births' ? row.d : undefined}
      mortalityDate={mode === 'deaths' ? fmtD(row.d) : undefined}
      ageAtDeath={mode === 'deaths' && typeof row.a === 'number' ? row.a : undefined}
      causeOfDeath={mode === 'deaths' ? row.m : undefined}
      name={named && name && name !== row.aid ? String(name) : undefined}
      photo={s.hasPhoto ? heroPhoto?.src : undefined}
      photoPos={heroPhoto?.bgPos}
    />
  )
}

// ── Site-wise rollup (one row per site) ─────────────────────────────────────────
// Aggregates the SAME (already period/gender/filter-scoped) events the animal table receives,
// so the two views always reconcile. Columns adapt per sub-tab, mirroring the animal table.
interface SiteAgg {
  site: string
  count: number // animals (births / deaths) — sum of event count k
  records: number // event rows (lifespan uses this as "Records with known age")
  enclosures: number // distinct enclosures with events at this site
  male: number
  female: number
  // Unsexed split by the EVENT records' gender kinds (the table standard 2026-09-05).
  ud: number
  ind: number
  grp: number
  breeds: string[] // distinct breeds (births only)
  topCause?: string // most frequent manner of death (deaths only)
  necropsyPending: number
  necropsyDone: number
  avgAge: number | null // lifespan only — mean age at death (yrs)
  longest: number | null // lifespan only — max age at death (yrs)
}

const buildSiteRows = (events: (LifecycleBirth | LifecycleDeath)[], mode: CircleSubTab): SiteAgg[] => {
  const map = new Map<string, any>()
  for (const e of events as any[]) {
    const site = e.s || 'Unknown'
    let r = map.get(site)
    if (!r) {
      r = { site, count: 0, records: 0, encl: new Set<string>(), male: 0, female: 0, ud: 0, ind: 0, grp: 0, breeds: new Set<string>(), causes: new Map<string, number>(), necropsyPending: 0, necropsyDone: 0, ageSum: 0, ageN: 0, ageMax: 0 }
      map.set(site, r)
    }
    const k = e.k || 1
    r.count += k
    r.records += 1
    if (e.e) r.encl.add(e.e)
    if (e.g === 'male') r.male += k
    else if (e.g === 'female') r.female += k
    else if (e.g === 'indeterminate') r.ind += k
    else if (e.g === 'group') r.grp += k
    else r.ud += k
    if (mode === 'births' && e.b) r.breeds.add(e.b)
    if (mode === 'deaths') {
      if (e.m) r.causes.set(e.m, (r.causes.get(e.m) || 0) + k)
      if (e.y === 'Pending') r.necropsyPending += 1
      else if (e.y === 'Completed') r.necropsyDone += 1
    }
    if (mode === 'lifespan' && typeof e.a === 'number') {
      r.ageSum += e.a
      r.ageN += 1
      if (e.a > r.ageMax) r.ageMax = e.a
    }
  }
  const out: SiteAgg[] = Array.from(map.values()).map(r => ({
    site: r.site,
    count: r.count,
    records: mode === 'lifespan' ? r.ageN : r.records,
    enclosures: r.encl.size,
    male: r.male,
    female: r.female,
    ud: r.ud,
    ind: r.ind,
    grp: r.grp,
    breeds: Array.from(r.breeds) as string[],
    topCause: r.causes.size ? (Array.from(r.causes.entries()) as [string, number][]).sort((a, b) => b[1] - a[1])[0][0] : undefined,
    necropsyPending: r.necropsyPending,
    necropsyDone: r.necropsyDone,
    avgAge: r.ageN ? r.ageSum / r.ageN : null,
    longest: r.ageN ? r.ageMax : null
  }))
  const key = (x: SiteAgg) => (mode === 'lifespan' ? x.records : x.count)

  return out.sort((a, b) => key(b) - key(a))
}

// Animal-Wise | Site-Wise — the list's View drop chip.
const TABLE_VIEWS: { key: 'animal' | 'site'; label: string }[] = [
  { key: 'animal', label: 'Animal-Wise' },
  { key: 'site', label: 'Site-Wise' }
]
const TABLE_MODES: { key: CircleSubTab; label: string }[] = [
  // Lifespan tab CLUBBED into Deaths (stakeholder call 2026-08-27) — age-at-death is a
  // figure + filter on the death list now, not a dataset of its own.
  { key: 'births', label: 'Births' },
  { key: 'deaths', label: 'Deaths' }
]

const eventHaystack = (e: any) =>
  [e.idv, e.idn, e.aid, e.s, e.e, e.m, e.y, e.b, e.d, e.a].filter(v => v != null).join(' ').toLowerCase()

/* ── The births / deaths list (Mobile V1): ONE white header card — Births | Deaths
   underline tabs with live counts over the control row (View + Age drop chips, expanding
   search) — then one card per record on the ground:
   · animal-wise: the animal card on top (real ids, gender badge on births / mortality
     badge on deaths); deaths lead with Age at Death as the key figure (teal), quiet lines
     = date · gender, then cause (coral) · necropsy (its status ink); births = date ·
     breed, then the parents when mapped.
   · site-wise: the site's births / deaths figure, enclosures (+ top cause / necropsy /
     breeds) on the quiet line, M · F · UD · ID · G under the hairline; tap → animal-wise
     scoped to that site (unchanged drill). ── */
const AnimalEventsTable: React.FC<{
  events: (LifecycleBirth | LifecycleDeath)[]
  mode: CircleSubTab
  onModeChange: (m: CircleSubTab) => void
  /** Row counts for the datasets — shown live in the mode tabs. */
  counts: Record<CircleSubTab, number>
  viewMode: 'animal' | 'site'
  onViewModeChange: (v: 'animal' | 'site') => void
  onDrillSite: (site: string) => void
}> = ({ events, mode, onModeChange, counts, viewMode, onViewModeChange, onDrillSite }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors as Record<string, string>
  const [pm, setPm] = useState({ page: 0, pageSize: 10 })
  const [q, setQ] = useState('')
  // Age-at-death bands on Deaths (the clubbed lifespan filter) scope ONLY this list.
  const [ageBand, setAgeBand] = useState<string | null>(null)
  useEffect(() => {
    if (mode !== 'deaths') setAgeBand(null)
  }, [mode])
  const query = q.trim().toLowerCase()
  const isSite = viewMode === 'site'

  const scoped = useMemo(() => {
    let list = events
    if (mode === 'deaths' && ageBand) {
      const b = AGE_BUCKETS.find(x => x.label === ageBand)
      if (b) list = list.filter(e => typeof (e as any).a === 'number' && (e as any).a >= b.lo && (e as any).a < b.hi)
    }

    return list
  }, [events, ageBand, mode])

  const siteRows = useMemo(() => buildSiteRows(scoped, mode), [scoped, mode])

  // Card context (site rule): the card wears Site only when the visible list spans >1
  // site. `allAid` = every card carries its gender badge (births drop the Gender fact).
  const multiSite = true
  const allAid = useMemo(() => scoped.length > 0 && scoped.every(e => !!e.aid), [scoped])

  const filtered = useMemo(() => {
    if (isSite) return query ? siteRows.filter(r => r.site.toLowerCase().includes(query)) : siteRows

    return query ? scoped.filter(e => eventHaystack(e).includes(query)) : scoped
  }, [isSite, siteRows, scoped, query])

  useEffect(() => {
    setPm(p => ({ ...p, page: 0 }))
  }, [events, query, viewMode, ageBand])
  const start = pm.page * pm.pageSize
  const page = (filtered as any[]).slice(start, start + pm.pageSize)

  const parentName = (p?: { aid?: string; idv?: string }) => (p ? p.idv || (p.aid ? `AID ${p.aid}` : null) : null)

  const head = (row: any) =>
    row.aid ? <AnimalCardCell row={row} mode={mode} showSite={multiSite} /> : <AnimalIdCell aid={row.aid} idv={row.idv} idn={row.idn} />

  const animalCard = (row: any, i: number) => {
    if (mode === 'births') {
      const mother = parentName(row.mother)
      const father = parentName(row.father)

      return (
        <FigureCard
          key={`${row.aid || 'b'}-${row.d}-${start + i}`}
          head={head(row)}
          lines={[
            factLine([!allAid && `Born ${fmtD(row.d)}`, !allAid && genderLabel(row.g), row.b, (row.k || 1) > 1 && `${row.k} animals`]),
            factLine([mother && `Mother: ${mother}`, father && `Father: ${father}`])
          ]}
        />
      )
    }
    const nec = necStatusOf(row.y)

    return (
      <FigureCard
        key={`${row.aid || 'd'}-${row.d}-${start + i}`}
        head={head(row)}
        // age + cause live IN the animal card (photo pill / expanded details) — no big figure
        lines={[
          factLine([!allAid && fmtD(row.d), !allAid && genderLabel(row.g)]),
          factLine([
            !allAid && row.m && (
              <Box component='span' sx={{ color: cc.Tertiary, fontWeight: 600 }}>
                {row.m}
              </Box>
            )
          ])
        ]}
        // the app's necropsy strip along the card's foot (kit owns fill / icon / ink)
        strip={nec !== 'NA' && <NecropsyStrip status={nec} />}
      />
    )
  }

  const siteCard = (r: SiteAgg) => {
    const encl = `${r.enclosures.toLocaleString()} ${r.enclosures === 1 ? 'enclosure' : 'enclosures'}`
    const facts =
      mode === 'births'
        ? factLine([encl, r.breeds.length ? r.breeds.join(', ') : null])
        : factLine([
            encl,
            r.topCause && (
              <Box component='span' sx={{ color: cc.Tertiary, fontWeight: 600 }}>
                {r.topCause}
              </Box>
            )
          ])
    const nec =
      mode === 'deaths' && (r.necropsyDone || r.necropsyPending)
        ? factLine([
            r.necropsyDone > 0 && (
              <Box component='span' sx={{ color: theme.palette.primary.dark, fontWeight: 600 }}>
                {r.necropsyDone} necropsy completed
              </Box>
            ),
            r.necropsyPending > 0 && (
              <Box component='span' sx={{ color: theme.palette.warning.main, fontWeight: 600 }}>
                {r.necropsyPending} pending
              </Box>
            )
          ])
        : null

    return (
      <FigureCard
        key={r.site}
        title={r.site}
        lines={[facts, nec]}
        figure={r.count.toLocaleString()}
        figureColor={mode === 'births' ? theme.palette.primary.dark : cc.Tertiary}
        figureSub={mode === 'births' ? 'births' : 'deaths'}
        onClick={() => onDrillSite(r.site)}
        details={<SplitCells cells={sexSplitCells(r)} />}
      />
    )
  }

  const viewChip = (
    <PillSelect
      fill
      title='View'
      items={TABLE_VIEWS.map(v => ({ value: v.key, label: v.label }))}
      value={viewMode}
      onChange={v => onViewModeChange(v as 'animal' | 'site')}
    />
  )
  const ageChip = mode === 'deaths' && (
    <CategoryFilter fill options={AGE_BUCKETS.map(b => b.label)} value={ageBand} onChange={v => setAgeBand(v)} placeholder='All ages' title='Age at Death' />
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px`, minWidth: 0 }}>
      <ListHeaderCard
        tabs={
          <TabRail
            tabs={TABLE_MODES.map(m => ({ key: m.key, label: m.label, count: counts[m.key] }))}
            value={mode}
            onChange={onModeChange}
            equal
          />
        }
      >
        <ListControls search={q} onSearch={setQ} searchPlaceholder={isSite ? 'Search sites…' : 'Search animals…'}>
          {viewChip}
          {ageChip}
        </ListControls>
      </ListHeaderCard>

      <CardList empty={events.length ? 'Nothing matches your search' : 'No data for this selection'}>
        {isSite ? (page as SiteAgg[]).map(siteCard) : page.map(animalCard)}
      </CardList>
      <CardPager total={filtered.length} paginationModel={pm} onChange={setPm} />
    </Box>
  )
}

// ── Tab shell: big Births/Deaths/Lifespan tab cards; period controls sit below ──
interface CircleOfLifeTabProps {
  births?: SpeciesBirths
  deaths?: SpeciesDeaths
  lifecycle?: SpeciesLifecycle | null
}

const CircleOfLifeTab: React.FC<CircleOfLifeTabProps> = ({ births, deaths, lifecycle }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors as Record<string, string>
  const [analysis, setAnalysis] = useState<AnalysisFilter>({ ...EMPTY_ANALYSIS })
  // 'all' is retired (demo review 2026-09-04): presets are 1Y/2Y/3Y + Custom (year
  // range, cap 5) so the year-per-line charts never carry more than 5 lines.
  const [range, setRange] = useState<RangeSelection>({ preset: 'last_3y', start: null, end: null })
  const [periodMode, setPeriodModeState] = useState<'quick' | 'range'>('quick')
  const [genders, setGenders] = useState<string[]>([])
  const [extra, setExtra] = useState<Record<string, string[]>>({})
  const [filterOpen, setFilterOpen] = useState(false)
  const [tableView, setTableView] = useState<'animal' | 'site'>('animal')
  const [tableMode, setTableMode] = useState<CircleSubTab>('births')
  const [sheet, setSheet] = useState<SheetView | null>(null)
  // the Births / Deaths stats open that tab of the list below and scroll to it
  const toList = usePinJump<CircleSubTab>()

  const birthEvents = lifecycle?.births || []
  const deathEvents = lifecycle?.deaths || []
  const hasEvents = birthEvents.length > 0 || deathEvents.length > 0

  // Years present in this species' events (for the Year range selects).
  const years = useMemo(() => {
    const set = new Set<number>()
    for (const e of birthEvents) set.add(+e.d.slice(0, 4))
    for (const e of deathEvents) set.add(+e.d.slice(0, 4))

    return Array.from(set).filter(Number.isFinite).sort((a, b) => b - a)
  }, [birthEvents, deathEvents])

  // "Other Filters" facet options, built from the events (Site/Enclosure shared; Cause for deaths, Breed for births).
  const tally = (arr: { [k: string]: any }[], get: (e: any) => string | undefined) => {
    const m = new Map<string, number>()
    for (const e of arr) {
      const v = get(e)
      if (v) m.set(v, (m.get(v) || 0) + 1)
    }

    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, count }))
  }
  const facets: FacetDef[] = useMemo(() => {
    const all = [...birthEvents, ...deathEvents]
    const base: FacetDef[] = [
      { key: 'Site', label: 'Site', options: tally(all, e => e.s) },
      { key: 'Enclosure', label: 'Enclosure', options: tally(all, e => e.e) }
    ]
    base.push({ key: 'Breed', label: 'Breed', options: tally(birthEvents, e => e.b) })
    base.push({ key: 'Manner', label: 'Cause of Death', options: tally(deathEvents, e => e.m) })

    return base.filter(f => f.options.length)
  }, [birthEvents, deathEvents])
  const extraCount = Object.values(extra).reduce((n, v) => n + (v?.length || 0), 0)

  const matcher = useMemo(() => makeMatcher(range, analysis), [range, analysis])
  const genderKey = (g?: string) => (g === 'male' ? 'male' : g === 'female' ? 'female' : 'unsexed')
  const gMatch = (g?: string) => !genders.length || genders.includes(genderKey(g))
  const inExtra = (key: string, v?: string) => !(extra[key]?.length) || (v != null && extra[key].includes(v))
  const filteredBirths = useMemo(
    () => birthEvents.filter(e => matcher(e.d) && gMatch(e.g) && inExtra('Site', e.s) && inExtra('Enclosure', e.e) && inExtra('Breed', e.b)),
    [birthEvents, matcher, genders, extra]
  )
  const filteredDeaths = useMemo(
    () => deathEvents.filter(e => matcher(e.d) && gMatch(e.g) && inExtra('Site', e.s) && inExtra('Enclosure', e.e) && inExtra('Manner', e.m)),
    [deathEvents, matcher, genders, extra]
  )

  // Aggregates for the merged one-page layout — from the FILTERED events when day-level data
  // exists, else the pre-aggregated props (parity with the old per-tab fallback).
  const birthsData = useMemo(
    () => (birthEvents.length ? buildBirths(filteredBirths) : births),
    [birthEvents.length, filteredBirths, births]
  )
  const deathsData = useMemo(
    () => (deathEvents.length ? buildDeaths(filteredDeaths) : deaths),
    [deathEvents.length, filteredDeaths, deaths]
  )
  // Year-per-line series from the FILTERED day-level events — newest year first,
  // capped at 5 (the ladder + legend carry at most five years).
  const seriesOf = (evs: { d: string; k?: number }[]): YearSeries[] => {
    const by = new Map<number, number[]>()
    for (const e of evs) {
      const y = +String(e.d || '').slice(0, 4)
      const m = +String(e.d || '').slice(5, 7) - 1
      if (!Number.isFinite(y) || m < 0 || m > 11) continue
      const arr = by.get(y) || Array(12).fill(0)
      arr[m] += (e as any).k || 1
      by.set(y, arr)
    }

    return Array.from(by.entries())
      .sort((a, b) => b[0] - a[0])
      .slice(0, 5)
      .map(([year, values]) => ({ year, values }))
  }
  const birthSeries = useMemo(() => seriesOf(filteredBirths), [filteredBirths])
  const deathSeries = useMemo(() => seriesOf(filteredDeaths), [filteredDeaths])

  // Chart drill sheets — every chart opens the standard ListSheet over the FULL filtered
  // day-level events (not the 30-record `recent` slice): month bars, trend points, causes,
  // gender slices. Rows are the standard animal rows (avatar • name • caption • trailing).
  const topCause = (recs: LifecycleDeath[]) => {
    const m = new Map<string, number>()
    recs.forEach(r => m.set(r.m || 'Unknown', (m.get(r.m || 'Unknown') || 0) + (r.k || 1)))

    return Array.from(m.entries()).sort((a, b) => b[1] - a[1])[0]?.[0]
  }
  const openCause = (manner: string) => {
    const recs = byDateDesc(filteredDeaths.filter(r => (r.m || 'Unknown') === manner))
    setSheet({
      title: `${manner} — Deaths`,
      icon: 'mdi:file-document-outline',
      stats: [{ label: 'Deaths', value: sumK(recs) }],
      rows: recs.map(deathRow)
    })
  }
  // Survival tooltip year-wise breakup — deaths in the band, grouped by death year.
  const survYearRows = (band: SurvBand) => {
    const m = new Map<number, number>()
    for (const r of filteredDeaths) {
      if (typeof r.sv !== 'number' || !band.match(r.sv)) continue
      const y = +r.d.slice(0, 4)
      if (Number.isFinite(y)) m.set(y, (m.get(y) || 0) + (r.k || 1))
    }

    return Array.from(m.entries())
      .sort((a, b) => b[0] - a[0])
      .slice(0, 5)
      .map(([year, count]) => ({ year, count }))
  }

  // Survival-band bar → the deaths whose accession→death span falls in that band.
  const openSurvivalBucket = (band: SurvBand) => {
    const recs = byDateDesc(filteredDeaths.filter(r => typeof r.sv === 'number' && band.match(r.sv)))
    setSheet({
      title: `${band.label} — ${band.desc}`,
      icon: 'mdi:timer-sand',
      stats: [
        { label: 'Deaths', value: sumK(recs) },
        ...(recs.length ? [{ label: 'Top cause', value: topCause(recs) ?? '—' }] : [])
      ],
      rows: recs.map(deathRow)
    })
  }
  // Line-chart dot -> that exact YEAR-MONTH's records (the sheet matches the dot's number).
  const openBirthYM = (year: number, m: number) => {
    const key = `${year}-${String(m + 1).padStart(2, '0')}`
    const recs = byDateDesc(filteredBirths.filter(r => r.d.slice(0, 7) === key))
    setSheet({
      title: `${MONTHS_S[m]} ${year} — Births`,
      icon: 'mdi:calendar-month-outline',
      stats: [{ label: 'Births', value: sumK(recs) }],
      rows: recs.map(birthRow)
    })
  }
  const openDeathYM = (year: number, m: number) => {
    const key = `${year}-${String(m + 1).padStart(2, '0')}`
    const recs = byDateDesc(filteredDeaths.filter(r => r.d.slice(0, 7) === key))
    setSheet({
      title: `${MONTHS_S[m]} ${year} — Mortality`,
      icon: 'mdi:calendar-month-outline',
      stats: [
        { label: 'Deaths', value: sumK(recs) },
        ...(recs.length ? [{ label: 'Top cause', value: topCause(recs) ?? '—' }] : [])
      ],
      rows: recs.map(deathRow)
    })
  }
  // Gender slice → that gender's records. 'Male'/'Female' match directly; the third slice
  // (Undetermined / Unsexed) is everything else.
  const genderPick = (g: string | undefined, slice: string) =>
    slice === 'Male' ? g === 'male' : slice === 'Female' ? g === 'female' : g !== 'male' && g !== 'female'
  const openGenderSlice = (kind: 'births' | 'deaths', slice: string) => {
    if (kind === 'births') {
      const recs = byDateDesc(filteredBirths.filter(r => genderPick(r.g, slice)))
      setSheet({
        title: `${slice} — Births`,
        icon: 'mdi:gender-male-female',
        stats: [{ label: 'Births', value: sumK(recs) }],
        rows: recs.map(birthRow)
      })
    } else {
      const recs = byDateDesc(filteredDeaths.filter(r => genderPick(r.g, slice)))
      setSheet({
        title: `${slice} — Deaths`,
        icon: 'mdi:gender-male-female',
        stats: [{ label: 'Deaths', value: sumK(recs) }],
        rows: recs.map(deathRow)
      })
    }
  }

  if (!births && !deaths && !hasEvents) return <EmptyState message='No lifecycle data available' />

  const setPeriod = (patch: Partial<AnalysisFilter>) => setAnalysis(a => ({ ...a, ...patch }))
  const onRangeChange = (sel: RangeSelection) => setRange(sel)

  // Toggle between the two period pickers — clear the other one so only one window is ever active.
  const setPeriodMode = (m: 'quick' | 'range') => {
    if (m === 'quick') setAnalysis(a => ({ ...a, yearFrom: null, yearTo: null, monthFrom: null, monthTo: null }))
    else setRange({ preset: 'all', start: null, end: null })
    setPeriodModeState(m)
  }

  /* THE page-level period (demo review 2026-09-04 + user call 2026-09-05): 1Y | 2Y | 3Y |
     Custom years CAPPED at 5, so the year-per-line charts never exceed five lines — the
     kit TrendPeriodChip (one drop chip + OptionSheet). One window governs everything. */
  const latestYear = years[0]
  const enterCustom = () => {
    setRange({ preset: 'all', start: null, end: null })
    setPeriodModeState('range')
    if (analysis.yearFrom == null && analysis.yearTo == null && latestYear != null) {
      const from = Math.max(years[years.length - 1] ?? latestYear, latestYear - 4)
      setAnalysis(a => ({ ...a, yearFrom: from, yearTo: latestYear, monthFrom: null, monthTo: null }))
    }
  }
  const periodKey: PeriodKey = periodMode === 'range' ? 'custom' : ((range.preset as PeriodKey) ?? 'last_3y')
  const periodChip = (
    <TrendPeriodChip
      fill
      value={periodKey}
      onChange={k => {
        if (k === 'custom') enterCustom()
        else {
          setAnalysis(a => ({ ...a, yearFrom: null, yearTo: null, monthFrom: null, monthTo: null }))
          setPeriodModeState('quick')
          setRange({ preset: k as RangePreset, start: null, end: null })
        }
      }}
      yearFrom={analysis.yearFrom}
      yearTo={analysis.yearTo}
      onFrom={v => setPeriod({ yearFrom: v })}
      onTo={v => setPeriod({ yearTo: v })}
      years={years}
      cap={5}
      defaultKey='last_3y'
    />
  )

  const bothEmpty = !filteredBirths.length && !filteredDeaths.length
  // the page's filter row — shown on top, and again in the header dock under a long list
  const filterRow = (
    <ChipControls onFilter={() => setFilterOpen(true)} filterCount={extraCount}>
      {periodChip}
      <GenderChip selected={genders} onChange={setGenders} />
    </ChipControls>
  )
  // animals, not records (a record can carry k animals) — so the tab counts equal the
  // Births / Deaths stats above, which jump here
  const tableCounts = {
    births: sumK(filteredBirths),
    deaths: sumK(filteredDeaths),
    lifespan: filteredDeaths.filter(e => typeof e.a === 'number').length
  }

  return (
    // site-row rule: one site picked in Other Filters → the animal cards drop their Site row
    <AnimalCardScope sitePicked={(extra.Site?.length ?? 0) === 1}>
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px`, minWidth: 0 }}>
      {/* The page's controls — ONE white card, ONE row: Period + Gender drop chips sharing
          the width, Other Filters (Site / Enclosure / Breed / Cause) behind the square. */}
      {/* filter row attached under the tab rail (this screen only, user call 2026-12-12) */}
      <PinControls row={filterRow} attached>
        <ListHeaderCard>{filterRow}</ListHeaderCard>
      </PinControls>

      {/* Phone headline: the period's births vs deaths — the same totals the donuts centre on. */}
      {hasEvents && (
        <SignalsGrid
          cells={[
            { key: 'births', label: 'Births', count: sumK(filteredBirths), tone: 'good', onOpen: () => toList.go('births') },
            { key: 'deaths', label: 'Deaths', count: sumK(filteredDeaths), tone: 'critical', onOpen: () => toList.go('deaths') }
          ]}
        />
      )}

      <ChartStack>
        {/* Births vs Deaths over time — sibling graphs of the same data = ONE slot with a
            switcher (the old side-by-side pair + expand icon). The zero side keeps its
            zero-stat; only BOTH-empty collapses to one strip. The 12-month chart scrolls
            inside its card. */}
        {bothEmpty ? (
          <CardList empty='No births or deaths in this period' />
        ) : (
          // ONE card for Births / Deaths (user call 2026-12-12): tabs pick the data, the
          // slot's chart picker flips Over time ↔ By gender — the slot owns both controls
          <ChartSlot<'births' | 'deaths', 'time' | 'gender'>
            views={[
              { key: 'births', label: 'Births', count: sumK(filteredBirths) },
              { key: 'deaths', label: 'Deaths', count: sumK(filteredDeaths) }
            ]}
            charts={[
              { key: 'time', label: 'Over time', icon: 'mdi:chart-line' },
              { key: 'gender', label: 'By gender', icon: 'mdi:chart-donut' }
            ]}
            minWidth={k => yearLinesWidth(k === 'deaths' ? deathSeries : birthSeries)}
          >
            {(k, chart) =>
              chart === 'gender' ? (
                k === 'deaths' ? (
                  <GenderPie
                    centerLabel='Deaths'
                    accent={cc.Tertiary}
                    male={(deathsData as any)?.byGender?.male || 0}
                    female={(deathsData as any)?.byGender?.female || 0}
                    other={(deathsData as any)?.byGender?.unsexed || 0}
                    onSlice={label => openGenderSlice('deaths', label)}
                  />
                ) : (
                  <GenderPie
                    centerLabel='Births'
                    accent={theme.palette.primary.main}
                    male={birthsData?.byGender?.male || 0}
                    female={birthsData?.byGender?.female || 0}
                    other={birthsData?.byGender?.undetermined || 0}
                    otherLabel='Undetermined'
                    onSlice={label => openGenderSlice('births', label)}
                  />
                )
              ) : k === 'deaths' ? (
                <YearLinesBody series={deathSeries} accent={cc.Tertiary} noun='deaths' empty='No deaths recorded in this period' onPoint={openDeathYM} />
              ) : (
                <YearLinesBody
                  series={birthSeries}
                  accent={theme.palette.primary.main}
                  noun='births'
                  empty='No births recorded in this period'
                  onPoint={openBirthYM}
                />
              )
            }
          </ChartSlot>
        )}

        {/* Deaths — detail analytics (lifespan clubbed IN, stakeholder call 2026-08-27):
            three different stories = three stacked slots. */}
        {/* ONE Deaths card (user call 2026-12-12): the same segment tabs pick the view */}
        <ChartSlot<'survival' | 'cause' | 'age'>
          views={[
            { key: 'survival', label: 'Survival' },
            { key: 'cause', label: 'Cause' },
            { key: 'age', label: 'Age at Death' }
          ]}
        >
          {k =>
            k === 'cause' ? (
              <CauseOfDeathBody deaths={deathsData} onOpenCause={openCause} />
            ) : k === 'age' ? (
              <AgeAtDeathBody deaths={hasEvents ? filteredDeaths : []} />
            ) : (
              <SurvivalBody deaths={deathsData} onBarClick={openSurvivalBucket} yearRowsOf={survYearRows} />
            )
          }
        </ChartSlot>
      </ChartStack>

      {/* Animal / Site list — one list; the Births/Deaths tabs swap the dataset */}
      <PinDock
        jump={toList}
        tabs={{ tabs: TABLE_MODES.map(m => ({ key: m.key, label: m.label, count: tableCounts[m.key] })), value: tableMode, onChange: setTableMode }}
      >
      <AnimalEventsTable
        mode={tableMode}
        onModeChange={setTableMode}
        counts={tableCounts}
        events={tableMode === 'births' ? filteredBirths : tableMode === 'lifespan' ? filteredDeaths.filter(e => typeof e.a === 'number') : filteredDeaths}
        viewMode={tableView}
        onViewModeChange={setTableView}
        onDrillSite={site => {
          setExtra(e => ({ ...e, Site: [site] }))
          setTableView('animal')
        }}
      />
      </PinDock>

      <ListSheet view={sheet} onClose={() => setSheet(null)} />

      {/* Other Filters — the standard filter sheet (one component everywhere) */}
      <SpeciesFilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title='Other Filters'
        sections={facets.map(f => ({ key: f.key, label: f.label, options: f.options.map(o => ({ value: o.value, label: o.value, count: o.count })) }))}
        selected={extra}
        onApply={setExtra}
      />
    </Box>
    </AnimalCardScope>
  )
}

export default CircleOfLifeTab
