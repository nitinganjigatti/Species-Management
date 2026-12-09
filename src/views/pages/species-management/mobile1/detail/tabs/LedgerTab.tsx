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

import React, { forwardRef, useMemo, useState } from 'react'
import { Box, TextField, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import type { GridColDef } from '@mui/x-data-grid'
import DatePicker from 'react-datepicker'
import DatePickerWrapper from 'src/@core/styles/libs/react-datepicker'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import type { AnimalRecord } from 'src/types/species-management/detail'
import {
  AnimalCardRow,
  CellText,
  DetailTable,
  DrillSheet,
  EmptyState,
  FilterChip,
  RowMetaText,
  SectionCard,
  SHEET_PX,
  SheetSearch,
  UnderlineTabs,
  synthAnimalIdentity
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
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
      <Typography component='span' sx={{ fontSize: '14px', fontWeight: 600, color: ink, lineHeight: 1 }}>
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

/* ── reconciliation count pill — tappable, 8px radius (user calls 2026-09-03) ── */

/* Chip color carries the KIND of number: green = addition · orange = reduction ·
 * grey = stock baseline (Opening). The ONE exception is the VERDICT treatment
 * (user direction 2026-09-04): Closing Stock wears SOLID slate-navy chips with white
 * figures on a light navy row wash — navy is the system's identity/verdict ink, the
 * only strong hue with no add/reduce meaning, so the row shouts without lying. */
const CountPill: React.FC<{
  value: number
  tone: 'pos' | 'neg' | 'grey' | 'navy'
  onClick?: () => void
}> = ({ value, tone, onClick }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors as Record<string, string>
  if (value === 0 && tone !== 'grey' && tone !== 'navy') {
    return (
      <Typography component='span' sx={{ fontSize: '15px', color: skin.DASH_INK }}>
        —
      </Typography>
    )
  }
  const look =
    tone === 'pos'
      ? { bg: skin.TONE_SOFT.good, ink: skin.LIST_GREEN }
      : tone === 'neg'
      ? { bg: cc.BgTeritary, ink: skin.strokeOf(cc.Tertiary) }
      : tone === 'navy'
      ? { bg: skin.TAB_PILL, ink: '#ffffff' }
      : { bg: skin.TONE_SOFT.neutral, ink: skin.TONE_TYPE.neutral }

  return (
    <Box
      component='span'
      onClick={
        onClick
          ? e => {
              e.stopPropagation()
              onClick()
            }
          : undefined
      }
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        // ONE fixed chip width (user call 2026-09-04) — columns read as aligned blocks
        // instead of ragged pills; 64px seats the widest figure ("+121") comfortably.
        width: 64,
        py: 1.25,
        borderRadius: '8px',
        backgroundColor: look.bg,
        fontSize: '15px',
        fontWeight: tone === 'grey' || tone === 'navy' ? 700 : 600,
        fontVariantNumeric: 'tabular-nums',
        color: look.ink,
        lineHeight: 1.2,
        ...(onClick && {
          cursor: 'pointer',
          transition: `box-shadow ${skin.DUR_FAST} ${skin.EASE}, transform ${skin.DUR_FAST} ${skin.EASE}`,
          '&:hover': { boxShadow: `inset 0 0 0 1.5px ${look.ink}` },
          '&:active': { transform: 'scale(0.95)' }
        })
      }}
    >
      {tone === 'grey' ? value.toLocaleString() : signed(value)}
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

  /* ── controls (the Population/Housing header grammar) ── */

  const TIME_DAY = 'Specific Date'
  const TIME_RANGE = 'Date Range'

  // Pill-shaped picker input (the DashboardDateRange custom-input pattern).
  const PickerInput = forwardRef((props: any, ref) => (
    <TextField
      size='small'
      inputRef={ref}
      {...props}
      placeholder={props.rangeMode ? 'Pick dates…' : 'Pick a date…'}
      sx={{
        width: props.rangeMode ? 210 : 150,
        '& .MuiInputBase-root': { height: skin.CONTROL_H, borderRadius: '999px', backgroundColor: '#ffffff', fontSize: '15px' },
        '& .MuiOutlinedInput-notchedOutline': { borderColor: skin.DROPDOWN_BORDER }
      }}
    />
  ))
  PickerInput.displayName = 'PickerInput'

  // The date pickers surface only once Specific Date / Date Range is picked in the sheet.
  const pickerCtl = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      {timeMode === 'day' && (
        <DatePickerWrapper>
          <DatePicker
            selected={dayPick}
            maxDate={new Date()}
            onChange={(d: Date | null) => setDayPick(d)}
            dateFormat='dd MMM yyyy'
            customInput={<PickerInput />}
          />
        </DatePickerWrapper>
      )}
      {timeMode === 'range' && (
        <DatePickerWrapper>
          <DatePicker
            selectsRange
            startDate={rangePick[0]}
            endDate={rangePick[1]}
            selected={rangePick[0]}
            maxDate={new Date()}
            shouldCloseOnSelect={false}
            onChange={(dates: [Date | null, Date | null]) => setRangePick(dates)}
            dateFormat='dd MMM yyyy'
            customInput={<PickerInput rangeMode />}
          />
        </DatePickerWrapper>
      )}
    </Box>
  )

  /* ── the bank statement — TRANSACTION rows (user feedback 2026-09-09) ── */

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

  /* ── THE one statement filter (user call 2026-09-10): the three dropdowns collapsed
     into one Filters trigger → standard SpeciesFilterSheet (Population anatomy) ── */

  const DUR_DAY = 'day'
  const DUR_RANGE = 'range'
  const durValue = timeMode === 'day' ? DUR_DAY : timeMode === 'range' ? DUR_RANGE : preset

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
  // picking JUST it, the other sections staying applied (live via resolveSections).
  const STMT_KIND_ORDER: LedgerEventKind[] = ['birth', 'acquisition', 'census', 'transfer', 'transfer_in', 'transfer_out', 'death', 'disposal']
  const stmtSectionsFor = (draft: Record<string, string[]>): FilterSheetSection[] => {
    const dur = (draft.duration || [])[0] || 'last_1y'
    const sitePick = draft.site || []
    const evPick = draft.event || []
    const evOnly = (rows: TransactionRow[]) => (evPick.length ? rows.filter(r => evPick.includes(EVENT_LABEL[r.kind])) : rows)
    const base = txFor(dur, sitePick)
    const kindCounts = new Map<LedgerEventKind, number>()
    base.forEach(r => kindCounts.set(r.kind, (kindCounts.get(r.kind) || 0) + 1))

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
      ...(multiSite
        ? [{ key: 'site', label: 'Site', options: sites.map(s => ({ value: s, label: s, count: evOnly(txFor(dur, [s])).length })) }]
        : []),
      {
        key: 'duration',
        label: 'Duration',
        single: true,
        options: [
          ...LEDGER_PRESETS.map(p => ({ value: p.key as string, label: p.label, count: evOnly(txFor(p.key, sitePick)).length })),
          { value: DUR_DAY, label: TIME_DAY, count: evOnly(txFor(DUR_DAY, sitePick)).length },
          { value: DUR_RANGE, label: TIME_RANGE, count: evOnly(txFor(DUR_RANGE, sitePick)).length }
        ]
      }
    ]
  }

  const applyStmtFilters = (sel: Record<string, string[]>) => {
    const siteNext = sel.site || []
    // site scope gone → direction goes with it (the drill's folding rule)
    const evNext = Array.from(
      new Set(
        (sel.event || []).map(l =>
          !siteNext.length && (l === EVENT_LABEL.transfer_in || l === EVENT_LABEL.transfer_out) ? EVENT_LABEL.transfer : l
        )
      )
    )
    setSiteSel(siteNext)
    setEventSel(evNext)
    const dur = (sel.duration || [])[0]
    if (dur === DUR_DAY) setTimeMode('day')
    else if (dur === DUR_RANGE) setTimeMode('range')
    else {
      setTimeMode('preset')
      setPreset((dur as LedgerPreset) || 'last_1y')
    }
  }

  const stmtSelected = { event: eventSel, site: siteSel, duration: [durValue] }
  const durDefault = timeMode === 'preset' && preset === 'last_1y'
  const stmtFilterCount = eventSel.length + siteSel.length + (durDefault ? 0 : 1)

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

  const clearDuration = () => {
    setTimeMode('preset')
    setPreset('last_1y')
    setDayPick(null)
    setRangePick([null, null])
  }

  // Applied picks ride as the standard FilterChips. Site scopes BOTH sub-tabs; Event and
  // Duration scope the statement only, so their chips ride the Ledger sub-tab alone.
  const stmtChips = [
    ...(subTab === 'ledger'
      ? eventSel.map(l => ({ key: `ev:${l}`, label: l, onClear: () => setEventSel(prev => prev.filter(x => x !== l)) }))
      : []),
    ...siteSel.map(s => ({ key: `site:${s}`, label: s, onClear: () => setSiteSel(prev => prev.filter(x => x !== s)) })),
    ...(subTab === 'ledger' && !durDefault ? [{ key: 'dur', label: durChipLabel, onClear: clearDuration }] : [])
  ]

  // The Filters pill trigger with count badge (Population's exact anatomy).
  const stmtFiltersBtn = (
    <Box
      onClick={() => setStmtFiltersOpen(true)}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.5,
        px: 3.5,
        height: 44,
        flexShrink: 0,
        borderRadius: '999px',
        bgcolor: '#ffffff',
        border: `1px solid ${skin.HAIR}`,
        cursor: 'pointer',
        userSelect: 'none',
        ...skin.cardPressSx,
        '&:hover': { bgcolor: skin.ROW_HOVER }
      }}
    >
      <Icon icon='mage:filter' fontSize='1.25rem' color={skin.INK2} />
      <Typography sx={{ fontSize: '15px', fontWeight: 500, color: skin.INK2, whiteSpace: 'nowrap' }}>Filters</Typography>
      {stmtFilterCount > 0 && (
        <Box
          sx={{
            minWidth: 20,
            height: 20,
            px: 1,
            borderRadius: '999px',
            display: 'grid',
            placeItems: 'center',
            fontSize: '14px',
            fontWeight: 700,
            bgcolor: skin.ACCENT_FILL,
            color: '#ffffff'
          }}
        >
          {stmtFilterCount}
        </Box>
      )}
    </Box>
  )

  // Transfer context (from → to), acquisition source, disposal destination — the quiet
  // description line under the chip; rows without context stay chip-only.
  const descOf = (r: TransactionRow): string | null =>
    isTransferKind(r.kind) && r.fromSite && r.toSite
      ? `${r.fromSite} → ${r.toSite}`
      : r.source
      ? `From: ${r.source}`
      : r.dest
      ? `To: ${r.dest}`
      : null

  const DIR_LOOK: Record<TransactionRow['direction'], { label: string; color: string }> = {
    in: { label: 'In', color: skin.LIST_GREEN },
    out: { label: 'Out', color: skin.strokeOf(cc.Tertiary) },
    neutral: { label: 'Transfer', color: skin.TONE_TYPE.neutral }
  }

  const stmtColumns: GridColDef[] = useMemo(
    () => [
      {
        minWidth: 210,
        field: 'dateMs',
        headerName: 'Date & Time',
        renderCell: (p: any) => {
          const r = p.row as TransactionRow

          return (
            <CellText weight={600}>
              {ddMMMyyyy(r.date)}
              <Box component='span' sx={{ ml: 1.5, fontWeight: 400, color: skin.FAINT }}>
                {hhmm(r.date)}
              </Box>
            </CellText>
          )
        }
      },
      {
        // ONE row per transaction: the chip names the event, the quiet line under it
        // carries its context (transfer from→to, acquisition source, disposal
        // destination) — only when there is one (user call 2026-09-09).
        flex: 1,
        minWidth: 280,
        field: 'kind',
        headerName: 'Event',
        sortable: false,
        renderCell: (p: any) => {
          const r = p.row as TransactionRow
          const desc = descOf(r)

          return (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1, minWidth: 0 }}>
              <EventChip kind={r.kind} />
              {desc && (
                <Typography
                  sx={{ fontSize: '14px', color: skin.FAINT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}
                >
                  {desc}
                </Typography>
              )}
            </Box>
          )
        }
      },
      {
        minWidth: 130,
        field: 'direction',
        headerName: 'Direction',
        sortable: false,
        renderCell: (p: any) => {
          const d = DIR_LOOK[(p.row as TransactionRow).direction]

          return (
            <CellText weight={600} color={d.color}>
              {d.label}
            </CellText>
          )
        }
      },
      {
        minWidth: 110,
        field: 'count',
        headerName: 'Animals',
        sortable: false,
        align: 'right',
        headerAlign: 'right',
        renderCell: (p: any) => <CellText weight={600}>{(p.row as TransactionRow).count.toLocaleString()}</CellText>
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cc]
  )

  if (!all.length) {
    return (
      <SectionCard title='Ledger'>
        <EmptyState message='No animals recorded for this species' />
      </SectionCard>
    )
  }

  /* ── reconciliation — THE standard DetailTable (all-time always) ── */

  interface ReconRow {
    id: string
    label: string
    anchor?: boolean
    boundary?: 'opening' | 'closing'
    kind?: LedgerEventKind
    byClass: ClassCounts
    total: number
  }

  const reconRows: ReconRow[] = [
    { id: 'opening', label: 'Opening Stock', anchor: true, boundary: 'opening', byClass: led.opening, total: led.openingTotal },
    ...led.addRows.map(r => ({ id: `add-${r.kind}`, label: EVENT_LABEL[r.kind], kind: r.kind, byClass: r.byClass, total: r.total })),
    ...led.cutRows.map(r => ({ id: `cut-${r.kind}`, label: EVENT_LABEL[r.kind], kind: r.kind, byClass: r.byClass, total: r.total })),
    { id: 'closing', label: 'Closing Stock', anchor: true, boundary: 'closing', byClass: led.closing, total: led.closingTotal }
  ]

  // The row sitting directly above the Closing verdict panel — its bottom hairline is
  // the "rule above the panel", so it goes; with a site scope that row is Transfer Out.
  const lastCutId = siteSel.length ? 'cut-transfer_out' : 'cut-disposal'

  const dashSpan = (
    <Typography component='span' sx={{ fontSize: '15px', color: skin.DASH_INK }}>
      —
    </Typography>
  )

  const reconPill = (row: ReconRow, cls?: LedgerClass) => {
    const v = cls ? row.byClass[cls] : row.total
    if (row.anchor) {
      // Opening = the all-time 0 baseline (renders as dashes) · Closing = navy verdict.
      return v > 0 ? (
        <CountPill value={v} tone={row.boundary === 'closing' ? 'navy' : 'grey'} onClick={() => stockDrill(row.boundary!, cls)} />
      ) : (
        dashSpan
      )
    }
    if (v === 0 || (!cls && row.kind === 'reclass')) return dashSpan

    return <CountPill value={v} tone={v >= 0 ? 'pos' : 'neg'} onClick={() => kindDrill(row.kind!, cls)} />
  }

  const reconColumns: GridColDef[] = [
    {
      flex: 1,
      minWidth: 200,
      field: 'label',
      headerName: 'Event',
      sortable: false,
      renderCell: (p: any) => <CellText weight={(p.row as ReconRow).anchor ? 700 : 500}>{(p.row as ReconRow).label}</CellText>
    },
    ...LEDGER_CLASSES.map(c => ({
      minWidth: 96,
      field: c,
      headerName: CLASS_SHORT[c],
      sortable: false,
      renderCell: (p: any) => reconPill(p.row as ReconRow, c)
    })),
    {
      minWidth: 110,
      field: 'total',
      headerName: 'Total',
      sortable: false,
      renderCell: (p: any) => reconPill(p.row as ReconRow)
    }
  ]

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

  // The standard Filters trigger, header-round-button form (DrillSheet action slot).
  const drillFiltersBtn = (
    <Box
      onClick={() => setDrillFiltersOpen(true)}
      aria-label='Filters'
      sx={{
        position: 'relative',
        width: 40,
        height: 40,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        borderRadius: '50%',
        border: `1px solid ${skin.HAIR}`,
        cursor: 'pointer',
        transition: `background-color ${skin.DUR_FAST} ${skin.EASE}`,
        '&:hover': { backgroundColor: '#f7f6f3' },
        '&:active': { backgroundColor: '#f2f1ed' }
      }}
    >
      <Icon icon='mage:filter' fontSize='1.1rem' color={skin.INK2} />
      {drillFilterCount > 0 && (
        <Box
          sx={{
            position: 'absolute',
            top: -4,
            right: -4,
            minWidth: 22,
            height: 22,
            px: 1,
            borderRadius: '999px',
            display: 'grid',
            placeItems: 'center',
            fontSize: '14px',
            fontWeight: 700,
            bgcolor: skin.ACCENT_FILL,
            color: '#ffffff'
          }}
        >
          {drillFilterCount}
        </Box>
      )}
    </Box>
  )

  /* ── the two sub-tabs (Lab Recurring-Tests underline anatomy) ── */

  const subTabsNode = (
    <UnderlineTabs
      tabs={[
        { key: 'ledger', label: `Ledger (${stmt.total.toLocaleString()})` },
        { key: 'recon', label: 'Reconciliation' }
      ]}
      value={subTab}
      onChange={k => setSubTab(k as 'ledger' | 'recon')}
    />
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {/* headline — the scoping now lives behind the ONE Filters trigger on the card */}
      <Typography sx={{ fontSize: '20px', fontWeight: 600, color: skin.INK }}>Ledger</Typography>

      {/* ONE card, two underline sub-tabs. ONE Filters trigger for Site/Event/Duration
          (user call 2026-09-10); Reconciliation is ALWAYS all time (user call 2026-09-04),
          so only the Site pick touches it. */}
      <SectionCard
        titleMb={3}
        title={subTabsNode}
        action={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {subTab === 'ledger' && pickerCtl}
            {stmtFiltersBtn}
          </Box>
        }
      >
        {stmtChips.length > 0 && (
          <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            {stmtChips.map(c => (
              <FilterChip key={c.key} label={c.label} onClear={c.onClear} />
            ))}
          </Box>
        )}
        {subTab === 'ledger' ? (
          stmt.total ? (
            <DetailTable
              columns={stmtColumns}
              rows={stmt.rows}
              total={stmt.total}
              paginationModel={stmt.paginationModel}
              setPaginationModel={stmt.setPaginationModel}
              sortModel={stmt.sortModel}
              handleSortModel={stmt.handleSortModel}
              onRowClick={(p: any) => rowDrill(p.row as TransactionRow)}
            />
          ) : (
            <EmptyState message='No entries in this period' />
          )
        ) : (
          <Box
            sx={{
              // Closing wash = an INSET ROUNDED PANEL, not a full-bleed row (user reference
              // 2026-09-04): #AFEFEB @ 30% flattened over white, floating with padding
              // around it via a ::before under the cell content; no rule line, the panel's
              // own gap separates it from the last reduction row. Hover deepens the panel.
              '&& .MuiDataGrid-row[data-id="closing"]': { position: 'relative', backgroundColor: 'transparent' },
              '&& .MuiDataGrid-row[data-id="closing"]::before': {
                content: '""',
                position: 'absolute',
                inset: '8px 10px',
                borderRadius: '12px',
                backgroundColor: skin.mixOverWhite('#afefeb', 0.3),
                pointerEvents: 'none'
              },
              '&& .MuiDataGrid-row[data-id="closing"]:hover::before': {
                backgroundColor: skin.mixOverWhite('#afefeb', 0.4)
              },
              '&& .MuiDataGrid-row[data-id="closing"] .MuiDataGrid-cell': {
                backgroundColor: 'transparent',
                borderBottom: 'none',
                position: 'relative'
              },
              [`&& .MuiDataGrid-row[data-id="${lastCutId}"] .MuiDataGrid-cell`]: { borderBottom: 'none' },
              '&& .MuiDataGrid-row[data-id="closing"] .MuiDataGrid-cell[data-field="label"]': { borderRight: 'none' }
            }}
          >
            <DetailTable
              columns={reconColumns}
              rows={reconRows}
              total={reconRows.length}
              hideFooter
              stickyFields={['label']}
              onRowClick={(p: any) => {
                const r = p.row as ReconRow
                // Opening is the all-time 0 baseline — nothing behind it to list.
                if (r.boundary === 'closing') stockDrill('closing')
                else if (r.kind) kindDrill(r.kind)
              }}
            />
          </Box>
        )}
      </SectionCard>

      {/* THE list surface — one DrillSheet, generic title (the tapped context is an
          EDITABLE filter, so a specific title would lie — the chips carry the query).
          WHITE body; search, chips and rows share ONE horizontal inset (SHEET_PX). */}
      <DrillSheet
        open={!!drill}
        onClose={() => setDrill(null)}
        eyebrow={drill ? `${drillRows.length.toLocaleString()} ${drillRows.length === 1 ? 'record' : 'records'}` : undefined}
        title='Ledger Records'
        action={drill ? drillFiltersBtn : undefined}
        size='lg'
        ground={false}
        bodySx={{ px: 0 }}
      >
        <SheetSearch value={drillQ} onChange={setDrillQ} placeholder='Search animals…' />
        {drillChips.length > 0 && (
          <Box sx={{ px: SHEET_PX, pt: 3, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            {drillChips.map(c => (
              <FilterChip key={c.key} label={c.label} onClear={c.onClear} />
            ))}
          </Box>
        )}
        {drillGroups.length === 0 && (
          <Typography sx={{ py: 6, textAlign: 'center', fontSize: '14px', color: skin.FAINT }}>No records.</Typography>
        )}
        {drillGroups.map(g => (
          <Box key={g.label} sx={{ px: SHEET_PX }}>
            <Typography
              sx={{
                pt: 4,
                pb: 1,
                fontSize: '14px',
                fontWeight: 700,
                letterSpacing: skin.TRACK_CAPS,
                textTransform: 'uppercase',
                color: skin.FAINT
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

      {/* the statement's ONE filter surface — the same standard sheet as the drill */}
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
