// Dashboard 2 — species-level management view (pure template; all data computed in
// Dashboard2Container). Story order: verdict (are we okay?) → where's the fire →
// trend shape → obligations. The watchlist table lives behind the fire tiles (drawer).
// Two modes: collection (all species) and single-species (same bands, one species' health check).
//
// Mobile V1 phone pass (2026-12-10): one headline (PageHead + the species drop chip) →
// the verdict hero 2 × 2 → the four fire tiles as ONE SignalsGrid (collection; tap → the
// species sheet) / the StatusGrid health checks (single) → Births | Deaths 12-month bars =
// ONE ChartSlot → trajectory + obligations stacked (worst species = CountRows) / taxonomy +
// a full-width Open full profile. Watch drawer = DrillSheet + species FigureCards.

import React, { useMemo, useState } from 'react'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

import Icon from 'src/@core/components/icon'
import DashboardSpeciesPicker, { SpeciesOption } from 'src/views/pages/species-management/mobile1/dashboard/DashboardSpeciesPicker'
import { StatusGrid, TaxonomyStatusStrip, VerdictBand } from 'src/views/pages/species-management/mobile1/dashboard/dashboardUi'
import { BarColumns } from 'src/views/pages/species-management/mobile1/marks'
import { CardList, ChartSlot, ChartStack, DrillSheet, SearchPill, SectionCard, SignalsGrid } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { useSortableTable } from 'src/views/pages/species-management/detail/useSortableTable'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import { PageHead } from 'src/views/pages/species-management/mobile1/kit/PageHead'
import { FigureCard } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import { CountRows } from 'src/views/pages/species-management/mobile1/kit/RecordHead'
import * as skin from 'src/views/pages/species-management/mobile1/skin'

export type SignalKey = 'fewLeft' | 'deathSpike' | 'declining' | 'singleSex' | 'noRecentBirth'

export interface WatchRow {
  id: number
  name: string
  sci: string
  count: number
  m: number
  f: number
  u: number
  b12: number
  d12: number
  d3: number
  net12: number
  lastBirth: string
  signals: SignalKey[]
  score: number
  iucnCode: string
  threatened: boolean
}

export interface SpeciesScope {
  id: number
  name: string
  sci: string
  count: number
  m: number
  f: number
  u: number
  sites: number
  enclosures: number
  pairs: number
  b12: number
  d12: number
  d3: number
  net12: number
  netPrev: number
  lastBirth: string
  signals: SignalKey[]
  trend12: { label: string; births: number; deaths: number }[]
  className: string
  iucn: string
  iucnCode: string
  cites: string
  category: string
}

export interface Dashboard2Data {
  pulse: { species: number; animals: number; births12: number; deaths12: number; net12: number; netPrev: number; declining: number }
  trend12: { label: string; births: number; deaths: number }[]
  watchlist: WatchRow[]
  trajectory: { growing: number; stable: number; declining: number }
  obligations: { threatened: number; threatenedAtRisk: number; citesI: number; worst: WatchRow[] }
}

