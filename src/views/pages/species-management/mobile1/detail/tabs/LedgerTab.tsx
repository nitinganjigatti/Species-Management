'use client'

// iPad 3 Ledger tab — demo-review rework (2026-09-05, Subhash + Nita call 2026-09-04):
// ONE card, TWO underline sub-tabs (the Lab Recurring-Tests anatomy):
// 1. LEDGER — the bank statement of the species count: ONE ROW PER DAY (user call
//    2026-09-05), latest first — Date · Description (every event of the day as chips,
//    count inside the pill "Birth 2", "+N more" past 3) · In · Out (day totals) · running Total.
//    Scoping (user call 2026-09-10): the three header dropdowns (Site / Event / Duration)
//    collapsed into ONE standard Filters trigger → SpeciesFilterSheet (the Population
//    anatomy); applied picks ride as FilterChips above the table. Site applies to BOTH
//    sub-tabs, Event + Duration to the statement only (Reconciliation is all-time).
//    Specific Date / Date Range are Duration facet options — their pill pickers appear
//    beside the Filters button once picked.
// 2. RECONCILIATION — the gender-wise grid (M · F · UD · ID · G · Total), ALWAYS ALL
//    TIME (user call: opening balance is always the 0 baseline); Closing keeps the
//    inset verdict panel.
// The verdict strip and the Monthly Movement chart are DELETED (user call — chart may
// be revived elsewhere later). Every number opens THE ONE DrillSheet ("Ledger Records",
// 2026-09-04 rework): the tap pre-selects an editable filter object (standard
// SpeciesFilterSheet: Event / Sex / Site / Duration facets), applied filters ride as
// removable FilterChips — a statement row adds its DAY as a chip. TRANSFERS
// (synthesized in ledger.ts) surface only under a site scope: one site = directional
// Transfer In/Out (counted), several = neutral "Transfer" (boundary-crossing counts).
//
// Mobile V1 phone pass (2026-12-10): Ledger | Reconciliation = underline tabs in ONE white
// header card with the control row under them (Duration drop chip + filter square; Event +
// Site in the sheet, counted on the badge — no chip row). Statement rows → kit FigureCard
// (event chip + date/context lines, the animals figure signed + toned by direction).
// Reconciliation → one card per line, Closing Stock (the verdict) FIRST, each with the
// M · F · UD · ID · G split as tappable kit SplitCells (same drills, same counts).

