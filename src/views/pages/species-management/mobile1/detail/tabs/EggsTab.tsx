'use client'

// Eggs tab. Mobile V1 phone pass (2026-12-10): PageHead (season + site scope) → SignalsGrid →
// ChartSlot laying chart (kit TrendPeriodChip, in-card scroll) → discard reasons (kit
// CountRows) → females as kit FigureCards (Card Settings = the old column picker). Female
// page: PageHead back + kit ProfileStatsCard (shared with the Live Birth mother page) + egg
// FigureCards (kit RecordHead with the egg mark) + rhythm ChartSlot; egg sheet on phone scale.

import React, { useMemo, useState } from 'react'
import { Box, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import type { SpeciesEgg, SpeciesEggs } from 'src/types/species-management/detail'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import {
  AnimalIdCard,
  HeroPhotoContext,
  synthAnimalIdentity,
  CardList,
  ChartSlot,
  chartScrollWidth,
  EmptyState,
  IconSquare,
  ListControls,
  ListHeaderCard,
  sheetPaperSx,
  SignalsGrid,
  PillSelect,
  TrendAreaChart,
  YearLinesChart,
  ListSheet,
  SheetDrawer,
  ColumnSettingsSheet,
  TabRail
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import Icon from 'src/@core/components/icon'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import { FactRows } from 'src/views/pages/species-management/mobile1/marks'
import { FigureCard } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import { CountRows, factLine, RecordHead, ToneText } from 'src/views/pages/species-management/mobile1/kit/RecordHead'
import { PageHead } from 'src/views/pages/species-management/mobile1/kit/PageHead'
import { ProfileStatsCard } from 'src/views/pages/species-management/mobile1/kit/ProfileStatsCard'
import { TrendPeriodChip } from 'src/views/pages/species-management/mobile1/kit/TrendPeriodChip'
import type { ColumnPref, ListRow, SheetView, YearSeries } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { SiteFilterControl } from 'src/views/pages/species-management/mobile1/detail/tabs/MedicalTab'
import { useSortableTable } from 'src/views/pages/species-management/mobile1/detail/useSortableTable'
import { getFemaleDetail } from 'src/lib/api/species-management/breeding-eggs'
import type { EggDetail, EggStatus, FemaleDetail, FemaleRow, SpeciesFunnel } from 'src/lib/api/species-management/breeding-eggs'

const cc = (theme: any) => theme.palette.customColors as Record<string, string>

/* ============================================================ breeding analytics (top zone) */

// Per-egg fate wording in the clutch list (dots + legend stay retired — text only).
const FATE_LABEL: Record<string, string> = {
  hatched: 'Hatched',
  infertile: 'Infertile',
  dead_in_shell: 'Dead in shell',
  early_cracked: 'Cracked early',
  incubating: 'Incubating'
}

const MONTH_L = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// dd MMM yyyy — the module's hard date rule.
const fmtD = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(iso)

  return isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

/* ── settings-driven roster columns (platform rule: every table gets the column
   picker — Population pattern, user call 2026-09-07). The Female card column is
   fixed; the picker chooses WHICH data columns ride beside it and their ORDER,
   saved per user in localStorage and sanitized against the registry so new keys
   append with their default state. */

const EGG_COL_LABELS: Record<string, string> = {
  clutches: 'Clutches',
  eggs: 'Eggs',
  fertile: 'Fertile',
  hatched: 'Hatched',
  prevHatchPct: 'Vs Her Last Season',
  site: 'Site',
  enclosure: 'Enclosure'
}

const EGG_DEFAULT_COLS: ColumnPref[] = [
  { key: 'clutches', on: true },
  { key: 'eggs', on: true },
  { key: 'fertile', on: false },
  { key: 'hatched', on: true },
  { key: 'prevHatchPct', on: true },
  // site/enclosure OFF by default — the card's 3rd row already carries the location
  { key: 'site', on: false },
  { key: 'enclosure', on: false }
]

const EGG_PREFS_STORE = 'mobile1:eggs:tableprefs:v1'

const loadEggColPrefs = (): ColumnPref[] => {
  try {
    const raw = window.localStorage.getItem(EGG_PREFS_STORE)
    if (!raw) return EGG_DEFAULT_COLS
    const saved = (JSON.parse(raw) as ColumnPref[]).filter(p => EGG_COL_LABELS[p.key] && typeof p.on === 'boolean')
    const missing = EGG_DEFAULT_COLS.filter(d => !saved.some(p => p.key === d.key))

    return saved.length ? [...saved, ...missing] : EGG_DEFAULT_COLS
  } catch {
    return EGG_DEFAULT_COLS
  }
}

/* ------------------------------------------------------ drill sheets (every stat opens one) */

type SheetSpec =
  | { kind: 'fertility' }
  | { kind: 'eggsByFemale' }
  | { kind: 'femalesLaid' }
  | { kind: 'month'; m: number }
  | { kind: 'outcome'; outcome: 'hatched' | 'died' | 'infertile' }

// ListRow / SheetView / ListSheet were promoted to detailUi (2026-08-07) — one generic
// list sheet for every tab; imported above.

/* ══════════════════════════════════════════════════════════════════════════════
   FEMALE PAGE + EGG SHEET (2026-09-10 rebuild, locked mockups egg_detail_flow_1_1
   [white page] + _1_2 [dark sheet hero]): the drawer is RETIRED — tapping a female
   swaps the tab to her full page; tapping any egg opens the per-egg bottom sheet
   copied from the antz egg-detail anatomy (AEID primary / UEID quiet, stat tiles,
   facts, per-egg weight log + corridor). Sparse rule: a chart needs 3 points.
   ══════════════════════════════════════════════════════════════════════════════ */

/** Status → the whole presentation vocabulary (plate/chip/wording). Color = semantics. */
const eggLook = (theme: any) => {
  const c = cc(theme)

  return {
    received: { label: 'Received', plate: c.antzSecondaryBg, glyph: theme.palette.secondary.main, ink: skin.TAB_PILL },
    incubating: { label: 'In Incubation', plate: skin.TONE_SOFT.good, glyph: skin.ACCENT_FILL, ink: skin.ACCENT_INK },
    hatched: { label: 'Hatched', plate: skin.TONE_SOFT.good, glyph: skin.ACCENT_FILL, ink: skin.ACCENT_INK },
    to_be_discarded: { label: 'To Be Discarded', plate: skin.TONE_SOFT.warn, glyph: skin.TONE_TYPE.warn, ink: skin.TONE_TYPE.warn },
    discarded: { label: 'Discarded', plate: c.BgTeritary, glyph: c.Tertiary, ink: skin.strokeOf(c.Tertiary) }
  } as Record<EggStatus, { label: string; plate: string; glyph: string; ink: string }>
}

/** The egg mark — hatched wears the crack line. */
const EggGlyph: React.FC<{ fill: string; plate: string; hatched?: boolean; size?: number; glass?: boolean }> = ({ fill, plate, hatched, size = 44, glass }) => (
  <Box
    sx={{
      width: size,
      height: size,
      borderRadius: size >= 80 ? '16px' : '12px',
      display: 'grid',
      placeItems: 'center',
      flexShrink: 0,
      bgcolor: glass ? skin.HERO_GLASS : plate
    }}
  >
    <svg width={size * 0.5} height={size * 0.6} viewBox='0 0 22 26'>
      <path d='M11 1C6 1 1 10 1 16.5 1 21.7 5.5 25 11 25s10-3.3 10-8.5C21 10 16 1 11 1z' fill={fill} />
      {hatched && <path d='M4 12.5l3 2 3-3 4 4 4-2.5' stroke={skin.CHIP_INK_ON} strokeWidth='2' fill='none' />}
    </svg>
  </Box>
)

/** The FEMALE PAGE (in-tab, replaces the retired drawer). White grammar (mockup _1_1). */
const FemalePage: React.FC<{ speciesId: number; className?: string; row: FemaleRow; onBack: () => void }> = ({ speciesId, className, row, onBack }) => {
  const theme = useTheme() as any
  const heroPhoto = React.useContext(HeroPhotoContext)
  const [detail, setDetail] = useState<FemaleDetail | null>(null)
  const [openEgg, setOpenEgg] = useState<EggDetail | null>(null)

  // the roster's identifier rule verbatim: real chip/ring beats synthesis, AID rides
  const femaleIdentifiers = useMemo(() => {
    const syn = synthAnimalIdentity(row.antzId)
    const hasRealId = !!row.identifier && row.identifier !== row.antzId
    const t = (row.idType || '').toLowerCase()
    const idLabel = t.includes('ring') ? 'Ring' : t.includes('chip') || t.includes('transponder') ? 'Chip' : row.idType || 'ID'

    return hasRealId
      ? [
          { label: idLabel, value: row.identifier as string },
          { label: 'AID', value: row.antzId }
        ]
      : syn.identifiers
  }, [row])

  React.useEffect(() => {
    let alive = true
    getFemaleDetail(speciesId, row.antzId, className).then(d => alive && setDetail(d))

    return () => {
      alive = false
    }
  }, [speciesId, row.antzId, className])

  const seasonYear = new Date().getFullYear()
  const eggs = useMemo(() => detail?.eggDetails ?? [], [detail])
  const live = eggs.filter(e => e.status === 'incubating')

  /* Monthly Laying Rhythm = THE standard year-lines grammar (user call 2026-09-10):
     1Y|2Y|3Y|Custom window over one line per season she laid in. Current season = the
     real monthly array; prior seasons deterministic synthesis scaled off it (the
     static-data rule — zero months stay zero, seasons she never laid drop out). */
  const rhythmSeries: YearSeries[] = useMemo(() => {
    if (!detail) return []
    const rnd = (n: number) => {
      const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453

      return x - Math.floor(x)
    }
    const seed = row.antzId.split('').reduce((s2, ch) => s2 + ch.charCodeAt(0), 0)
    const priors = Array.from({ length: 4 }, (_, i) => {
      const year = seasonYear - (i + 1)

      return { year, values: detail.monthly.map((v, m) => Math.round(v * (0.55 + 0.4 * rnd(seed + year * 100 + m)))) }
    }).filter(sr => sr.values.some(v => v > 0))

    return [{ year: seasonYear, values: detail.monthly }, ...priors]
  }, [detail, row.antzId, seasonYear])

  const R_CAP = 5
  const [rPeriodMode, setRPeriodMode] = useState<'quick' | 'range'>('quick')
  const [rPreset, setRPreset] = useState<'last_1y' | 'last_2y' | 'last_3y'>('last_1y')
  const [rFrom, setRFrom] = useState<number | null>(null)
  const [rTo, setRTo] = useState<number | null>(null)
  const rYears = rhythmSeries.map(sr => sr.year)
  const rLatest = rYears[0] ?? seasonYear
  const enterRCustom = () => {
    setRPeriodMode('range')
    if (rFrom == null && rTo == null) {
      setRFrom(Math.max(rYears[rYears.length - 1] ?? rLatest, rLatest - (R_CAP - 1)))
      setRTo(rLatest)
    }
  }
  const rWindow =
    rPeriodMode === 'range'
      ? { from: rFrom ?? rLatest - (R_CAP - 1), to: rTo ?? rLatest }
      : { from: rLatest - (rPreset === 'last_1y' ? 0 : rPreset === 'last_2y' ? 1 : 2), to: rLatest }
  const visibleRhythm = rhythmSeries.filter(sr => sr.year >= rWindow.from && sr.year <= rWindow.to)
  const populatedMonths = visibleRhythm.reduce((n, sr) => n + sr.values.filter(v => v > 0).length, 0)

  /* lifecycle sub-tabs WITH counts (no All — user call): only statuses that exist,
     attention-first order; the tab's eggs render as the standard DetailTable. */
  const [eggTab, setEggTab] = useState<EggStatus | null>(null)
  const look = eggLook(theme)
  const eggTabs = useMemo(() => {
    const order: EggStatus[] = ['incubating', 'received', 'hatched', 'to_be_discarded', 'discarded']

    return order
      .map(status => ({ status, label: look[status].label, n: eggs.filter(e => e.status === status).length }))
      .filter(t => t.n > 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eggs])
  const activeEggTab = eggTab && eggTabs.some(t => t.status === eggTab) ? eggTab : eggTabs[0]?.status
  const tabData = useMemo(
    () =>
      eggs
        .filter(e => e.status === activeEggTab)
        .map(e => ({ ...e, id: e.aeid, laidMs: new Date(e.laidDate).getTime(), clutch: e.clutchId || '—' })),
    [eggs, activeEggTab]
  )
  const tabTable = useSortableTable(tabData, { field: 'laidMs', sort: 'desc' }, 10)

  /* Phone egg card (Mobile V1 2026-12-10, kit FigureCard + RecordHead): the egg mark + AEID
     lead (UEID the quiet line under it); incubating eggs carry the day as the key figure;
     laid date · clutch on one quiet line; the status's own detail (hatch date, discard
     date · reason, discard request, awaiting allocation) on the second. No column labels. */
  const eggDetailLine = (e: EggDetail): React.ReactNode =>
    e.status === 'hatched'
      ? `Hatched ${fmtD(e.hatchDate)}`
      : e.status === 'discarded'
        ? factLine([fmtD(e.discardDate), e.discardReason])
        : e.status === 'to_be_discarded'
          ? e.discardReason
          : e.status === 'received'
            ? 'Fresh · awaiting allocation'
            : null

  const rhythmMinW = populatedMonths >= 3 ? chartScrollWidth(12) : undefined

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
      <PageHead title='Female' onBack={onBack} />

      {/* identity + season figures as ONE card (user call 2026-09-10) — kit ProfileStatsCard,
          shared with the Live Birth mother page; every figure derives from eggDetails */}
      <ProfileStatsCard
        identity={
          <AnimalIdCard
            identifiers={femaleIdentifiers}
            enclosure={detail?.enclosure}
            site={detail?.site}
            tag='female'
            name={row.name !== row.identifier && row.name !== row.antzId ? row.name : undefined}
            size={75}
            photo={synthAnimalIdentity(row.antzId).hasPhoto ? heroPhoto?.src : undefined}
            photoPos={heroPhoto?.bgPos}
          />
        }
        cells={[
          { key: 'eggs', label: 'Eggs', value: detail ? eggs.length : row.eggs },
          { key: 'fertile', label: 'Fertile', value: detail ? detail.fertile : row.fertile },
          { key: 'hatched', label: 'Hatched', value: detail ? eggs.filter(e => e.status === 'hatched').length : row.hatched, tone: 'good' },
          { key: 'live', label: 'In Incubation', value: live.length, tone: 'accent' }
        ]}
      />

      {/* ONE eggs list: lifecycle rail WITH counts (no All — the antz egg-list grammar),
          each egg its own card; card tap → the egg sheet */}
      <ListHeaderCard
        title='Eggs'
        count={eggs.length}
        tabs={
          eggTabs.length > 0 ? (
            <TabRail
              tabs={eggTabs.map(t => ({ key: t.status, label: t.label, count: t.n }))}
              value={activeEggTab as EggStatus}
              onChange={k => setEggTab(k as EggStatus)}
              inset={skin.CARD_PAD}
            />
          ) : undefined
        }
      />
      <CardList empty={detail ? 'No eggs here' : 'Loading…'}>
        {detail &&
          tabTable.rows.map(e => {
            const l = look[e.status]

            return (
              <FigureCard
                key={e.aeid}
                head={
                  <RecordHead
                    leading={<EggGlyph fill={l.glyph} plate={l.plate} hatched={e.status === 'hatched'} size={40} />}
                    title={e.aeid}
                    sub={`UEID : ${e.ueid}`}
                  />
                }
                lines={[factLine([`Laid ${fmtD(e.laidDate)}`, e.clutchId ? `Clutch ${e.clutchId}` : 'No clutch']), eggDetailLine(e)]}
                figure={e.status === 'incubating' ? `Day ${e.dayNow}` : undefined}
                figureSub={e.status === 'incubating' ? `of ${e.incubationDays}` : undefined}
                onClick={() => setOpenEgg(e)}
              />
            )
          })}
      </CardList>
      {detail && <CardPager total={tabTable.total} paginationModel={tabTable.paginationModel} onChange={tabTable.setPaginationModel} scrollTop={false} />}

      {/* rhythm — kit YearLinesChart with THE standard window (now a TrendPeriodChip in the
          card's title row), one line per season she laid; sparse guard at 3 → month rows */}
      <ChartSlot
        title='Monthly Laying Rhythm'
        action={
          <TrendPeriodChip
            value={rPeriodMode === 'range' ? 'custom' : rPreset}
            onChange={k => {
              if (k === 'custom') enterRCustom()
              else {
                setRPeriodMode('quick')
                setRPreset(k)
              }
            }}
            yearFrom={rFrom}
            yearTo={rTo}
            onFrom={setRFrom}
            onTo={setRTo}
            years={rYears}
            cap={R_CAP}
          />
        }
        minWidth={rhythmMinW}
      >
        {detail ? (
          populatedMonths >= 3 ? (
            <YearLinesChart series={visibleRhythm} accent={skin.ACCENT_FILL} noun='eggs' height={220} />
          ) : (
            <FactRows
              rows={visibleRhythm.flatMap(sr =>
                sr.values.flatMap((v, m) => (v > 0 ? [{ label: `${MONTH_FULL[m]} ${sr.year}`, value: v.toLocaleString() }] : []))
              )}
            />
          )
        ) : (
          <EmptyState message='Loading…' />
        )}
      </ChartSlot>

      <EggSheet egg={openEgg} onClose={() => setOpenEgg(null)} />
    </Box>
  )
}

/** THE EGG SHEET — the antz egg-detail anatomy in our skin, dark banner hero (mockup _1_2). */
const EggSheet: React.FC<{ egg: EggDetail | null; onClose: () => void }> = ({ egg, onClose }) => {
  const theme = useTheme() as any
  const c = cc(theme)
  const [showAllWeights, setShowAllWeights] = useState(false)

  React.useEffect(() => {
    setShowAllWeights(false)
  }, [egg?.aeid])

  const look = egg ? eggLook(theme)[egg.status] : null
  const last = egg?.weighings[egg.weighings.length - 1]
  const lossPct = egg && last ? Math.round(((last.grams - egg.initialWeight) / egg.initialWeight) * 1000) / 10 : 0

  // Mobile V1 (2026-12-10): the sheet keeps its anatomy (dark banner hero inset card →
  // details → weight chart + log → outcome plate) on the phone scale — 16 gutter, 12 inside
  // boxes, 8px corners, type 20 / 16 / 14 / 12, the banner's three cells stay one row.
  const capsSx = { ...skin.subSx, fontWeight: 700, letterSpacing: skin.TRACK_CAPS, textTransform: 'uppercase' } as const

  /* the three status stats ride the DARK BANNER as species-banner cells (user call
     2026-09-10 — the mint tiles read grey/dead): black-wash cells, hairline splits,
     banner figure colors yellow · teal · green by position. */
  interface HeroCell {
    label: string
    value: React.ReactNode
  }
  const of = (t: string) => <Box component='span' sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 500, color: skin.HERO_MUTE }}>{t}</Box>
  const CELL_INKS = [skin.BANNER_YELLOW, skin.BANNER_TEAL, skin.BANNER_GREEN]
  const pctInline = of(`${lossPct > 0 ? '+' : ''}${lossPct}%`)
  const heroCells = (e: EggDetail, lastW?: { grams: number; date: string; day: number }): HeroCell[] => {
    switch (e.status) {
      case 'received':
        return [
          { label: 'Age', value: <>{Math.max(1, Math.round((Date.now() - new Date(e.collectedDate).getTime()) / 86400000))} {of('days')}</> },
          { label: 'Weight', value: `${e.initialWeight} g` },
          { label: 'Condition', value: 'Fresh' }
        ]
      case 'incubating':
        return [
          { label: 'Incubation', value: <>Day {e.dayNow} {of(`of ~${e.incubationDays}`)}</> },
          { label: 'Weight', value: <>{lastW?.grams} g {pctInline}</> },
          { label: 'Condition', value: e.condition }
        ]
      case 'hatched':
        return [
          { label: 'Incubation', value: <>{e.incubationDays} {of('days')}</> },
          { label: 'Weight', value: <>{lastW?.grams} g {pctInline}</> },
          { label: 'Hatch', value: e.hatchMethod || 'Natural' }
        ]
      case 'to_be_discarded':
        return [
          { label: 'Incubation', value: <>Day {e.incubationDays} {of(`of ~${e.incubationDays}`)}</> },
          { label: 'Weight', value: <>{lastW?.grams} g {pctInline}</> },
          { label: 'Condition', value: e.discardReason || e.condition }
        ]
      case 'discarded':
        return [
          { label: 'In system', value: <>{Math.max(1, lastW?.day ?? 1)} {of('days')}</> },
          { label: 'Last weight', value: <>{lastW?.grams} g {pctInline}</> },
          { label: 'Reason', value: e.discardReason || '—' }
        ]
    }
  }

  const fact = (k: string, v: React.ReactNode) => (
    <Box sx={{ display: 'flex', gap: `${skin.CARD_PAD}px`, py: '10px', borderBottom: `1px solid ${skin.ROW_LINE}`, minWidth: 0 }}>
      <Typography sx={{ ...skin.bodySx, width: 112, flexShrink: 0, color: skin.FAINT }}>{k}</Typography>
      <Typography sx={{ ...skin.bodySx, fontWeight: 500, fontVariantNumeric: 'tabular-nums', minWidth: 0, overflowWrap: 'anywhere' }}>{v}</Typography>
    </Box>
  )

  const chipSx = (bg: string, ink: string) => ({
    display: 'inline-flex',
    alignItems: 'center',
    height: 28,
    px: '10px',
    borderRadius: `${skin.RADIUS}px`,
    fontSize: `${skin.FS_SUB}px`,
    fontWeight: 600,
    whiteSpace: 'nowrap' as const,
    bgcolor: bg,
    color: ink
  })

  // outcome / next plate — structural emphasis on a tone plate (one shape for every status)
  const plate = (bg: string, eyebrow: string, title: React.ReactNode, sub?: React.ReactNode, extra?: React.ReactNode) => (
    <Box sx={{ mt: `${skin.BAR_PAD}px`, borderRadius: `${skin.RADIUS}px`, bgcolor: bg, p: `${skin.CARD_PAD}px`, display: 'flex', flexDirection: 'column', gap: `${skin.CARD_PAD}px` }}>
      <Box>
        <Typography sx={{ ...capsSx, color: skin.ON_SURFACE, opacity: 0.75 }}>{eyebrow}</Typography>
        <Typography sx={{ ...skin.cardHeadingSx, fontWeight: 700, mt: '4px', fontVariantNumeric: 'tabular-nums' }}>{title}</Typography>
        {sub && <Typography sx={{ ...skin.bodySx, color: skin.MUTED, mt: '2px', fontVariantNumeric: 'tabular-nums' }}>{sub}</Typography>}
      </Box>
      {extra}
    </Box>
  )

  const shownWeights = egg ? (showAllWeights ? [...egg.weighings].reverse() : [...egg.weighings].reverse().slice(0, 3)) : []

  return (
    <SheetDrawer open={!!egg} onClose={onClose} PaperProps={{ sx: sheetPaperSx('lg') }}>
      {egg && look && (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
          {/* ── dark banner hero as an INSET card (user call 2026-09-10 — never
              edge-to-edge): identity row (glyph · AEID / UEID / updated · close), the status
              chips under it, then the three status stats as species-banner cells ── */}
          <Box sx={{ px: `${skin.BAR_PAD}px`, pt: `${skin.CARD_PAD}px`, flexShrink: 0 }}>
            <Box sx={{ background: skin.BANNER_GRAD, borderRadius: `${skin.RADIUS}px`, p: `${skin.CARD_PAD}px` }}>
              <Box sx={{ display: 'flex', gap: `${skin.CARD_PAD}px`, alignItems: 'flex-start' }}>
                <EggGlyph fill={look.glyph} plate={look.plate} hatched={egg.status === 'hatched'} size={56} glass />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography sx={{ fontSize: `${skin.FS_HEADER}px`, fontWeight: 700, color: skin.HERO_ON, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' }}>
                    {egg.aeid}
                  </Typography>
                  <Typography sx={{ ...skin.bodySx, color: skin.HERO_MUTE, mt: '2px', fontVariantNumeric: 'tabular-nums' }}>
                    <Box component='span' sx={{ color: skin.HERO_SOFT, fontWeight: 600 }}>UEID :</Box> {egg.ueid}
                  </Typography>
                  <Typography sx={{ ...skin.subSx, color: skin.HERO_MUTE, mt: '4px' }}>
                    Last updated {fmtD(last?.date || egg.collectedDate)}
                    {last?.time ? ` · ${last.time}` : ''}
                  </Typography>
                </Box>
                <Box
                  role='button'
                  aria-label='Close'
                  onClick={onClose}
                  sx={{ width: skin.TAP, height: skin.TAP, mt: '-6px', mr: '-6px', borderRadius: '50%', display: 'grid', placeItems: 'center', color: skin.HERO_ON, cursor: 'pointer', flexShrink: 0 }}
                >
                  <Box sx={{ width: 32, height: 32, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: skin.HERO_GLASS }}>
                    <Icon icon='mdi:close' fontSize={18} />
                  </Box>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap', mt: `${skin.CARD_PAD}px` }}>
                <Box sx={chipSx(look.plate, look.ink)}>{look.label}</Box>
                {egg.condition && egg.condition !== look.label && <Box sx={chipSx(skin.HERO_GLASS, skin.HERO_SOFT)}>{egg.condition}</Box>}
              </Box>

              {/* the stats as banner cells — black wash, hairline splits, yellow · teal · green */}
              <Box sx={{ display: 'flex', mt: `${skin.CARD_PAD}px`, borderRadius: `${skin.RADIUS}px`, overflow: 'hidden' }}>
                {heroCells(egg, last).map((cell, i) => (
                  <Box key={cell.label} sx={{ flex: 1, bgcolor: skin.BANNER_CELL, px: '8px', py: '8px', minWidth: 0, borderLeft: i > 0 ? `1px solid ${skin.BANNER_CELL_HAIR}` : 'none' }}>
                    <Typography sx={{ ...skin.subSx, fontWeight: 600, letterSpacing: skin.TRACK_CAPS, textTransform: 'uppercase', color: skin.HERO_MUTE, ...skin.ellipsisSx, display: 'block' }}>
                      {cell.label}
                    </Typography>
                    <Typography sx={{ fontSize: `${skin.FS_TITLE}px`, fontWeight: 700, color: CELL_INKS[i], mt: '2px', lineHeight: 1.3, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' }}>
                      {cell.value}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>

          <Box sx={{ flex: 1, overflowY: 'auto', px: `${skin.BAR_PAD}px`, pb: `${skin.BAR_PAD * 2}px`, minHeight: 0 }}>
            {/* ── details (the antz left card: provenance, location, parents, initials) ── */}
            <Box sx={{ pt: `${skin.BAR_PAD}px` }}>
              <Typography sx={capsSx}>Details</Typography>
              <Box sx={{ mt: '4px' }}>
                {fact('Laid', fmtD(egg.laidDate))}
                {fact('Collected', fmtD(egg.collectedDate))}
                {fact('Clutch', egg.clutchId || 'No clutch')}
                {fact('Site', egg.site || '—')}
                {fact('Nursery', egg.nursery ? `${egg.nursery} · Incubator ${egg.incubator}` : 'Not allocated')}
                {fact('Mother', egg.motherLabel)}
                {fact('Father', egg.probableFathers ? <ToneText tone='accent'>Probable ({egg.probableFathers})</ToneText> : egg.fatherLabel)}
                {fact('Initial weight', `${egg.initialWeight} g`)}
                {fact('Initial size', `${egg.lengthMm} mm × ${egg.widthMm} mm`)}
              </Box>
            </Box>

            {/* ── weight — the antz "Egg weight" chart + log, NOTHING beyond antz (no
                corridor, no verdicts); 3-point sparse rule keeps one-dot charts away.
                Log rows on the phone: date · time left, weight + change right. ── */}
            {egg.status !== 'received' && (
              <Box sx={{ pt: `${skin.BAR_PAD}px` }}>
                <Typography sx={capsSx}>
                  {egg.weighings.length >= 3
                    ? 'Egg weight'
                    : `Weight · ${egg.weighings.length} ${egg.weighings.length === 1 ? 'weighing' : 'weighings'} — the chart appears from the 3rd`}
                </Typography>
                {egg.weighings.length >= 3 && (
                  <Box sx={{ mt: '8px' }}>
                    <TrendAreaChart
                      values={egg.weighings.map(w => w.grams)}
                      labels={egg.weighings.map(w => `Day ${w.day}`)}
                      color={theme.palette.secondary.main}
                      name='Weight'
                      unit=' g'
                      height={220}
                      scrollable
                    />
                  </Box>
                )}
                <Box sx={{ mt: `${skin.CARD_PAD}px`, border: `1px solid ${skin.HAIR}`, borderRadius: `${skin.RADIUS}px`, overflow: 'hidden' }}>
                  {shownWeights.map((w, i) => {
                    const idx = egg.weighings.findIndex(x => x.day === w.day)
                    const prev = idx > 0 ? egg.weighings[idx - 1] : undefined
                    const delta = prev ? Math.round((w.grams - prev.grams) * 10) / 10 : null

                    return (
                      <Box
                        key={w.day}
                        sx={{ display: 'flex', alignItems: 'center', gap: `${skin.CARD_PAD}px`, minHeight: skin.TAP, px: `${skin.CARD_PAD}px`, py: '8px', borderTop: i === 0 ? 'none' : `1px solid ${skin.ROW_LINE}` }}
                      >
                        <Typography sx={{ ...skin.bodySx, fontWeight: 500, flex: 1, minWidth: 0, fontVariantNumeric: 'tabular-nums' }}>
                          {fmtD(w.date)}
                          {w.time && (
                            <Box component='span' sx={{ color: skin.MUTED, fontWeight: 400 }}>
                              {' · '}
                              {w.time}
                            </Box>
                          )}
                        </Typography>
                        <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                          <Typography sx={{ ...skin.bodySx, fontWeight: 700, color: skin.VALUE, fontVariantNumeric: 'tabular-nums' }}>{w.grams} g</Typography>
                          {delta != null && (
                            <Typography sx={{ ...skin.subSx, fontVariantNumeric: 'tabular-nums' }}>{`${delta > 0 ? '+' : ''}${delta} g`}</Typography>
                          )}
                        </Box>
                      </Box>
                    )
                  })}
                </Box>
                {egg.weighings.length > 3 && !showAllWeights && (
                  <Box
                    role='button'
                    onClick={() => setShowAllWeights(true)}
                    sx={{ minHeight: skin.TAP, display: 'grid', placeItems: 'center', cursor: 'pointer' }}
                  >
                    <Typography sx={{ ...skin.bodySx, fontWeight: 600, color: skin.ACCENT_INK }}>View all {egg.weighings.length} weighings ›</Typography>
                  </Box>
                )}
              </Box>
            )}

            {egg.status === 'received' &&
              plate(skin.GROUND, 'Next', 'Awaiting allocation to incubation', 'The weight log starts with the first incubation weighing')}
            {egg.status === 'hatched' &&
              plate(
                skin.TONE_SOFT.good,
                'Outcome',
                `Hatched ${fmtD(egg.hatchDate)}`,
                `${egg.hatchWeight} g at hatch · ${egg.hatchMethod}`,
                // the hatchling as THE animal card (user call 2026-09-10 — never a bare id)
                egg.hatchlingId ? (
                  <Box sx={{ bgcolor: 'common.white', borderRadius: `${skin.RADIUS}px`, p: `${skin.CARD_PAD}px` }}>
                    <AnimalIdCard
                      identifiers={synthAnimalIdentity(egg.hatchlingId).identifiers}
                      enclosure={synthAnimalIdentity(egg.hatchlingId).enclosure}
                      tag={synthAnimalIdentity(egg.hatchlingId).tag}
                      size={75}
                    />
                  </Box>
                ) : undefined
              )}
            {egg.status === 'to_be_discarded' &&
              plate(skin.TONE_SOFT.warn, 'Pending', `Discard requested · ${egg.discardReason}`, 'Security check pending · Necropsy: sample to be taken')}
            {egg.status === 'discarded' &&
              plate(c.BgTeritary, 'Outcome', `Discarded ${fmtD(egg.discardDate)} · ${egg.discardReason}`, `Batch ${egg.discardBatch} · Sample taken`)}
          </Box>
        </Box>
      )}
    </SheetDrawer>
  )
}

/** The whole breeding-analytics zone — the tab's body. */

const BreedingAnalytics: React.FC<{
  breeding: SpeciesFunnel
  avgEggWeight?: { grams: number; n: number }
  /** Raw egg records — the only per-site source for avg weight + discard reasons. */
  eggRecords?: SpeciesEgg[]
}> = ({ breeding: s, avgEggWeight, eggRecords }) => {
  const theme = useTheme() as any
  const c = cc(theme)

  const heroPhoto = React.useContext(HeroPhotoContext)
  const [openFemale, setOpenFemale] = useState<FemaleRow | null>(null)
  const [rosterTab, setRosterTabRaw] = useState<'all' | 'laid'>('all')
  // Clutch segmentation is a FILTER, not tabs (user call 2026-09-06 — the 1/2+ clutch
  // tabs read as confusing; clutch counts live on the laid rows themselves).
  const [clutchFilter, setClutchFilterRaw] = useState<'all' | 'one' | 'twoPlus'>('all')
  const [q, setQRaw] = useState('')
  const [siteFilter, setSiteFilter] = useState<string | null>(null)
  const [sheet, setSheet] = useState<SheetSpec | null>(null)
  const [femTab, setFemTab] = useState<string>('laid')
  const [pm, setPm] = useState({ page: 0, pageSize: 10 })
  // any roster re-scope (tab / search / site) lands back on page 1
  const setRosterTab = (v: 'all' | 'laid') => {
    setRosterTabRaw(v)
    setPm(p => ({ ...p, page: 0 }))
  }
  const setClutchFilter = (v: 'all' | 'one' | 'twoPlus') => {
    setClutchFilterRaw(v)
    setPm(p => ({ ...p, page: 0 }))
  }
  const setQ = (v: string) => {
    setQRaw(v)
    setPm(p => ({ ...p, page: 0 }))
  }
  const pickSite = (v: string | null) => {
    setSiteFilter(v)
    setRosterSiteRaw(null) // a page-scope change can strand a narrower table pick
    setPm(p => ({ ...p, page: 0 }))
  }

  // Roster-local site dropdown (user call 2026-09-07 — the table row: clutch filter,
  // site, settings; the animal-table grammar). Scopes the TABLE only; the page strip's
  // site pick still scopes everything, so this one offers the sites left within it.
  const [rosterSite, setRosterSiteRaw] = useState<string | null>(null)
  const setRosterSite = (v: string | null) => {
    setRosterSiteRaw(v)
    setPm(p => ({ ...p, page: 0 }))
  }

  // Column picker (Population pattern) — load AFTER mount (localStorage in the
  // initializer would break hydration).
  const [colsOpen, setColsOpen] = useState(false)
  const [colPrefs, setColPrefs] = useState<ColumnPref[]>(EGG_DEFAULT_COLS)
  React.useEffect(() => setColPrefs(loadEggColPrefs()), [])
  const applyColPrefs = (cols: ColumnPref[]) => {
    setColPrefs(cols)
    try {
      // NB: `window` here is the component's period window — use the global explicitly
      globalThis.localStorage.setItem(EGG_PREFS_STORE, JSON.stringify(cols))
    } catch {
      /* private mode etc. — prefs just don't persist */
    }
  }

  /* ── page scope (user call 2026-09-06): ONE white control strip on top — the CoL
     grammar (period 1Y|2Y|3Y|Custom left, site right). Site scopes EVERYTHING below;
     the numbers re-derive EXACTLY from the per-female rows (eggs/fertile/hatched and
     the per-female monthly arrays), never scaled from species aggregates. ── */
  const [periodMode, setPeriodMode] = useState<'quick' | 'range'>('quick')
  const [preset, setPreset] = useState<'last_1y' | 'last_2y' | 'last_3y'>('last_1y')
  const [yearFrom, setYearFrom] = useState<number | null>(null)
  const [yearTo, setYearTo] = useState<number | null>(null)

  const scopedFemales = useMemo(
    () => (siteFilter ? s.females_rows.filter(f => f.site === siteFilter) : s.females_rows),
    [s.females_rows, siteFilter]
  )
  const scoped = useMemo(() => {
    if (!siteFilter)
      return {
        laid: s.laid,
        fertile: s.fertile,
        hatched: s.hatched,
        laidFemales: s.laidFemales,
        neverLaid: s.neverLaid,
        monthly: s.monthlyLaid,
        monthlyHatched: s.monthlyHatched
      }

    return {
      laid: scopedFemales.reduce((t, f) => t + f.eggs, 0),
      fertile: scopedFemales.reduce((t, f) => t + f.fertile, 0),
      hatched: scopedFemales.reduce((t, f) => t + f.hatched, 0),
      laidFemales: scopedFemales.filter(f => f.laid).length,
      neverLaid: scopedFemales.filter(f => !f.laid).length,
      monthly: Array.from({ length: 12 }, (_, m) => scopedFemales.reduce((t, f) => t + (f.monthly?.[m] || 0), 0)),
      monthlyHatched: Array.from({ length: 12 }, (_, m) => scopedFemales.reduce((t, f) => t + (f.monthlyHatched?.[m] || 0), 0))
    }
  }, [siteFilter, s, scopedFemales])

  // Avg egg weight under a site pick — from the egg records themselves (they carry site).
  const scopedAvgWeight = useMemo(() => {
    if (!siteFilter) return avgEggWeight
    const ws = (eggRecords ?? [])
      .filter(e => e.site === siteFilter)
      .map(e => e.weight)
      .filter((w): w is number => typeof w === 'number' && w > 0)
    if (!ws.length) return undefined

    return { grams: Math.round((ws.reduce((a, b) => a + b, 0) / ws.length) * 10) / 10, n: ws.length }
  }, [siteFilter, eggRecords, avgEggWeight])

  // Discard reasons under a site pick — egg records are the only per-site reason source.
  const discardReasons = useMemo(() => {
    if (!siteFilter) return s.discardReasons
    const lost = (eggRecords ?? []).filter(e => e.site === siteFilter && e.discardReason)
    const m = new Map<string, number>()
    lost.forEach(e => m.set(e.discardReason as string, (m.get(e.discardReason as string) || 0) + 1))

    return [...m.entries()]
      .map(([reason, n]) => ({ reason, eggs: n, pct: lost.length ? Math.round((n / lost.length) * 100) : 0 }))
      .sort((a, b) => b.eggs - a.eggs)
  }, [siteFilter, s.discardReasons, eggRecords])

  const clutchTotal = scopedFemales.reduce((t, f) => t + f.clutches, 0)

  /* per-female roster — tab (all / laid nothing) + site + search scope the same table */
  const roster = useMemo(() => {
    const query = q.trim().toLowerCase()

    const inTab = (f: FemaleRow) => (rosterTab === 'all' ? true : f.laid)
    const inClutch = (f: FemaleRow) =>
      clutchFilter === 'all' ? true : clutchFilter === 'one' ? f.clutches === 1 : f.clutches >= 2

    return s.females_rows.filter(
      f =>
        inTab(f) &&
        inClutch(f) &&
        (!siteFilter || f.site === siteFilter) &&
        (!rosterSite || f.site === rosterSite) &&
        (!query || `${f.name} ${f.identifier} ${f.site} ${f.enclosure}`.toLowerCase().includes(query))
    )
  }, [s.females_rows, rosterTab, clutchFilter, siteFilter, rosterSite, q])

  /* site dropdown options — every site that holds a female, biggest first */
  const siteOpts = useMemo(() => {
    const m = new Map<string, number>()
    s.females_rows.forEach(f => f.site && m.set(f.site, (m.get(f.site) ?? 0) + 1))

    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([site, n]) => ({ site, n }))
  }, [s.females_rows])

  /* roster site dropdown options — the sites left inside the page scope, biggest first */
  const rosterSiteOpts = useMemo(() => {
    const m = new Map<string, number>()
    scopedFemales.forEach(f => f.site && m.set(f.site, (m.get(f.site) ?? 0) + 1))

    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([site, n]) => ({ site, n }))
  }, [scopedFemales])
  const femaleRows = useMemo(() => {
    const start = pm.page * pm.pageSize

    return roster.slice(start, start + pm.pageSize).map(f => ({ ...f, id: f.antzId }))
  }, [roster, pm.page, pm.pageSize])

  /* site rides the card ONLY when the list the user sees spans >1 site (hard rule):
     a site-filtered roster — or a species held at one site — omits it */
  const rosterMultiSite = useMemo(
    () => !siteFilter && new Set(roster.map(f => f.site).filter(Boolean)).size > 1,
    [roster, siteFilter]
  )

  /* seasonal laying = the kit YearLinesChart (LINE, year-per-line, Jan–Dec — the
     2026-09-04 standard). Year lines built from the EGG RECORDS' lay dates (site-scoped),
     so every season with data gets its own line and the 1Y|2Y|3Y|Custom window actually
     windows years — the CoL Births behavior (user call 2026-09-10). The funnel's single
     current-season array is the fallback when no records ride the payload. */
  const seasonYear = Number(s.season) || new Date().getFullYear()
  const layingSeries: YearSeries[] = useMemo(() => {
    // Current season = the funnel's REAL monthly array (the same numbers the stat band
    // shows). Prior seasons: deterministic synthesis scaled off it (the static-data
    // rule — the per-egg records only cover the current season and are a subset, so
    // deriving year lines from them broke number coherence). Zero months stay zero,
    // preserving the species' laying season shape.
    const rnd = (n: number) => {
      const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453

      return x - Math.floor(x)
    }
    const priors: YearSeries[] = Array.from({ length: 4 }, (_, i) => {
      const year = seasonYear - (i + 1)

      return { year, values: scoped.monthly.map((v, m) => Math.round(v * (0.6 + 0.35 * rnd(year * 100 + m)))) }
    })

    // latest first — the window math reads seriesYears[0] as the latest year
    return [{ year: seasonYear, values: scoped.monthly }, ...priors]
  }, [seasonYear, scoped.monthly])

  /* period window (the CoL 1Y|2Y|3Y|Custom grammar, cap 5): windows the year lines.
     One season of laid counts exists today, so every window shows the same single
     line — the wiring is real and more seasons join the ladder as their data lands. */
  const seriesYears = layingSeries.map(sr => sr.year)
  const latestYear = seriesYears[0]
  const CAP = 5
  const enterCustom = () => {
    setPeriodMode('range')
    if (yearFrom == null && yearTo == null && latestYear != null) {
      setYearFrom(Math.max(seriesYears[seriesYears.length - 1] ?? latestYear, latestYear - (CAP - 1)))
      setYearTo(latestYear)
    }
  }
  const window = periodMode === 'range'
    ? { from: yearFrom ?? (latestYear - (CAP - 1)), to: yearTo ?? latestYear }
    : { from: latestYear - (preset === 'last_1y' ? 0 : preset === 'last_2y' ? 1 : 2), to: latestYear }
  const visibleSeries = layingSeries.filter(sr => sr.year >= window.from && sr.year <= window.to)

  // Vs her last season — the same buckets the old chip used, as an inline toned fact.
  const prevText = (f: FemaleRow): React.ReactNode => {
    if (!f.laid) return 'No eggs this season'
    if (f.prevHatchPct == null) return 'No eggs last season'
    const d = Math.round(f.hatchPct - f.prevHatchPct)
    if (d >= 1) return <ToneText tone='good'>▲ {d} pts vs last season</ToneText>
    if (d <= -10) return <ToneText tone='critical'>▼ {-d} pts vs last season</ToneText>
    if (d <= -1) return <ToneText tone='warn'>▼ {-d} pts vs last season</ToneText>

    return 'Same as last season'
  }

  /* ---- what each drill sheet shows; every list sums back to the stat that opened it ---- */
  const trail = (txt: string, warn = false) => (
    <Typography sx={{ fontSize: `${skin.FS_BODY}px`, fontWeight: 700, color: warn ? c.Tertiary : c.OnSurfaceVariant, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
      {txt}
    </Typography>
  )
  const sheetView: SheetView | null = useMemo(() => {
    if (!sheet) return null
    // every sheet works the SAME scope the page shows (site-filtered when one is picked)
    const layers = scopedFemales.filter(f => f.eggs > 0)
    // Standard animal-card rows (2026-09-02): aid → AnimalCardRow in ListSheet; every
    // per-female list wears the female badge. Real enclosure rides the card; site only
    // when the list the user sees spans more than one site (the card's hard rule).
    const multiSite = (list: FemaleRow[]) => new Set(list.map(f => f.site).filter(Boolean)).size > 1
    const row = (f: FemaleRow, showSite: boolean, trailing?: React.ReactNode): ListRow => {
      // REAL identifier beats synthesis — same mapping as the roster table's card cell,
      // so a female's identity reads identically in the table and her drill sheets.
      const t = (f.idType || '').toLowerCase()
      const idLabel = t.includes('ring') ? 'Ring' : t.includes('chip') || t.includes('transponder') ? 'Chip' : f.idType || 'ID'
      const hasRealId = !!f.identifier && f.identifier !== f.antzId

      return {
        key: f.antzId,
        isAnimal: true,
        aid: f.antzId,
        tag: 'female',
        title: f.name,
        enclosure: f.enclosure,
        site: showSite ? f.site : undefined,
        identifiers: hasRealId
          ? [
              { label: idLabel, value: f.identifier },
              { label: 'AID', value: f.antzId }
            ]
          : undefined,
        // ListSheet passes `title` as the card's name — shown only when AID is the
        // sole identifier (the card's hard rule); with two identifiers it stays hidden.
        trailing,
        onOpen: () => setOpenFemale(f)
      }
    }

    switch (sheet.kind) {
      case 'fertility': {
        const list = [...layers].sort((a, b) => a.fertile / a.eggs - b.fertile / b.eggs)
        const ms = multiSite(list)

        return {
          title: 'Fertility by Female',
          icon: 'mdi:egg-outline',          stats: [
            { label: 'Fertile', value: `${scoped.fertile} of ${scoped.laid}` },
            { label: 'Rate', value: `${scoped.laid ? Math.round((scoped.fertile / scoped.laid) * 100) : 0}%` }
          ],
          // no % in sheet rows (2026-08-05) — the count pair is enough; coral ONLY for total failure
          rows: list.map(f => row(f, ms, trail(`${f.fertile} of ${f.eggs}`, f.fertile === 0)))
        }
      }
      case 'eggsByFemale': {
        const list = [...layers].sort((a, b) => b.eggs - a.eggs)
        const ms = multiSite(list)

        return {
          title: 'Eggs & Clutches by Female',
          icon: 'mdi:egg-outline',          stats: [
            { label: 'Eggs', value: scoped.laid },
            { label: 'Clutches', value: clutchTotal },
            { label: 'Avg / clutch', value: clutchTotal ? Math.round((scoped.laid / clutchTotal) * 10) / 10 : 0 }
          ],
          rows: list.map(f => row(f, ms, trail(`${f.eggs} eggs • ${f.clutches} clutches`)))
        }
      }
      case 'femalesLaid': {
        const list = femTab === 'laid' ? scopedFemales.filter(f => f.laid) : scopedFemales.filter(f => !f.laid)
        const ms = multiSite(list)

        return {
          title: 'Females This Season',
          icon: 'mdi:gender-female',          stats: [
            { label: 'Laid at least once', value: scoped.laidFemales },
            { label: 'Laid nothing', value: scoped.neverLaid }
          ],
          tabs: [
            { key: 'laid', label: `Laid (${scoped.laidFemales})` },
            { key: 'none', label: `Laid nothing (${scoped.neverLaid})` }
          ],
          tab: femTab,
          onTab: setFemTab,
          rows: list.map(f => row(f, ms, femTab === 'laid' ? trail(`${f.eggs} eggs`) : undefined))
        }
      }
      case 'month': {
        const m = sheet.m
        const list = scopedFemales
          .filter(f => (f.monthly[m] || 0) > 0)
          .sort((a, b) => (b.monthly[m] || 0) - (a.monthly[m] || 0))
        const ms = multiSite(list)

        return {
          title: `${MONTH_FULL[m]} — Eggs`,
          icon: 'mdi:calendar-month-outline',          stats: [
            { label: 'Laid', value: scoped.monthly[m] },
            // per-female monthly FERTILE doesn't exist — the species-wide figure only holds unscoped
            ...(siteFilter ? [] : [{ label: 'Fertile', value: s.monthlyFertile[m] }]),
            { label: 'Hatched', value: scoped.monthlyHatched[m] }
          ],
          rows: list.map(f => row(f, ms, trail(`laid ${f.monthly[m]} • hatched ${f.monthlyHatched[m] || 0}`)))
        }
      }
      case 'outcome': {
        const oc = sheet.outcome
        const val = (f: FemaleRow) =>
          oc === 'hatched' ? f.hatched : oc === 'died' ? Math.max(0, f.fertile - f.hatched) : Math.max(0, f.eggs - f.fertile)
        const total = oc === 'hatched' ? scoped.hatched : oc === 'died' ? scoped.fertile - scoped.hatched : scoped.laid - scoped.fertile
        const title = oc === 'hatched' ? 'Hatched — by Female' : oc === 'died' ? 'Died Developing — by Female' : 'Infertile — by Female'
        const list = layers.filter(f => val(f) > 0).sort((a, b) => val(b) - val(a))
        const ms = multiSite(list)

        return {
          title,
          icon: 'mdi:egg-outline',          stats: [
            { label: 'Eggs', value: total },
            { label: 'Share of laid', value: `${scoped.laid ? Math.round((total / scoped.laid) * 100) : 0}%` }
          ],
          // neutral ink — this sheet IS a loss list, colouring every row coral says nothing
          rows: list.map(f =>
            row(
              f,
              ms,
              trail(
                oc === 'hatched'
                  ? `${f.hatched} of ${f.eggs} eggs`
                  : oc === 'died'
                    ? `${val(f)} of ${f.fertile} fertile`
                    : `${val(f)} of ${f.eggs} eggs`
              )
            )
          )
        }
      }
    }
  }, [sheet, femTab, s, clutchTotal, scopedFemales, scoped, siteFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  /* standard animal card cell (2026-09-02): real identifier (chip/ring) beats synthesis —
     AID always rides; the display name shows only when AID is the sole identifier */
  const femaleCardCell = (f: FemaleRow) => {
    const syn = synthAnimalIdentity(f.antzId)
    const hasRealId = !!f.identifier && f.identifier !== f.antzId
    const t = (f.idType || '').toLowerCase()
    const idLabel = t.includes('ring') ? 'Ring' : t.includes('chip') || t.includes('transponder') ? 'Chip' : f.idType || 'ID'
    const identifiers = hasRealId
      ? [
          { label: idLabel, value: f.identifier },
          { label: 'AID', value: f.antzId }
        ]
      : syn.identifiers

    return (
      // TABLE-VIEW minimal card = the Population grammar (user call 2026-09-05): EXACTLY
      // 3 text rows — two identifiers + ONE location line (site while the visible list
      // spans sites, enclosure once it doesn't); photo 94 → 75.
      <AnimalIdCard
        identifiers={identifiers}
        enclosure={rosterMultiSite ? undefined : f.enclosure ?? syn.enclosure}
        site={rosterMultiSite ? f.site : undefined}
        tag='female'
        name={f.name !== f.identifier && f.name !== f.antzId ? f.name : undefined}
        size={75}
        photo={syn.hasPhoto ? heroPhoto?.src : undefined}
        photoPos={heroPhoto?.bgPos}
      />
    )
  }

  /* Phone female card (Mobile V1 2026-12-10, kit FigureCard): her AnimalIdCard leads, EGGS
     is the key figure (when the Card Settings keep it on), the other picked fields ride two
     quiet lines in the picked order — counts first (clutches · fertile · hatched x of y),
     then vs-last-season, site, enclosure. Card Settings = the old column picker. */
  const picked = colPrefs.filter(p => p.on).map(p => p.key)
  const femaleLines = (f: FemaleRow): React.ReactNode[] => {
    const counts: React.ReactNode[] = []
    const rest: React.ReactNode[] = []
    picked.forEach(k => {
      if (k === 'clutches') counts.push(`${f.clutches} ${f.clutches === 1 ? 'clutch' : 'clutches'}`)
      else if (k === 'fertile' && f.eggs) counts.push(`${f.fertile} fertile`)
      else if (k === 'hatched' && f.eggs) counts.push(`${f.hatched} of ${f.eggs} hatched`)
      else if (k === 'prevHatchPct') rest.push(prevText(f))
      else if (k === 'site' && f.site) rest.push(f.site)
      else if (k === 'enclosure' && f.enclosure) rest.push(f.enclosure)
    })

    return [factLine(counts), factLine(rest)]
  }

  /* ── the headline strip = the standard SignalsBand (demo review 2026-09-04): Laid ·
     Fertile · Hatched stay; the Fertility-% and Died-Developing stats are RETIRED; Avg
     Egg Weight (from the weighed egg records) and Females (laying females) join. Counts
     are plain volume/growth figures — neutral warm ink, Hatched in the list green;
     zeros go quiet on their own. Every live cell opens its drill sheet. ── */
  // NO hint lines (user call 2026-09-06: two-line cells only — label + figure);
  // Females = the laying-females COUNT alone (no "2 of 10").
  const bandCells = [
    {
      key: 'laid',
      label: 'Laid',
      count: scoped.laid,
      tone: 'neutral' as const,
      onOpen: () => setSheet({ kind: 'eggsByFemale' })
    },
    {
      key: 'fertile',
      label: 'Fertile',
      count: scoped.fertile,
      tone: 'neutral' as const,
      onOpen: () => setSheet({ kind: 'fertility' })
    },
    {
      key: 'hatched',
      label: 'Hatched',
      count: scoped.hatched,
      tone: 'good' as const,
      onOpen: () => setSheet({ kind: 'outcome', outcome: 'hatched' })
    },
    ...(scopedAvgWeight
      ? [
          {
            key: 'avgWeight',
            label: 'Avg Egg Weight',
            count: scopedAvgWeight.n,
            display: `${scopedAvgWeight.grams} g`,
            tone: 'neutral' as const
          }
        ]
      : []),
    {
      key: 'females',
      label: 'Females',
      count: scoped.laidFemales,
      tone: 'neutral' as const,
      onOpen: () => {
        setFemTab('laid')
        setSheet({ kind: 'femalesLaid' })
      }
    }
  ]

  // Tapping a female SWAPS the tab to her full page (user call 2026-09-10 — too much
  // detail for a sheet; the egg sheet then stacks as the only overlay). Back restores
  // the roster exactly as left — all state lives up here.
  if (openFemale) {
    return <FemalePage speciesId={s.speciesId} className={s.className} row={openFemale} onBack={() => setOpenFemale(null)} />
  }

  /* Mobile V1 phone pass (2026-12-10). First screen = the season at a glance (Laid ·
     Fertile · Hatched · Avg Egg Weight · Females, ONE SignalsGrid) under the screen's one
     headline, whose row carries the SITE scope (it re-derives every number). The period
     chip moves from the page strip onto the laying chart — it only ever windowed that
     chart's year lines. Then: laying chart (scrolls inside its card), discard reasons as
     count rows, the females as cards. Every figure / dot / reason still opens its sheet. */
  const clutchCtl = (
    <PillSelect
      fill
      title='Clutches'
      value={clutchFilter}
      onChange={v => setClutchFilter(v as 'all' | 'one' | 'twoPlus')}
      items={[
        { value: 'all', label: 'All Clutches' },
        { value: 'one', label: '1 Clutch' },
        { value: 'twoPlus', label: '2+ Clutches' }
      ]}
      set={clutchFilter !== 'all'}
    />
  )
  // the roster's OWN site chip (table-local; the headline's site scopes the whole tab)
  const rosterSiteCtl =
    rosterSiteOpts.length > 1 ? (
      <SiteFilterControl
        fill
        sites={rosterSiteOpts as any}
        tracked={scopedFemales.length}
        value={rosterSite}
        onChange={setRosterSite}
        overdueWord='overdue'
        caption={(x: any) => `${x.n} females`}
      />
    ) : null

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
      <PageHead
        title={`${seasonYear} Season`}
        action={
          siteOpts.length > 1 ? (
            <SiteFilterControl
              fill
              sites={siteOpts as any}
              tracked={s.totalFemales}
              value={siteFilter}
              onChange={pickSite}
              overdueWord='overdue'
              caption={(x: any) => `${x.n} females`}
            />
          ) : undefined
        }
      />

      <SignalsGrid cells={bandCells} />

      {/* seasonal laying — kit YearLinesChart (LINE, year-per-line, Jan–Dec); the month
          sheet holds CURRENT-season data only, so prior-year dots stay quiet */}
      <ChartSlot
        title='Eggs Laid per Month'
        action={
          <TrendPeriodChip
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
            years={seriesYears}
            cap={CAP}
          />
        }
        minWidth={scoped.laid === 0 ? undefined : chartScrollWidth(12)}
      >
        {scoped.laid === 0 ? (
          <EmptyState message='No eggs laid this season.' />
        ) : (
          <YearLinesChart
            series={visibleSeries}
            accent={skin.ACCENT_FILL}
            noun='eggs'
            height={240}
            onPoint={(y, m) => y === seasonYear && scoped.monthly[m] > 0 && setSheet({ kind: 'month', m })}
          />
        )}
      </ChartSlot>

      {/* the losses — every discard reason with its egg count (reason + count, nothing else) */}
      {discardReasons.length > 0 && (
        <ChartSlot title='Why Eggs Were Discarded'>
          <CountRows
            rows={discardReasons.map(d => ({
              key: d.reason,
              label: d.reason,
              value: d.eggs,
              onClick: () => setSheet({ kind: 'outcome', outcome: d.reason === 'Infertile on candling' ? 'infertile' : 'died' })
            }))}
          />
        </ChartSlot>
      )}

      {/* per-female performance — All Females | Laid rail, ONE control row (search ·
          clutches · roster site), Card Settings square; each female her own card */}
      <ListHeaderCard
        title='Females'
        count={roster.length}
        action={<IconSquare icon='mdi:cog-outline' onClick={() => setColsOpen(true)} ariaLabel='Card settings' />}
        tabs={
          <TabRail
            tabs={[
              { key: 'all', label: 'All Females', count: scopedFemales.length },
              { key: 'laid', label: 'Laid', count: scoped.laidFemales }
            ]}
            value={rosterTab}
            onChange={k => setRosterTab(k as 'all' | 'laid')}
            equal
            inset={skin.CARD_PAD}
          />
        }
      >
        <ListControls search={q} onSearch={setQ} searchPlaceholder='Search females…'>
          {clutchCtl}
          {rosterSiteCtl}
        </ListControls>
      </ListHeaderCard>

      <CardList empty='No females match'>
        {femaleRows.map(f => (
          <FigureCard
            key={f.antzId}
            head={femaleCardCell(f)}
            lines={femaleLines(f)}
            figure={picked.includes('eggs') ? f.eggs.toLocaleString() : undefined}
            figureSub={picked.includes('eggs') ? (f.eggs === 1 ? 'egg' : 'eggs') : undefined}
            onClick={() => setOpenFemale(f)}
          />
        ))}
      </CardList>
      <CardPager total={roster.length} paginationModel={pm} onChange={setPm} scrollTop={false} />

      <ListSheet view={sheetView} onClose={() => setSheet(null)} />

      {/* Card Settings — which fields ride the card (choose + order), saved per user */}
      <ColumnSettingsSheet
        open={colsOpen}
        onClose={() => setColsOpen(false)}
        labels={EGG_COL_LABELS}
        value={colPrefs}
        defaults={EGG_DEFAULT_COLS}
        title='Card Settings'
        noun='Fields'
        onApply={cols => applyColPrefs(cols)}
      />
    </Box>
  )
}

/* ---------------------------------------------------------------- the tab */
const EggsTab: React.FC<{ eggs?: SpeciesEggs; breeding?: SpeciesFunnel | null }> = ({ eggs, breeding }) => {
  // Operational egg list removed (user, 2026-08-10) — the tab IS the breeding analytics zone.
  const isEggLayer = !!breeding || !!eggs?.isEggLayer

  // Avg egg weight — derived from the weighed egg records (SpeciesEgg.weight, grams).
  const avgEggWeight = useMemo(() => {
    const ws = (eggs?.eggs ?? []).map(e => e.weight).filter((w): w is number => typeof w === 'number' && w > 0)
    if (!ws.length) return undefined

    return { grams: Math.round((ws.reduce((a, b) => a + b, 0) / ws.length) * 10) / 10, n: ws.length }
  }, [eggs])

  if (!isEggLayer) return <EmptyState message='Eggs are tracked for egg-laying species only.' />

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
      {breeding ? (
        <BreedingAnalytics breeding={breeding} avgEggWeight={avgEggWeight} eggRecords={eggs?.eggs} />
      ) : (
        <EmptyState message='No breeding data recorded for this species.' />
      )}
    </Box>
  )
}

export default EggsTab
