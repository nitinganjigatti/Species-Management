'use client'

// Enclosure Demographics (stakeholder call 2026-08-27, built 2026-08-28) — the pairing
// concept is retired: no parentage data means "pairs" was indefensible, and the readiness
// meters were graphs where a table was asked for. The tab IS one framed table now — every
// enclosure's sex composition directly visible — with a multi-select composition chip row
// (enclosure counts, demo review 2026-09-04) over a pill search + Site dropdown. Row tap
// goes straight to the animals sheet (the old middle sheet,
// enclosures-per-readiness-type, died with the buckets).
//
// Mobile V1 phone pass (2026-12-10): ONE white header card (Sites · Enclosures underline
// tabs with counts, the control row). Site view → one FigureCard per site
// (enclosures figure, animals line, the occupied composition buckets as SplitCells);
// enclosure view → kit EnclosureCard (composition · site line, Total, M · F · UD · ID · G).
// The composition chip strip became a multi-select Composition drop chip (same counts).

import React, { useEffect, useMemo, useState } from 'react'
import { Box } from '@mui/material'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import type { AnimalRecord, SpeciesHousing } from 'src/types/species-management/detail'
import {
  CardList,
  clearDetailJump,
  ENCLOSURE_COMPOSITIONS,
  enclosureCompositionOf,
  ListControls,
  ListHeaderCard,
  HeaderSubTabs,
  peekDetailJump,
  SiteFilterSelect,
  splitUnsexed,
  TabRail
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import type { EnclosureSexKinds } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import { FigureCard, SplitCells } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import type { SplitCell } from 'src/views/pages/species-management/mobile1/kit/FigureCard'
import { EnclosureAnimalsSheet, EnclosureCard } from 'src/views/pages/species-management/mobile1/kit/EnclosureCards'

interface EncRow {
  name: string
  site: string
  section?: string
  male: number
  female: number
  // The aggregate's ONE unsexed bucket, split by the records (user call 2026-09-05 —
  // the table shows the FULL sex anatomy even where a class is empty): any unsexed
  // remainder the records can't name stays UD, so the row always sums to Total.
  // NEVER name a data field `id` — the DataGrid reserves it for the row id and the
  // pagination indexer overwrites it (the ID column printed row numbers, user-caught).
  ud: number
  ind: number
  grp: number
  total: number
  composition: string
}

// Composition = the kit's shared vocabulary (user call 2026-09-05): Male · Female ·
// Male & Female · Undetermined · Indeterminate · Group · Mixed · Empty. This tab has the
// animal RECORDS, so the unsexed bucket splits into UD / ID / G per enclosure.
// Animal card rows = the kit RealAnimalCardRow (the former local copy moved there).

/* ── site-wise composition buckets, FLIPPED emphasis (user call 2026-09-09, wireframe
   approved): the buckets classify ENCLOSURES, so the enclosure count is the bold figure
   and the quiet line under it itemizes the animals inside, class-tagged (12M • 3F).
   Full ladder restored the same day — the 09-07 grid folded UD/ID/G into "Unsexed" and
   rode Mixed on Male & Female; now every composition has its own column, grouped by a
   two-tier header: Single Sex (Male/Female Only) · Dominance (the Male & Female split:
   Male Dom / Female Dom / Pair 1:1) · Mixed (the multi-class catch-all) · Unknown
   (Undet./Indet./Group) · Empty · Total. Every enclosure lands in EXACTLY one bucket,
   so the row's bold figures sum to Total. */

type Bucket = 'maleOnly' | 'femaleOnly' | 'maleDom' | 'femaleDom' | 'pair' | 'mixedB' | 'undet' | 'indet' | 'groupB' | 'emptyB'

const BUCKETS: Bucket[] = ['maleOnly', 'femaleOnly', 'maleDom', 'femaleDom', 'pair', 'mixedB', 'undet', 'indet', 'groupB', 'emptyB']

// Enclosure row → bucket. The kit composition ladder already isolates every class —
// only 'Male & Female' needs the row's own M/F counts to pick its dominance side.
const bucketOf = (r: EncRow): Bucket => {
  switch (r.composition) {
    case 'Male':
      return 'maleOnly'
    case 'Female':
      return 'femaleOnly'
    case 'Male & Female':
      return r.male > r.female ? 'maleDom' : r.female > r.male ? 'femaleDom' : 'pair'
    case 'Undetermined':
      return 'undet'
    case 'Indeterminate':
      return 'indet'
    case 'Group':
      return 'groupB'
    case 'Empty':
      return 'emptyB'
    default:
      return 'mixedB' // 'Mixed' — any multi-class blend involving UD/ID/G
  }
}

// One bucket's cell: enclosures (the bold figure) + the class-wise animals inside.
interface BucketCell {
  e: number
  m: number
  f: number
  ud: number
  ind: number
  grp: number
}

const emptyCell = (): BucketCell => ({ e: 0, m: 0, f: 0, ud: 0, ind: 0, grp: 0 })

interface SiteRow {
  site: string
  buckets: Record<Bucket, BucketCell>
  totalE: number
  totalA: number
}

// Quiet-line grammar: fixed segment order M · F · UD · ID · G, zero classes OMITTED
// (never dashed); one segment breathes ("62 M"), several compact and join on a full
// bullet ("12M • 3F" — user call 2026-09-09: the separator must be clearly visible).
const animalsLineOf = (c: BucketCell): string => {
  const segs = (
    [
      [c.m, 'M'],
      [c.f, 'F'],
      [c.ud, 'UD'],
      [c.ind, 'ID'],
      [c.grp, 'G']
    ] as [number, string][]
  ).filter(([n]) => n > 0)
  if (!segs.length) return '—'
  if (segs.length === 1) return `${segs[0][0].toLocaleString()} ${segs[0][1]}`

  return segs.map(([n, t]) => `${n.toLocaleString()}${t}`).join(' • ')
}

const PairingTab: React.FC<{ housing?: SpeciesHousing; animals?: AnimalRecord[] }> = ({ housing, animals = [] }) => {
  const [encDrill, setEncDrill] = useState<EncRow | null>(null)
  const [q, setQ] = useState('')
  // Composition = MULTI-select chips (demo review 2026-09-04): the chip row is the
  // top-level scope — search + site work WITHIN the selected compositions. Empty = all.
  const [comps, setComps] = useState<string[]>([])
  const [site, setSite] = useState<string | null>(null)
  const [pm, setPm] = useState({ page: 0, pageSize: 10 })

  // Site-Wise | Enclosure-Wise (user call 2026-09-07 — Housing's rule): multi-site
  // species open on the site verdict table; single-site species have no site story
  // to tell and go straight to enclosures (no toggle).
  const multiSite = (housing?.sites?.length ?? 0) > 1
  const [view, setView] = useState<'site' | 'enclosure'>(multiSite ? 'site' : 'enclosure')

  // Site-Wise controls (user call 2026-09-07): its own search.
  const [qSite, setQSite] = useState('')

  const allRows: EncRow[] = useMemo(() => {
    // The housing aggregates carry ONE unsexed bucket — the animal records say which
    // KIND (undetermined / indeterminate / group), keyed by the same site+enclosure
    // names the animals sheet already joins on.
    const kindsByEnc = new Map<string, EnclosureSexKinds>()
    for (const a of animals) {
      if (!a.site || !a.enclosure) continue
      const k = `${a.site}||${a.enclosure}`
      const rec = kindsByEnc.get(k) || { ud: 0, id: 0, grp: 0 }
      if (a.gender === 'undetermined') rec.ud++
      else if (a.gender === 'indeterminate') rec.id++
      else if (a.gender === 'group') rec.grp++
      kindsByEnc.set(k, rec)
    }

    const list: EncRow[] = []
    for (const s of housing?.sites || []) {
      for (const enc of s.enclosures) {
        const kinds = kindsByEnc.get(`${s.name}||${enc.name}`)
        const { ud, ind, grp } = splitUnsexed(enc.unsexed, kinds)
        list.push({
          name: enc.name,
          site: s.name,
          section: enc.section,
          male: enc.male,
          female: enc.female,
          ud,
          ind,
          grp,
          total: enc.total,
          // The RECONCILED split feeds the classifier — Composition always agrees with
          // the UD | ID | G columns on the same row.
          composition: enclosureCompositionOf(enc.male, enc.female, enc.unsexed, enc.total, { ud, id: ind, grp })
        })
      }
    }

    return list
  }, [housing, animals])

  // Banner jump (user call 2026-09-07): an M/F/U banner pill lands here with that
  // composition chip pre-applied — but only when the ladder actually holds such an
  // enclosure (a chip the row doesn't offer must never filter invisibly). Mount-only:
  // the container gates this tab behind housing.isLoading, so allRows is already final.
  useEffect(() => {
    const j = peekDetailJump('pairingComposition')
    if (j) {
      if (allRows.some(r => r.composition === j.composition)) {
        setComps([j.composition])
        setView('enclosure') // the chips are enclosure-view scope
      }
      clearDetailJump()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const siteNames = useMemo(() => Array.from(new Set(allRows.map(r => r.site))), [allRows])
  const compositionOptions = useMemo(() => ENCLOSURE_COMPOSITIONS.filter(c => allRows.some(r => r.composition === c)), [allRows])

  // Enclosure count per composition — from ALL rows (the chips sit ABOVE search/site,
  // so their figures never shift under a search).
  const compCounts = useMemo(() => {
    const m = new Map<string, number>()
    for (const r of allRows) m.set(r.composition, (m.get(r.composition) || 0) + 1)

    return m
  }, [allRows])

  /* ── site-wise bucket rows: per site, each bucket accumulates its enclosure count
     (the bold figure) AND the class-wise animal counts inside (the quiet line). ── */
  const siteRows: SiteRow[] = useMemo(() => {
    const by = new Map<string, SiteRow>()
    for (const r of allRows) {
      let s = by.get(r.site)
      if (!s) {
        s = {
          site: r.site,
          buckets: Object.fromEntries(BUCKETS.map(b => [b, emptyCell()])) as Record<Bucket, BucketCell>,
          totalE: 0,
          totalA: 0
        }
        by.set(r.site, s)
      }
      const c = s.buckets[bucketOf(r)]
      c.e += 1
      c.m += r.male
      c.f += r.female
      c.ud += r.ud
      c.ind += r.ind
      c.grp += r.grp
      s.totalE += 1
      s.totalA += r.total
    }

    return [...by.values()].sort((a, b) => b.totalA - a.totalA)
  }, [allRows])

  const siteRowsFiltered = useMemo(() => {
    const query = qSite.trim().toLowerCase()

    return siteRows.filter(r => !query || r.site.toLowerCase().includes(query))
  }, [siteRows, qSite])

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()

    return allRows.filter(
      r =>
        (!query || `${r.name} ${r.site} ${r.section || ''}`.toLowerCase().includes(query)) &&
        (!comps.length || comps.includes(r.composition)) &&
        (!site || r.site === site)
    )
  }, [allRows, q, comps, site])

  if (!housing || !housing.sites?.length) return <CardList empty='No enclosure data available' />

  // Site-wise card details — the buckets that HOLD enclosures (a phone card lists what is
  // there; an empty bucket is a silence, never a row of dashes). Figure = enclosures,
  // quiet line = the animals in them. SINGLE-CLASS buckets say "62 animals" (the label
  // already names the class); Dominance / Mixed itemize "12M • 3F" (user call 2026-09-09).
  const SINGLE_CLASS: Bucket[] = ['maleOnly', 'femaleOnly', 'undet', 'indet', 'groupB']
  const BUCKET_LABEL: Record<Bucket, string> = {
    maleOnly: 'Male Only',
    femaleOnly: 'Female Only',
    maleDom: 'Male Dominant',
    femaleDom: 'Female Dominant',
    pair: 'Pair',
    undet: 'UD',
    indet: 'ID',
    groupB: 'Group',
    mixedB: 'Mixed',
    emptyB: 'Empty'
  }
  const bucketCells = (r: SiteRow): SplitCell[] =>
    BUCKETS.filter(b => r.buckets[b].e > 0).map(b => {
      const c = r.buckets[b]
      const a = c.m + c.f + c.ud + c.ind + c.grp

      return {
        key: b,
        label: BUCKET_LABEL[b],
        value: c.e,
        sub: b === 'emptyB' ? undefined : SINGLE_CLASS.includes(b) ? `${a.toLocaleString()} animals` : animalsLineOf(c)
      }
    })

  const resetPage = () => setPm(p => ({ ...p, page: 0 }))
  const start = pm.page * pm.pageSize
  const encPage = filtered.slice(start, start + pm.pageSize)
  const sitePage = siteRowsFiltered.slice(start, start + pm.pageSize)
  const showSiteLine = !site && siteNames.length > 1

  // Site-Wise | Enclosure-Wise — underline tabs in the header card (multi-site only; a
  // single-site species has no site story and opens straight on enclosures).
  // Secondary tabs dock under the main tab rail (kit HeaderSubTabs — the Medical grammar).
  const viewTabs = multiSite ? (
    <HeaderSubTabs
      tabs={[
        { key: 'site', label: 'Sites', count: siteRows.length },
        { key: 'enclosure', label: 'Enclosures', count: allRows.length }
      ]}
      value={view}
      onChange={k => {
        setView(k as 'site' | 'enclosure')
        resetPage()
      }}
    />
  ) : null

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px`, minWidth: 0 }}>
      {/* ONE white header card: the view tabs (Sites · Enclosures with counts; a single-
          site species gets the title · count instead), then the control row. Enclosure
          view: Composition (multi, the kit SiteFilterSelect facet mode) + Site drop chips
          beside the expanding search — the old sideways-scrolling chip strip folds into
          the Composition sheet (same counts). */}
      {viewTabs}
      <ListHeaderCard title={multiSite ? undefined : 'Enclosures'} count={multiSite ? undefined : filtered.length}>
        {view === 'site' ? (
          <ListControls
            search={qSite}
            onSearch={v => {
              setQSite(v)
              resetPage()
            }}
            searchPlaceholder='Search sites…'
          />
        ) : (
          <ListControls
            search={q}
            onSearch={v => {
              setQ(v)
              resetPage()
            }}
            searchPlaceholder='Search enclosures…'
          >
            {compositionOptions.length > 1 && (
              <SiteFilterSelect
                fill
                multiple
                multiValue={comps}
                onMultiChange={vs => {
                  setComps(vs)
                  resetPage()
                }}
                sites={compositionOptions.map(c => ({ site: c, caption: `${(compCounts.get(c) || 0).toLocaleString()} enclosures` }))}
                allCaption={`${allRows.length.toLocaleString()} enclosures`}
                allLabel='All compositions'
                headerTitle='Composition'
                searchPlaceholder='Search compositions…'
                plural='Compositions'
                emptyText='No compositions match.'
              />
            )}
            {siteNames.length > 1 && (
              // THE standard site dropdown (2026-09-02): bottom-sheet picker with per-site counts
              <SiteFilterSelect
                fill
                sites={siteNames.map(name => ({ site: name, caption: `${allRows.filter(r => r.site === name).length.toLocaleString()} enclosures` }))}
                value={site}
                onChange={v => {
                  setSite(v)
                  resetPage()
                }}
                allCaption={`${allRows.length.toLocaleString()} enclosures`}
              />
            )}
          </ListControls>
        )}
      </ListHeaderCard>

      {view === 'site' ? (
        // Site card: the site's enclosure count leads (green), its animals on the quiet
        // line; the composition buckets under the hairline. Tap drills INTO that site's
        // enclosures (the enclosure view, site-filtered) — unchanged.
        <CardList empty='No sites match your search'>
          {sitePage.map(r => (
            <FigureCard
              key={r.site}
              title={r.site}
              lines={[`${r.totalA.toLocaleString()} animals`]}
              figure={r.totalE.toLocaleString()}
              figureColor={skin.LIST_GREEN}
              figureSub={r.totalE === 1 ? 'enclosure' : 'enclosures'}
              onClick={() => {
                setSite(r.site)
                setView('enclosure')
                resetPage()
              }}
              details={<SplitCells cells={bucketCells(r)} columns={3} />}
            />
          ))}
        </CardList>
      ) : (
        <CardList empty='No enclosures match your filters'>
          {encPage.map(r => (
            <EnclosureCard
              key={`${r.site}||${r.name}`}
              name={r.name}
              facts={[r.composition, showSiteLine && r.site]}
              total={r.total}
              male={r.male}
              female={r.female}
              ud={r.ud}
              ind={r.ind}
              grp={r.grp}
              onClick={() => setEncDrill(r)}
            />
          ))}
        </CardList>
      )}

      <CardPager total={view === 'site' ? siteRowsFiltered.length : filtered.length} paginationModel={pm} onChange={setPm} />

      {/* Card tap → the animals in that enclosure */}
      <EnclosureAnimalsSheet
        open={!!encDrill}
        stacked
        site={encDrill?.site}
        enclosure={encDrill?.name}
        counts={encDrill ? { male: encDrill.male, female: encDrill.female, unsexed: encDrill.ud + encDrill.ind + encDrill.grp } : undefined}
        animals={animals}
        onClose={() => setEncDrill(null)}
      />
    </Box>
  )
}

export default PairingTab