import React, { useMemo, useState } from 'react'
import { Box, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import DatePicker from 'react-datepicker'
import DatePickerWrapper from 'src/@core/styles/libs/react-datepicker'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import type { AnimalRecord } from 'src/types/species-management/detail'
import {
  AnimalCardRow,
  CardList,
  DrillSheet,
  DropChip,
  FilterChip,
  IconSquare,
  ListHeaderCard,
  OptionSheet,
  RowMetaText,
  SHEET_PX,
  SheetSearch,
  TabRail,
  synthAnimalIdentity
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import { ChipControls, FigureCard, SplitCells } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import type { SplitCell } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import type { AnimalCardId, AnimalTagKind } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { useSortableTable } from 'src/views/pages/species-management/mobile1/detail/useSortableTable'
import SpeciesFilterSheet from 'src/views/pages/species-management/mobile1/SpeciesFilterSheet'
import type { FilterSheetSection } from 'src/views/pages/species-management/mobile1/SpeciesFilterSheet'
import {
  CLASS_LABEL,
  CLASS_SHORT,
  computeLedger,
  ddMMMyyyy,
  deriveLedgerEvents,
  EVENT_LABEL,
  hhmm,
  LEDGER_CLASSES,
  LEDGER_PRESETS,
  monthYearLabel,
  presetStart,
  resolveEvents,
  signed,
  stockRows,
  transactionRows
} from './ledger/ledger'
import type { ClassCounts, LedgerClass, LedgerEvent, LedgerEventKind, LedgerPreset, TransactionRow } from './ledger/ledger'

interface LedgerTabProps {
  animals?: AnimalRecord[]
}

/* ── the drill filter object — the sheet lists whatever this says, live ─────── */

interface DrillFilter {
  kinds: LedgerEventKind[]
  classes: LedgerClass[]
  sites: string[]
  preset: LedgerPreset
  /** Statement-row scope (that row's day) — always a removable CHIP, never a facet. */
  day?: Date
  /** Stock mode: the membership list at a boundary (Event facet omitted). */
  stock?: 'opening' | 'closing'
}

// The Event facet's fixed vocabulary; transfer directions join only under a site scope.
const EVENT_FACET_BASE: LedgerEventKind[] = ['birth', 'acquisition', 'census', 'reclass', 'death', 'disposal']
const isTransferKind = (k: LedgerEventKind) => k === 'transfer' || k === 'transfer_in' || k === 'transfer_out'
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

const tagOf = (e: LedgerEvent): AnimalTagKind => (e.kind === 'death' ? 'mortality' : e.cls)

// Real identifiers beat synthesis (the Population rule): chip > ring, AID always included.
const idsOf = (e: LedgerEvent): AnimalCardId[] => {
  const aidId = { label: 'AID', value: e.aid }
  if (e.chip) return [{ label: 'Chip', value: e.chip }, aidId]
  if (e.ring) return [{ label: 'Ring', value: e.ring }, aidId]

  return synthAnimalIdentity(e.aid).identifiers
}

/* ── event chip — the tone-soft fill + deep-ink pairing ─────────────────────── */

// count rides INSIDE the pill — "Birth 2", never an external "× 2" (user call 2026-09-07)
const EventChip: React.FC<{ kind: LedgerEventKind; count?: number }> = ({ kind, count }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors as Record<string, string>
  const look: Record<LedgerEventKind, { bg: string; ink: string }> = {
    birth: { bg: skin.TONE_SOFT.good, ink: skin.ACCENT_INK },
    acquisition: { bg: cc.antzSecondaryBg, ink: skin.TAB_PILL },
    death: { bg: skin.TONE_SOFT.bad, ink: skin.CORAL },
    disposal: { bg: skin.TONE_SOFT.warn, ink: skin.strokeOf(skin.TONE_FILL.warn) },
    reclass: { bg: skin.TONE_SOFT.neutral, ink: skin.TONE_TYPE.neutral },
    census: { bg: skin.TONE_SOFT.neutral, ink: skin.TONE_TYPE.neutral },
    // site-scope semantics: In IS an addition there (green), Out a reduction (orange);
    // the neutral grey Transfer carries multi-site moves where direction would lie.
    transfer_in: { bg: skin.TONE_SOFT.good, ink: skin.ACCENT_INK },
    transfer_out: { bg: cc.BgTeritary, ink: skin.strokeOf(cc.Tertiary) },
    transfer: { bg: skin.TONE_SOFT.neutral, ink: skin.TONE_TYPE.neutral }
  }
  const { bg, ink } = look[kind]

  return (
    <Box
      component='span'
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        height: 26,
        px: 2.75,
        borderRadius: '999px',
        backgroundColor: bg,
        whiteSpace: 'nowrap'
      }}
    >
      <Typography component='span' sx={{ fontSize: `${skin.FS_BODY}px`, fontWeight: 600, color: ink, lineHeight: 1 }}>
        {EVENT_LABEL[kind]}
        {count != null && count > 1 && (
          <Box component='span' sx={{ ml: 1.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
            {count}
          </Box>
        )}
      </Typography>
    </Box>
  )
}


/* ── the tab ─────────────────────────────────────────────────────────────── */

const LedgerTab: React.FC<LedgerTabProps> = ({ animals }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors as Record<string, string>

  const all = useMemo(() => animals || [], [animals])
  const events = useMemo(() => deriveLedgerEvents(all), [all])

  // Duration scopes the STATEMENT only — Reconciliation is always All Time (user call).
  const [subTab, setSubTab] = useState<'ledger' | 'recon'>('ledger')
  // Time scope (user calls 2026-09-09): the presets PLUS Specific Date (one day) and
  // Date Range (from–to) — the two picker modes ride the same control.
  const [timeMode, setTimeMode] = useState<'preset' | 'day' | 'range'>('preset')
  const [preset, setPreset] = useState<LedgerPreset>('last_1y')
  const [dayPick, setDayPick] = useState<Date | null>(null)
  const [rangePick, setRangePick] = useState<[Date | null, Date | null]>([null, null])
  // Event scope (user call 2026-09-09) — multi-select dropdown, [] = all events.
  const [eventSel, setEventSel] = useState<string[]>([])
  // Site scope is MULTI-select on this tab (user call 2026-09-04); [] = all sites.
  const [siteSel, setSiteSel] = useState<string[]>([])
  const sites = useMemo(() => Array.from(new Set(all.map(a => a.site).filter(Boolean))).sort() as string[], [all])
  const multiSite = sites.length > 1

  // Reconciliation math — ALL TIME always: opening = the 0 baseline, closing = today.
  const led = useMemo(() => computeLedger(events, 'all', siteSel), [events, siteSel])
  const periodLabel = LEDGER_PRESETS.find(p => p.key === preset)!.label

  /* ── drill state = a FILTER OBJECT — rows recompute live from events ── */

  const [drill, setDrill] = useState<DrillFilter | null>(null)
  const [drillQ, setDrillQ] = useState('')
  const [drillFiltersOpen, setDrillFiltersOpen] = useState(false)
  // THE statement filter sheet (user call 2026-09-10) — one trigger for Site/Event/Duration.
  const [stmtFiltersOpen, setStmtFiltersOpen] = useState(false)

  // Entry points PRE-SELECT filters (the core ask — never "go back to change").
  // Picker modes have no preset equivalent — their drills open All Time.
  const openDrill = (partial: Partial<DrillFilter>) => {
    setDrillQ('')
    setDrill({ kinds: [], classes: [], sites: [...siteSel], preset: timeMode === 'preset' ? preset : 'all', ...partial })
  }

  const patchDrill = (patch: Partial<DrillFilter>) =>
    setDrill(d => {
      if (!d) return d
      const next = { ...d, ...patch }
      // site scope gone → direction goes with it: In/Out picks fold into neutral Transfer
      if (!next.sites.length) {
        next.kinds = Array.from(new Set(next.kinds.map(k => (isTransferKind(k) ? ('transfer' as LedgerEventKind) : k))))
      }

      return next
    })

  /** The list a filter object yields — the ONE row source for the sheet, the chips'
   *  live counts and the facet counts, so every number always matches its list. */
  const rowsFor = React.useCallback(
    (f: DrillFilter): LedgerEvent[] => {
      const scope = f.sites.length ? f.sites : null
      if (f.stock) {
        const rows = stockRows(events, f.preset, scope, f.stock)

        return f.classes.length ? rows.filter(r => f.classes.includes(r.cls)) : rows
      }
      const start = presetStart(f.preset, new Date())

      return resolveEvents(events, scope)
        .filter(r => {
          if (start && r.date < start) return false
          // Transfers show at EVERY scope (user call 2026-09-05 — the ledger has
          // everything); neutral ones are just delta-0 rows.
          if (f.kinds.length && !f.kinds.includes(r.kind)) return false
          if (
            f.classes.length &&
            !(f.classes.includes(r.cls) || (r.kind === 'reclass' && r.fromCls && f.classes.includes(r.fromCls)))
          ) {
            return false
          }
          if (f.day && !sameDay(r.date, f.day)) return false

          return true
        })
        .sort((a, b) => b.date.getTime() - a.date.getTime())
    },
    [events]
  )

  // Reconciliation entries open ALL-TIME drills (their numbers are all-time — the
  // list must match); a statement row pins its DAY as a chip, so no duration rides.
  const kindDrill = (kind: LedgerEventKind, cls?: LedgerClass) =>
    openDrill({ kinds: [kind], classes: cls ? [cls] : [], preset: 'all' })
  const stockDrill = (boundary: 'opening' | 'closing', cls?: LedgerClass) =>
    openDrill({ stock: boundary, classes: cls ? [cls] : [], preset: 'all' })
  // A transaction row drills to its records: the kind + that day pinned as chips.
  const rowDrill = (r: TransactionRow) => openDrill({ kinds: [r.kind], day: r.date, preset: 'all' })

  /* ── the statement window: presets PLUS Specific Date (one day) and Date Range ── */

  const TIME_DAY = 'Specific Date'
  const TIME_RANGE = 'Date Range'

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)

  // The statement's time window from the mode: preset start / one day / from–to.
  // An unpicked day/range = open window (everything) until the picker lands.
  const txWindow = useMemo((): { from: Date | null; to: Date | null } => {
    if (timeMode === 'day') return dayPick ? { from: startOfDay(dayPick), to: endOfDay(dayPick) } : { from: null, to: null }
    if (timeMode === 'range') return { from: rangePick[0] ? startOfDay(rangePick[0]) : null, to: rangePick[1] ? endOfDay(rangePick[1]) : null }

    return { from: presetStart(preset, new Date()), to: null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeMode, preset, dayPick, rangePick])

  const txAll = useMemo(
    () => transactionRows(events, txWindow.from, txWindow.to, siteSel.length ? siteSel : null),
    [events, txWindow, siteSel]
  )

  const txFiltered = useMemo(
    () => (eventSel.length ? txAll.filter(r => eventSel.includes(EVENT_LABEL[r.kind])) : txAll),
    [txAll, eventSel]
  )
  const txData = useMemo(() => txFiltered.map(r => ({ ...r, dateMs: r.date.getTime() })), [txFiltered])
  const stmt = useSortableTable(txData, { field: 'dateMs', sort: 'desc' }, 20)

  /* ── controls (Mobile V1): Duration = the Period drop chip in the control row (a
     DropChip over the kit OptionSheet — presets + Specific Date / Date Range opening an
     inline calendar under their row); Event + Site stay in the ONE filter sheet behind
     the filter square, applied picks counted on its badge (no chip row). ── */

  const DUR_DAY = 'day'
  const DUR_RANGE = 'range'
  const durValue = timeMode === 'day' ? DUR_DAY : timeMode === 'range' ? DUR_RANGE : preset
  const [periodOpen, setPeriodOpen] = useState(false)

  const windowFor = (dur: string): { from: Date | null; to: Date | null } => {
    if (dur === DUR_DAY) return dayPick ? { from: startOfDay(dayPick), to: endOfDay(dayPick) } : { from: null, to: null }
    if (dur === DUR_RANGE)
      return { from: rangePick[0] ? startOfDay(rangePick[0]) : null, to: rangePick[1] ? endOfDay(rangePick[1]) : null }

    return { from: presetStart(dur as LedgerPreset, new Date()), to: null }
  }

  const txFor = (dur: string, siteScope: string[]) => {
    const w = windowFor(dur)

    return transactionRows(events, w.from, w.to, siteScope.length ? siteScope : null)
  }

  // Facet counts follow the drill rule: each option's figure = the list you'd get
  // picking JUST it, the other filters staying applied (live via resolveSections).
  const STMT_KIND_ORDER: LedgerEventKind[] = ['birth', 'acquisition', 'census', 'transfer', 'transfer_in', 'transfer_out', 'death', 'disposal']
  const evOnlyFor = (evPick: string[]) => (rows: TransactionRow[]) =>
    evPick.length ? rows.filter(r => evPick.includes(EVENT_LABEL[r.kind])) : rows

  const stmtSectionsFor = (draft: Record<string, string[]>): FilterSheetSection[] => {
    const sitePick = draft.site || []
    const evOnly = evOnlyFor(draft.event || [])
    const base = txFor(durValue, sitePick)
    const kindCounts = new Map<LedgerEventKind, number>()
    base.forEach(r => kindCounts.set(r.kind, (kindCounts.get(r.kind) || 0) + 1))
    const siteSection: FilterSheetSection[] = multiSite
      ? [{ key: 'site', label: 'Site', options: sites.map(s => ({ value: s, label: s, count: evOnly(txFor(durValue, [s])).length })) }]
      : []

    // Reconciliation is all-time and event-free — only the Site scope touches it.
    if (subTab === 'recon') return siteSection

    return [
      {
        key: 'event',
        label: 'Event',
        options: STMT_KIND_ORDER.filter(k => kindCounts.has(k)).map(k => ({
          value: EVENT_LABEL[k],
          label: EVENT_LABEL[k],
          count: kindCounts.get(k)!
        }))
      },
      ...siteSection
    ]
  }

  const applyStmtFilters = (sel: Record<string, string[]>) => {
    const siteNext = sel.site || []
    setSiteSel(siteNext)
    if (subTab === 'recon') return
    // site scope gone → direction goes with it (the drill's folding rule)
    const evNext = Array.from(
      new Set(
        (sel.event || []).map(l =>
          !siteNext.length && (l === EVENT_LABEL.transfer_in || l === EVENT_LABEL.transfer_out) ? EVENT_LABEL.transfer : l
        )
      )
    )
    setEventSel(evNext)
  }

  const stmtSelected = { event: eventSel, site: siteSel }
  const durDefault = timeMode === 'preset' && preset === 'last_1y'
  const stmtFilterCount = (subTab === 'ledger' ? eventSel.length : 0) + siteSel.length

  const durChipLabel =
    timeMode === 'day'
      ? dayPick
        ? ddMMMyyyy(dayPick)
        : TIME_DAY
      : timeMode === 'range'
      ? rangePick[0] && rangePick[1]
        ? `${ddMMMyyyy(rangePick[0])} – ${ddMMMyyyy(rangePick[1])}`
        : TIME_RANGE
      : periodLabel

  const pickDuration = (dur: string) => {
    if (dur === DUR_DAY) setTimeMode('day')
    else if (dur === DUR_RANGE) setTimeMode('range')
    else {
      setTimeMode('preset')
      setPreset((dur as LedgerPreset) || 'last_1y')
    }
  }

  const evOnlyNow = evOnlyFor(eventSel)
  const countNote = (dur: string) => {
    const n = evOnlyNow(txFor(dur, siteSel)).length

    return `${n.toLocaleString()} ${n === 1 ? 'entry' : 'entries'}`
  }

  // Inline calendars for the two picker rows (live picks — the PeriodDropChip rule).
  const dayFields = () => (
    <DatePickerWrapper sx={{ display: 'flex', justifyContent: 'center', '& .react-datepicker': { fontFamily: 'inherit' } }}>
      <DatePicker inline selected={dayPick} maxDate={new Date()} onChange={(d: Date | null) => setDayPick(d)} />
    </DatePickerWrapper>
  )
  const rangeFields = () => (
    <DatePickerWrapper sx={{ display: 'flex', justifyContent: 'center', '& .react-datepicker': { fontFamily: 'inherit' } }}>
      <DatePicker
        inline
        selectsRange
        startDate={rangePick[0]}
        endDate={rangePick[1]}
        selected={rangePick[0]}
        maxDate={new Date()}
        onChange={(dates: [Date | null, Date | null]) => setRangePick(dates)}
      />
    </DatePickerWrapper>
  )

  const periodChip = (
    <>
      <DropChip label={durChipLabel} set={!durDefault} onClick={() => setPeriodOpen(true)} fill ariaLabel='Duration' />
      <OptionSheet
        open={periodOpen}
        onClose={() => setPeriodOpen(false)}
        title='Duration'
        options={[
          ...LEDGER_PRESETS.map(p => ({ value: p.key as string, label: p.label, note: countNote(p.key) })),
          { value: DUR_DAY, label: TIME_DAY, more: { render: dayFields } },
          { value: DUR_RANGE, label: TIME_RANGE, more: { render: rangeFields } }
        ]}
        value={durValue}
        onChange={pickDuration}
      />
    </>
  )

  // Transfer context (from → to), acquisition source, disposal destination — the quiet
  // line under the chip; rows without context stay chip + date.
  const descOf = (r: TransactionRow): string | null =>
    isTransferKind(r.kind) && r.fromSite && r.toSite
      ? `${r.fromSite} → ${r.toSite}`
      : r.source
      ? `From: ${r.source}`
      : r.dest
      ? `To: ${r.dest}`
      : null

  // The figure carries the direction: + green (in), − coral (out), plain grey (a transfer
  // between sites in scope, where a direction would lie) — the old Direction column.
  const DIR_INK: Record<TransactionRow['direction'], string> = {
    in: skin.LIST_GREEN,
    out: skin.strokeOf(cc.Tertiary),
    neutral: skin.TONE_TYPE.neutral
  }
  const dirFigure = (r: TransactionRow) =>
    r.direction === 'in' ? signed(r.count) : r.direction === 'out' ? signed(-r.count) : r.count.toLocaleString()

  if (!all.length) return <CardList empty='No animals recorded for this species' />

  /* ── reconciliation (all time always) — the gender-wise grid as cards ── */

  interface ReconRow {
    id: string
    label: string
    anchor?: boolean
    boundary?: 'opening' | 'closing'
    kind?: LedgerEventKind
    byClass: ClassCounts
    total: number
  }

  const openingRow: ReconRow = { id: 'opening', label: 'Opening Stock', anchor: true, boundary: 'opening', byClass: led.opening, total: led.openingTotal }
  const closingRow: ReconRow = { id: 'closing', label: 'Closing Stock', anchor: true, boundary: 'closing', byClass: led.closing, total: led.closingTotal }
  const flowRows: ReconRow[] = [
    ...led.addRows.map(r => ({ id: `add-${r.kind}`, label: EVENT_LABEL[r.kind], kind: r.kind, byClass: r.byClass, total: r.total })),
    ...led.cutRows.map(r => ({ id: `cut-${r.kind}`, label: EVENT_LABEL[r.kind], kind: r.kind, byClass: r.byClass, total: r.total }))
  ]

  // Colour = the KIND of number (unchanged rule): green addition · coral reduction ·
  // grey stock baseline · navy = the Closing verdict.
  const toneInk = (v: number) => (v >= 0 ? skin.LIST_GREEN : skin.strokeOf(cc.Tertiary))

  const classCells = (row: ReconRow): SplitCell[] =>
    LEDGER_CLASSES.map(c => {
      const v = row.byClass[c]
      if (row.anchor) {
        return {
          key: c,
          label: CLASS_SHORT[c],
          value: v > 0 ? v : 0,
          color: row.boundary === 'closing' ? skin.CARD_ID_INK : skin.TONE_TYPE.neutral,
          onClick: () => stockDrill(row.boundary!, c)
        }
      }

      return { key: c, label: CLASS_SHORT[c], value: v === 0 ? 0 : signed(v), color: toneInk(v), onClick: () => kindDrill(row.kind!, c) }
    })

  const reconCard = (row: ReconRow) => {
    const closing = row.boundary === 'closing'
    // Reclass only moves animals between classes — its total is a silence, never a figure.
    const totalLive = row.anchor ? row.total > 0 : row.total !== 0 && row.kind !== 'reclass'
    const figure = !totalLive ? '—' : row.anchor ? row.total.toLocaleString() : signed(row.total)
    const figureColor = !totalLive ? skin.DASH_INK : closing ? skin.CARD_ID_INK : row.anchor ? skin.TONE_TYPE.neutral : toneInk(row.total)
    // Opening is the all-time 0 baseline — nothing behind it to list.
    const open = closing ? () => stockDrill('closing') : row.kind ? () => kindDrill(row.kind!) : undefined

    return (
      <FigureCard
        key={row.id}
        title={row.label}
        figure={figure}
        figureColor={figureColor}
        onClick={open}
        details={<SplitCells cells={classCells(row)} />}
        // the Closing verdict keeps its teal panel (now the whole card): theme antzInfoLight
        // (#AFEFEB @ 30%) laid over the card's white — the same flattened tint, no hex here
        sx={
          closing
            ? {
                backgroundColor: 'common.white',
                backgroundImage: (t: any) => `linear-gradient(${t.palette.customColors.antzInfoLight}, ${t.palette.customColors.antzInfoLight})`
              }
            : undefined
        }
      />
    )
  }

  /* ── drill sheet — rows, chips, facets ── */

  const drillBase = drill ? rowsFor(drill) : []
  const needle = drillQ.trim().toLowerCase()
  const drillRows = needle ? drillBase.filter(r => `${r.name || ''} ${r.aid}`.toLowerCase().includes(needle)) : drillBase

  const drillGroups: { label: string; rows: LedgerEvent[] }[] = []
  drillRows.forEach(r => {
    const label = monthYearLabel(r.date)
    const last = drillGroups[drillGroups.length - 1]
    if (last && last.label === label) last.rows.push(r)
    else drillGroups.push({ label, rows: [r] })
  })
  const drillMultiSite = new Set(drillRows.map(r => r.site).filter(Boolean)).size > 1
  const neutralTransfers = (drill?.sites.length ?? 0) > 1

  const drillChips = !drill
    ? []
    : [
        ...(drill.stock
          ? [{ key: 'stock', label: drill.stock === 'opening' ? 'Opening Stock' : 'Closing Stock', onClear: () => patchDrill({ stock: undefined }) }]
          : []),
        ...(drill.day ? [{ key: 'day', label: ddMMMyyyy(drill.day), onClear: () => patchDrill({ day: undefined }) }] : []),
        ...drill.kinds.map(k => ({ key: `kind:${k}`, label: EVENT_LABEL[k], onClear: () => patchDrill({ kinds: drill.kinds.filter(x => x !== k) }) })),
        ...drill.classes.map(c => ({ key: `cls:${c}`, label: CLASS_LABEL[c], onClear: () => patchDrill({ classes: drill.classes.filter(x => x !== c) }) })),
        ...drill.sites.map(s => ({ key: `site:${s}`, label: s, onClear: () => patchDrill({ sites: drill.sites.filter(x => x !== s) }) })),
        ...(drill.preset !== 'all'
          ? [{ key: 'preset', label: LEDGER_PRESETS.find(p => p.key === drill.preset)!.label, onClear: () => patchDrill({ preset: 'all' }) }]
          : [])
      ]

  // All facets live-counted: each option's figure = the list you'd get picking JUST it
  // (other sections stay applied). Stock mode omits the Event facet (membership, not
  // events). Takes ANY filter — the sheet resolves against its staged DRAFT, so Transfer
  // In/Out appear the moment a Site is staged, before Apply (user-caught 2026-09-04).
  const sectionsFor = (f: DrillFilter): FilterSheetSection[] => [
    ...(!f.stock
      ? [
          {
            key: 'event',
            label: 'Event',
            // Site scope = directional options; All Sites = the one neutral Transfer.
            options: [...EVENT_FACET_BASE, ...((f.sites.length ? ['transfer_in', 'transfer_out'] : ['transfer']) as LedgerEventKind[])].map(k => ({
              value: k,
              label: EVENT_LABEL[k],
              count: rowsFor({ ...f, kinds: [k] }).length
            }))
          }
        ]
      : []),
    {
      key: 'sex',
      label: 'Sex',
      options: LEDGER_CLASSES.map(c => ({ value: c, label: CLASS_LABEL[c], count: rowsFor({ ...f, classes: [c] }).length }))
    },
    ...(multiSite
      ? [{ key: 'site', label: 'Site', options: sites.map(s => ({ value: s, label: s, count: rowsFor({ ...f, sites: [s] }).length })) }]
      : []),
    {
      key: 'duration',
      label: 'Duration',
      single: true,
      options: LEDGER_PRESETS.map(p => ({ value: p.key, label: p.label, count: rowsFor({ ...f, preset: p.key }).length }))
    }
  ]

  // The sheet's staged draft, read back as a filter object (mirror of applyDrillFilters).
  const draftToFilter = (draft: Record<string, string[]>): DrillFilter => {
    const dur = draft.duration || []

    return {
      ...(drill as DrillFilter),
      kinds: drill?.stock ? [] : ((draft.event || []) as LedgerEventKind[]),
      classes: (draft.sex || []) as LedgerClass[],
      sites: draft.site || [],
      preset: (dur.length ? dur[dur.length - 1] : 'all') as LedgerPreset
    }
  }

  const facetSections: FilterSheetSection[] = drill ? sectionsFor(drill) : []

  const applyDrillFilters = (sel: Record<string, string[]>) => {
    const dur = sel.duration || []
    patchDrill({
      kinds: drill?.stock ? [] : ((sel.event || []) as LedgerEventKind[]),
      classes: (sel.sex || []) as LedgerClass[],
      sites: sel.site || [],
      preset: (dur.length ? dur[dur.length - 1] : 'all') as LedgerPreset
    })
  }

  const drillFilterCount = drill ? drill.kinds.length + drill.classes.length + drill.sites.length : 0

  /* ── the two views: Ledger (the statement) | Reconciliation — underline tabs in the
     ONE white header card; its control row under them ── */

  const viewTabs = (
    <TabRail
      tabs={[
        { key: 'ledger' as const, label: 'Ledger', count: stmt.total },
        { key: 'recon' as const, label: 'Reconciliation' }
      ]}
      value={subTab}
      onChange={setSubTab}
      equal
    />
  )

  const stmtControls =
    subTab === 'ledger' ? (
      <ChipControls onFilter={() => setStmtFiltersOpen(true)} filterCount={stmtFilterCount}>
        {periodChip}
      </ChipControls>
    ) : multiSite ? (
      <ChipControls onFilter={() => setStmtFiltersOpen(true)} filterCount={stmtFilterCount} />
    ) : null

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px`, minWidth: 0 }}>
      <ListHeaderCard tabs={viewTabs}>{stmtControls}</ListHeaderCard>

      {subTab === 'ledger' ? (
        <>
          {/* the bank statement — ONE card per transaction: event chip + date (+ its
              context line), the animals figure signed and toned by direction */}
          <CardList empty='No entries in this period'>
            {stmt.rows.map(r => {
              const row = r as unknown as TransactionRow

              return (
                <FigureCard
                  key={row.id}
                  head={<EventChip kind={row.kind} />}
                  lines={[`${ddMMMyyyy(row.date)} · ${hhmm(row.date)}`, descOf(row)]}
                  figure={dirFigure(row)}
                  figureColor={DIR_INK[row.direction]}
                  onClick={() => rowDrill(row)}
                />
              )
            })}
          </CardList>
          <CardPager total={stmt.total} paginationModel={stmt.paginationModel} onChange={stmt.setPaginationModel} />
        </>
      ) : (
        // Phone: the answer first — Closing Stock (the verdict) leads, then the working
        // that reaches it: Opening → additions → reductions.
        <CardList>
          {reconCard(closingRow)}
          {reconCard(openingRow)}
          {flowRows.map(reconCard)}
        </CardList>
      )}

      {/* THE list surface — one DrillSheet, generic title (the tapped context is an
          EDITABLE filter, so a specific title would lie — the chips carry the query).
          WHITE body; search, chips and rows share ONE horizontal inset (SHEET_PX). */}
      <DrillSheet
        open={!!drill}
        onClose={() => setDrill(null)}
        eyebrow={drill ? `${drillRows.length.toLocaleString()} ${drillRows.length === 1 ? 'record' : 'records'}` : undefined}
        title='Ledger Records'
        action={
          drill ? (
            <IconSquare
              icon='mage:filter'
              onClick={() => setDrillFiltersOpen(true)}
              ariaLabel={drillFilterCount > 0 ? `Filters, ${drillFilterCount} applied` : 'Filters'}
              badge={drillFilterCount}
            />
          ) : undefined
        }
        size='lg'
        ground={false}
        bodySx={{ px: 0 }}
      >
        <SheetSearch value={drillQ} onChange={setDrillQ} placeholder='Search animals…' />
        {drillChips.length > 0 && (
          <Box sx={{ px: SHEET_PX, pt: `${skin.CARD_PAD}px`, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {drillChips.map(c => (
              <FilterChip key={c.key} label={c.label} onClear={c.onClear} />
            ))}
          </Box>
        )}
        {drillGroups.length === 0 && (
          <Typography sx={{ py: 6, textAlign: 'center', ...skin.bodySx, color: skin.FAINT }}>No records.</Typography>
        )}
        {drillGroups.map(g => (
          <Box key={g.label} sx={{ px: SHEET_PX }}>
            <Typography
              sx={{
                pt: `${skin.BAR_PAD}px`,
                pb: '4px',
                ...skin.subSx,
                fontWeight: 700,
                letterSpacing: skin.TRACK_CAPS,
                textTransform: 'uppercase'
              }}
            >
              {g.label} · {g.rows.length}
            </Typography>
            {g.rows.map((r, i) => {
              const tKind = isTransferKind(r.kind)

              return (
                <AnimalCardRow
                  key={r.id}
                  aid={r.aid}
                  identifiers={r.chip || r.ring ? idsOf(r) : undefined}
                  enclosure={r.enclosure}
                  site={drillMultiSite ? r.site : undefined}
                  tag={tagOf(r)}
                  name={r.name && r.name !== r.aid ? r.name : undefined}
                  trailing={<EventChip kind={tKind && neutralTransfers ? 'transfer' : r.kind} />}
                  meta={
                    // stacked RowMetaText lines — ONE item per line (card hard rule):
                    // date, then the transfer's From:/To: (single site = one directional
                    // line; multi-site = both, the neutral chip doesn't say the direction)
                    <>
                      <RowMetaText>{ddMMMyyyy(r.date)}</RowMetaText>
                      {tKind && (r.kind !== 'transfer_out' || neutralTransfers) && r.fromSite && (
                        <RowMetaText>From: {r.fromSite}</RowMetaText>
                      )}
                      {tKind && (r.kind !== 'transfer_in' || neutralTransfers) && r.toSite && (
                        <RowMetaText>To: {r.toSite}</RowMetaText>
                      )}
                    </>
                  }
                  last={i === g.rows.length - 1}
                />
              )
            })}
          </Box>
        ))}
      </DrillSheet>

      {/* the drill's editable filters — the standard sheet, facets pre-selected from
          the tap (page + 2 sheets cap: this is sheet #2, it stacks over the drill) */}
      <SpeciesFilterSheet
        open={drillFiltersOpen}
        onClose={() => setDrillFiltersOpen(false)}
        title='Filters'
        sections={facetSections}
        resolveSections={draft => (drill ? sectionsFor(draftToFilter(draft)) : [])}
        selected={drill ? { event: drill.kinds, sex: drill.classes, site: drill.sites, duration: [drill.preset] } : {}}
        onApply={applyDrillFilters}
      />

      {/* the statement's ONE filter surface — Event + Site (Duration rides the chip) */}
      <SpeciesFilterSheet
        open={stmtFiltersOpen}
        onClose={() => setStmtFiltersOpen(false)}
        title='Filters'
        sections={stmtSectionsFor(stmtSelected)}
        resolveSections={stmtSectionsFor}
        selected={stmtSelected}
        onApply={applyStmtFilters}
      />
    </Box>
  )
}

export default LedgerTab