const SIGNAL_LABEL: Record<SignalKey, string> = {
  fewLeft: '≤3 left',
  deathSpike: 'death spike',
  declining: 'declining',
  singleSex: 'single-sex',
  noRecentBirth: 'no birth 4y+'
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fmtMonthKey = (k?: string) => {
  const mm = /^(\d{4})-(\d{2})$/.exec(String(k || ''))

  return mm ? `${MONTHS[Number(mm[2]) - 1]} ${mm[1]}` : '—'
}
const signed = (n: number) => (n > 0 ? `+${n.toLocaleString()}` : n.toLocaleString())

/* ================================================================== Band 2 — fire / status tiles */

interface Tile {
  key: string
  label: string
  sub: string
  statHeader: string
  match: (r: WatchRow) => boolean
  /** The one number that explains why a species is on this tile. */
  stat: (r: WatchRow) => string
  hot: boolean
  /** Detail tab this tile deep-links to in single-species mode. */
  tab: string
}

const TILES: Tile[] = [
  {
    key: 'fewLeft',
    label: 'Crisis',
    sub: '3 or fewer individuals left',
    statHeader: 'Left',
    match: r => r.signals.includes('fewLeft'),
    stat: r => `${r.count} left`,
    hot: true,
    tab: 'overview'
  },
  {
    key: 'deathSpike',
    label: 'Death spikes',
    sub: 'deaths well above own baseline',
    statHeader: 'Deaths · 3m',
    match: r => r.signals.includes('deathSpike'),
    stat: r => `${r.d3} in 3m`,
    hot: true,
    tab: 'circle'
  },
  {
    key: 'declining',
    label: 'Declining',
    sub: 'deaths outpacing births · 12m',
    statHeader: 'Net · 12m',
    match: r => r.signals.includes('declining'),
    stat: r => signed(r.net12),
    hot: true,
    tab: 'circle'
  },
  {
    key: 'stalled',
    label: 'Breeding stalled',
    sub: 'single-sex or no birth in 4y+',
    statHeader: 'Breeding',
    match: r => r.signals.includes('singleSex') || r.signals.includes('noRecentBirth'),
    stat: r => (r.signals.includes('singleSex') ? `${r.m}M · ${r.f}F` : `last ${fmtMonthKey(r.lastBirth)}`),
    hot: false,
    tab: 'pairing'
  }
]

/* ================================================================== drill sheet — the species behind a tile */

const WatchDrawer: React.FC<{
  tile: Tile | null
  rows: WatchRow[]
  onClose: () => void
  onOpenSpecies: (id: number) => void
}> = ({ tile, rows, onClose, onOpenSpecies }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors
  const [q, setQ] = useState('')

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!query) return rows

    return rows.filter(r => `${r.name} ${r.sci}`.toLowerCase().includes(query))
  }, [rows, q])

  const tbl = useSortableTable(filtered, { field: 'net12', sort: 'asc' })

  if (!tile) return null

  const others = (r: WatchRow) => {
    const rest = r.signals.filter(s => !tile.match({ ...r, signals: [s] } as WatchRow)).map(s => SIGNAL_LABEL[s])

    return rest.length ? `also: ${rest.join(' · ')}` : ''
  }

  // One card per species: name (+ the threatened IUCN code in coral), scientific name, the
  // population line (+ its other signals); the tile's ONE explaining number is the figure.
  return (
    <DrillSheet open onClose={onClose} eyebrow={tile.sub} title={`${tile.label} · ${rows.length}`} size='lg'>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
        <SearchPill ground value={q} onChange={setQ} placeholder='Search species…' sx={{ width: '100%' }} />
        <CardList empty='No matching species'>
          {(tbl.rows as WatchRow[]).map(r => (
            <FigureCard
              key={r.id}
              head={
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: '6px', minWidth: 0, maxWidth: '100%' }}>
                  <Typography sx={{ ...skin.cardHeadingSx, ...skin.ellipsisSx }}>{r.name}</Typography>
                  {r.iucnCode && ['CR', 'EN', 'VU'].includes(r.iucnCode) && (
                    <Typography sx={{ ...skin.bodySx, fontWeight: 800, color: cc.Tertiary, flexShrink: 0 }}>{r.iucnCode}</Typography>
                  )}
                </Box>
              }
              lines={[
                <i key='sci'>{r.sci}</i>,
                `${r.count.toLocaleString()} animals · ${r.m}M · ${r.f}F · ${r.u}U`,
                others(r)
              ]}
              figure={tile.stat(r)}
              figureColor={tile.hot ? skin.strokeOf(cc.Tertiary) : skin.VALUE}
              onClick={() => onOpenSpecies(r.id)}
            />
          ))}
        </CardList>
        <CardPager total={tbl.total} paginationModel={tbl.paginationModel} onChange={tbl.setPaginationModel} scrollTop={false} />
      </Box>
    </DrillSheet>
  )
}

/* ================================================================== chart band */

// Births | Deaths — sibling graphs of the same 12 months = ONE ChartSlot with a switcher;
// the picked side's 12-month total rides the title row in its ink. Bars scroll inside the
// card (BarColumns minSlot), never the page.
const TrendSlot: React.FC<{ trend: { label: string; births: number; deaths: number }[]; births12: number; deaths12: number }> = ({
  trend,
  births12,
  deaths12
}) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors
  const [view, setView] = useState<'births' | 'deaths'>('births')
  // Two-line axis: month on line 1, year beneath.
  const labels = trend.map(t => {
    const mm = /^(\d{4})-(\d{2})$/.exec(String(t.label))

    return mm ? `${MONTHS[Number(mm[2]) - 1]}\n${mm[1].slice(2)}` : String(t.label)
  })
  const deaths = view === 'deaths'
  const total = deaths ? deaths12 : births12

  return (
    <ChartSlot<'births' | 'deaths'>
      title='Last 12 Months'
      action={
        <Typography sx={{ fontSize: `${skin.FS_FIGURE}px`, fontWeight: 700, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: deaths ? skin.strokeOf(cc.Tertiary) : skin.ACCENT_INK }}>
          {total.toLocaleString()}
        </Typography>
      }
      views={[
        { key: 'births', label: 'Births' },
        { key: 'deaths', label: 'Deaths' }
      ]}
      value={view}
      onChange={setView}
    >
      {k =>
        k === 'deaths' ? (
          <BarColumns bars={trend.map((t, i) => [labels[i], t.deaths] as [string, number])} fill={cc.Tertiary} noun='deaths' minSlot={56} />
        ) : (
          <BarColumns bars={trend.map((t, i) => [labels[i], t.births] as [string, number])} fill={skin.ACCENT_FILL} noun='births' minSlot={56} />
        )
      }
    </ChartSlot>
  )
}

/* ================================================================== main view */

const Dashboard2View: React.FC<{
  data: Dashboard2Data
  scope: SpeciesScope | null
  speciesOptions: SpeciesOption[]
  selectedId: number | null
  onSelectSpecies: (id: number | null) => void
  onOpenSpecies: (id: number, tab?: string) => void
}> = ({ data, scope, speciesOptions, selectedId, onSelectSpecies, onOpenSpecies }) => {
  const [openTile, setOpenTile] = useState<Tile | null>(null)

  const tileRows = useMemo(() => {
    const m: Record<string, WatchRow[]> = {}
    for (const t of TILES) m[t.key] = data.watchlist.filter(t.match)

    return m
  }, [data.watchlist])

  const trajTotal = Math.max(1, data.trajectory.growing + data.trajectory.stable + data.trajectory.declining)
  // Segments are MARKS → tone fills; the sage track stands in for "stable".
  const trajSegs = [
    { label: 'Growing', value: data.trajectory.growing, color: skin.TONE_FILL.good },
    { label: 'Stable', value: data.trajectory.stable, color: skin.TRACK },
    { label: 'Declining', value: data.trajectory.declining, color: skin.TONE_FILL.bad }
  ]
  const atRiskPct = data.obligations.threatened ? Math.round((data.obligations.threatenedAtRisk / data.obligations.threatened) * 100) : 0

  /* ------- single-species status checks (the finding line shows only when flagged) ------- */
  const speciesChecks = scope
    ? [
        {
          key: TILES[0].key,
          label: TILES[0].label,
          value: scope.count.toLocaleString(),
          ok: !scope.signals.includes('fewLeft'),
          note: 'crisis — 3 or fewer left',
          onOpen: () => onOpenSpecies(scope.id, TILES[0].tab)
        },
        {
          key: TILES[1].key,
          label: TILES[1].label,
          value: `${scope.d3}`,
          ok: !scope.signals.includes('deathSpike'),
          note: 'spike vs own baseline',
          onOpen: () => onOpenSpecies(scope.id, TILES[1].tab)
        },
        {
          key: TILES[2].key,
          label: TILES[2].label,
          value: signed(scope.net12),
          ok: !scope.signals.includes('declining'),
          note: 'deaths outpacing births',
          onOpen: () => onOpenSpecies(scope.id, TILES[2].tab)
        },
        {
          key: TILES[3].key,
          label: TILES[3].label,
          value: `${scope.m}M · ${scope.f}F`,
          ok: !scope.signals.includes('singleSex') && !scope.signals.includes('noRecentBirth'),
          note: scope.signals.includes('singleSex') ? 'single-sex — cannot breed' : `no birth since ${fmtMonthKey(scope.lastBirth)}`,
          onOpen: () => onOpenSpecies(scope.id, TILES[3].tab)
        }
      ]
    : []

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px`, minWidth: 0 }}>
      {/* The ONE headline + the species drop chip (empty = all species) */}
      <PageHead
        title='Species Dashboard'
        action={<DashboardSpeciesPicker options={speciesOptions} value={selectedId} onChange={onSelectSpecies} fill />}
      />

      {/* Band 1 — verdict */}
      {scope ? (
        <VerdictBand
          stats={[
            { label: 'Animals', value: scope.count.toLocaleString(), accent: 'green', caption: `${scope.m}M · ${scope.f}F · ${scope.u}U` },
            {
              label: 'Net change · 12m',
              value: signed(scope.net12),
              accent: scope.net12 >= 0 ? 'green' : 'white',
              icon: scope.net12 >= 0 ? 'mdi:trending-up' : 'mdi:trending-down',
              caption: `${scope.b12} births · ${scope.d12} deaths`
            },
            { label: 'Sites', value: scope.sites.toLocaleString(), accent: 'white', caption: `${scope.enclosures.toLocaleString()} enclosures` },
            { label: 'Breeding pairs', value: scope.pairs.toLocaleString(), accent: 'white', caption: scope.lastBirth ? `last birth ${fmtMonthKey(scope.lastBirth)}` : 'no birth on record' }
          ]}
        />
      ) : (
        <VerdictBand
          stats={[
            { label: 'Species', value: data.pulse.species.toLocaleString(), accent: 'green' },
            { label: 'Animals', value: data.pulse.animals.toLocaleString(), accent: 'green' },
            {
              label: 'Net change · 12m',
              value: signed(data.pulse.net12),
              accent: data.pulse.net12 >= 0 ? 'green' : 'white',
              icon: data.pulse.net12 >= 0 ? 'mdi:trending-up' : 'mdi:trending-down'
            },
            { label: 'Declining species', value: data.pulse.declining.toLocaleString(), accent: 'white' }
          ]}
        />
      )}

      {/* Band 2 — where's the fire: four tiles as ONE 2 × 2 SignalsGrid (label + count;
          each tile's explainer rides its sheet's header) · single species = health checks */}
      {scope ? (
        <StatusGrid checks={speciesChecks} />
      ) : (
        <SignalsGrid
          cells={TILES.map(t => ({
            key: t.key,
            label: t.label,
            count: tileRows[t.key].length,
            tone: t.hot ? ('critical' as const) : ('neutral' as const),
            onOpen: () => setOpenTile(t)
          }))}
        />
      )}

      {/* Band 3 — trend shape */}
      <ChartStack>
        {scope ? (
          <TrendSlot trend={scope.trend12} births12={scope.b12} deaths12={scope.d12} />
        ) : (
          <TrendSlot trend={data.trend12} births12={data.pulse.births12} deaths12={data.pulse.deaths12} />
        )}

        {/* Band 4 — collection: trajectory + obligations · single: identity + full profile */}
        {scope ? (
          <>
            <TaxonomyStatusStrip
              chips={[
                { label: 'Class', value: scope.className, icon: 'mdi:family-tree' },
                { label: 'IUCN', value: scope.iucn, icon: 'mdi:earth' },
                { label: 'CITES', value: scope.cites, icon: 'mdi:file-document-outline' },
                { label: 'Category', value: scope.category, icon: 'mdi:tag-outline' }
              ]}
            />
            <Button
              fullWidth
              variant='contained'
              endIcon={<Icon icon='mdi:arrow-right' />}
              onClick={() => onOpenSpecies(scope.id)}
              sx={{ height: skin.TAP, borderRadius: `${skin.RADIUS}px`, textTransform: 'none', fontSize: `${skin.FS_BODY}px`, fontWeight: 600 }}
            >
              Open full profile
            </Button>
          </>
        ) : (
          <>
            <SectionCard title='Population trajectory'>
              <Box sx={{ display: 'flex', height: 10, borderRadius: '999px', overflow: 'hidden', bgcolor: skin.TRACK }}>
                {trajSegs.map(s => (
                  <Box key={s.label} sx={{ width: `${(s.value / trajTotal) * 100}%`, bgcolor: s.color, minWidth: s.value ? '4px' : 0 }} />
                ))}
              </Box>
              <Box sx={{ display: 'flex', columnGap: `${skin.BAR_PAD}px`, rowGap: '8px', mt: `${skin.CARD_PAD}px`, flexWrap: 'wrap' }}>
                {trajSegs.map(s => (
                  <Box key={s.label} sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: s.color }} />
                    <Typography sx={{ ...skin.bodySx, color: skin.INK }}>
                      {s.label}{' '}
                      <Box component='b' sx={{ fontVariantNumeric: 'tabular-nums', color: skin.VALUE }}>
                        {s.value.toLocaleString()}
                      </Box>
                    </Typography>
                  </Box>
                ))}
              </Box>
            </SectionCard>

            <SectionCard title='Conservation obligations'>
              <Box sx={{ display: 'flex', alignItems: 'baseline', columnGap: '6px', flexWrap: 'wrap' }}>
                <Typography
                  sx={{
                    fontSize: `${skin.FS_FIGURE}px`,
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                    color: data.obligations.threatenedAtRisk ? skin.TONE_TYPE.bad : skin.TONE_TYPE.good,
                    lineHeight: 1
                  }}
                >
                  {data.obligations.threatenedAtRisk}
                </Typography>
                <Typography sx={{ ...skin.bodySx, color: skin.INK }}>
                  of <b>{data.obligations.threatened}</b> threatened species need attention
                </Typography>
              </Box>
              <Typography sx={{ ...skin.subSx, mt: '4px' }}>{data.obligations.citesI} on CITES Appendix I</Typography>

              <Box sx={{ display: 'flex', height: 10, borderRadius: '999px', overflow: 'hidden', bgcolor: skin.TRACK, mt: `${skin.CARD_PAD}px` }}>
                <Box
                  sx={{
                    width: `${atRiskPct}%`,
                    background: `linear-gradient(90deg, ${skin.TONE_FILL.bad} 0%, ${skin.mixOverWhite(skin.TONE_FILL.bad, 0.72)} 100%)`,
                    borderRadius: '999px'
                  }}
                />
              </Box>

              {/* the species behind the figure — ranked rows (44px), tap → that species */}
              {data.obligations.worst.length > 0 && (
                <Box sx={{ mt: `${skin.CARD_PAD}px` }}>
                  <CountRows
                    rows={data.obligations.worst.map(w => ({
                      key: String(w.id),
                      label: (
                        <>
                          <Box component='span' sx={{ fontWeight: 700, color: skin.TONE_TYPE.bad }}>
                            {w.iucnCode || 'T'}
                          </Box>{' '}
                          {w.name}
                        </>
                      ),
                      value: `${w.count} left`,
                      onClick: () => onOpenSpecies(w.id)
                    }))}
                  />
                </Box>
              )}
            </SectionCard>
          </>
        )}
      </ChartStack>

      {openTile && <WatchDrawer tile={openTile} rows={tileRows[openTile.key]} onClose={() => setOpenTile(null)} onOpenSpecies={onOpenSpecies} />}
    </Box>
  )
}

export default Dashboard2View
