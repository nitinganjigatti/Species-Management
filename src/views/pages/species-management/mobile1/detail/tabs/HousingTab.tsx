'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Box } from '@mui/material'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import type { AnimalRecord, SpeciesHousing } from 'src/types/species-management/detail'
import {
  CardList,
  CategoryFilter,
  clearDetailJump,
  DrillSheet,
  ENCLOSURE_COMPOSITIONS,
  enclosureCompositionOf,
  ListControls,
  ListHeaderCard,
  HeaderSubTabs,
  peekDetailJump,
  SearchPill,
  SiteFilterSelect,
  splitUnsexed,
  TabRail
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import { AnimalCardScope } from 'src/views/pages/species-management/mobile1/kit/AnimalCard'
import { EnclosureAnimalsSheet, EnclosureCard, SiteCard } from 'src/views/pages/species-management/mobile1/kit/EnclosureCards'

// Mobile V1 phone pass (2026-12-10): ONE white header card — grain tabs Sites · Sections ·
// Enclosures (with counts) over the control row; every table row is a kit EnclosureCard
// (name, one quiet line, Total figure, M · F · UD · ID · G); the site/section drill sheet
// lists EnclosureCards too; the animals sheet is the kit EnclosureAnimalsSheet.
// Animal card rows = the kit RealAnimalCardRow (the former local copy moved there).

interface HousingTabProps {
  housing?: SpeciesHousing
  animals?: AnimalRecord[]
}

const HousingTab: React.FC<HousingTabProps> = ({ housing, animals = [] }) => {
  // Two stacked drill sheets: sheet 1 = a site's enclosures (table), sheet 2 = an enclosure's animals (cards).
  const [enclSheet, setEnclSheet] = useState<{ site: string; section?: string } | null>(null)
  const [animalSheet, setAnimalSheet] = useState<{
    site: string
    enclosure: string
    counts?: { male: number; female: number; unsexed: number }
  } | null>(null)
  const [sheetQ, setSheetQ] = useState('')
  const [sheetPm, setSheetPm] = useState({ page: 0, pageSize: 10 })
  // Banner jump (user call 2026-09-07): the Site/Enclosure banner cells land here on
  // their view — peek on mount, clear in the effect below (peek never clears, so
  // strict-mode double-initializers agree).
  const [tableView, setTableView] = useState<'site' | 'section' | 'enclosure'>(() => peekDetailJump('housingView')?.view ?? 'site')
  useEffect(() => clearDetailJump(), [])
  // Composition filter = the LOCKED ladder vocabulary (user call 2026-09-05; "Single
  // Sexed" retired) — one word set across the whole module.
  const [composition, setComposition] = useState<string | null>(null)
  const [siteFilter, setSiteFilter] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [pm, setPm] = useState({ page: 0, pageSize: 10 })

  const sites = housing?.sites || []
  // Single-site species get NO site-wise view, no toggle, no site dropdown (stakeholder
  // call 2026-08-27) — the tab opens straight on the enclosure table.
  const multiSite = sites.length > 1
  const isSite = multiSite && tableView === 'site'
  const isSection = tableView === 'section'
  const isEncl = !isSite && !isSection
  const query = q.trim().toLowerCase()

  // The records say WHICH kind of unsexed (UD / ID / G) — the aggregates carry one
  // bucket. One pass builds the per-site and per-enclosure kind maps (the Pairing
  // anatomy, user call 2026-09-05: Housing tables carry the FULL gender columns).
  const { kindsBySite, kindsByEnc } = useMemo(() => {
    const bySite = new Map<string, { ud: number; id: number; grp: number }>()
    const byEnc = new Map<string, { ud: number; id: number; grp: number }>()
    for (const a of animals) {
      if (!a.site) continue
      const bump = (m: Map<string, { ud: number; id: number; grp: number }>, k: string) => {
        const rec = m.get(k) || { ud: 0, id: 0, grp: 0 }
        if (a.gender === 'undetermined') rec.ud++
        else if (a.gender === 'indeterminate') rec.id++
        else if (a.gender === 'group') rec.grp++
        else return
        m.set(k, rec)
      }
      bump(bySite, a.site)
      if (a.enclosure) bump(byEnc, `${a.site}||${a.enclosure}`)
    }

    return { kindsBySite: bySite, kindsByEnc: byEnc }
  }, [animals])

  // Site-wise rollup (one row per site) and the flat enclosure list (across all sites) —
  // both enriched with the reconciled ud/ind/grp split (rows always sum to Total).
  const siteRows = useMemo(
    () =>
      sites.map(s => ({
        name: s.name,
        site: s.name,
        male: s.males,
        female: s.females,
        unsexed: s.unsexed,
        ...splitUnsexed(Number(s.unsexed || 0), kindsBySite.get(s.name)),
        total: s.total,
        nEncl: s.enclosures.length,
        pairs: s.pairs
      })),
    [sites, kindsBySite]
  )
  const allEnclosures = useMemo(
    () =>
      sites.flatMap(s =>
        (s.enclosures || []).map(e => {
          const split = splitUnsexed(Number(e.unsexed || 0), kindsByEnc.get(`${s.name}||${e.name}`))

          return {
            ...e,
            site: s.name,
            ...split,
            // Composition computed ONCE per row (the locked ladder, reconciled split) —
            // the column and the filter both read this same string.
            composition: enclosureCompositionOf(Number(e.male || 0), Number(e.female || 0), Number(e.unsexed || 0), Number(e.total || 0), {
              ud: split.ud,
              id: split.ind,
              grp: split.grp
            })
          }
        })
      ),
    [sites, kindsByEnc]
  )

  // Section-wise rollup (2026-08-31): one row per (site, section), aggregated from the
  // enclosure counts — same shape as siteRows so the num()/Total/Encl columns carry over.
  const sectionRows = useMemo(() => {
    const m = new Map<
      string,
      { name: string; site: string; male: number; female: number; unsexed: number; ud: number; ind: number; grp: number; total: number; nEncl: number }
    >()
    for (const e of allEnclosures) {
      const sec = e.section || 'Unsectioned'
      const key = `${e.site}|${sec}`
      const r = m.get(key) || { name: sec, site: e.site, male: 0, female: 0, unsexed: 0, ud: 0, ind: 0, grp: 0, total: 0, nEncl: 0 }
      r.male += Number(e.male || 0)
      r.female += Number(e.female || 0)
      r.unsexed += Number(e.unsexed || 0)
      // Sections SUM their enclosures' reconciled splits — a section row always equals
      // the enclosure rows its drill lists.
      r.ud += e.ud
      r.ind += e.ind
      r.grp += e.grp
      r.total += Number(e.total || 0)
      r.nEncl += 1
      m.set(key, r)
    }

    return Array.from(m.values()).sort((a, b) => a.site.localeCompare(b.site) || a.name.localeCompare(b.name))
  }, [allEnclosures])
  const multiSection = sectionRows.length > 1

  // Only ladder words the data actually contains — the menu never offers a dead pick.
  const compositionOptions = useMemo(
    () => ENCLOSURE_COMPOSITIONS.filter(c => allEnclosures.some(e => e.composition === c)),
    [allEnclosures]
  )

  const filtered = useMemo(() => {
    if (isSite) return query ? siteRows.filter(r => r.name.toLowerCase().includes(query)) : siteRows

    if (isSection) {
      let list = siteFilter ? sectionRows.filter(r => r.site === siteFilter) : sectionRows

      return query ? list.filter(r => `${r.name} ${r.site}`.toLowerCase().includes(query)) : list
    }

    let list = composition ? allEnclosures.filter(e => e.composition === composition) : allEnclosures
    if (siteFilter) list = list.filter(e => e.site === siteFilter)

    return query
      ? list.filter(e => `${e.name} ${e.section || ''} ${e.type || ''} ${e.site || ''}`.toLowerCase().includes(query))
      : list
  }, [isSite, isSection, siteRows, sectionRows, allEnclosures, query, composition, siteFilter])

  useEffect(() => {
    setPm(p => ({ ...p, page: 0 }))
  }, [tableView, query, composition, siteFilter])

  // Sheet 1 — the enclosures within the picked site (the ENRICHED list, so the sheet
  // table carries the same ud/ind/grp columns as the page).
  const sheetEnclosures = useMemo(() => {
    if (!enclSheet) return []

    const list = allEnclosures.filter(
      e => e.site === enclSheet.site && (!enclSheet.section || (e.section || 'Unsectioned') === enclSheet.section)
    )
    const sq = sheetQ.trim().toLowerCase()

    return sq ? list.filter(e => e.name.toLowerCase().includes(sq)) : list
  }, [allEnclosures, enclSheet, sheetQ])
  useEffect(() => {
    setSheetQ('')
  }, [enclSheet])
  useEffect(() => {
    setSheetPm(p => ({ ...p, page: 0 }))
  }, [enclSheet, sheetQ])


  if (!housing || !sites.length) return <CardList empty='No site or enclosure data available' />

  const start = pm.page * pm.pageSize
  const pageRows = filtered.slice(start, start + pm.pageSize) as Record<string, any>[]
  const sheetStart = sheetPm.page * sheetPm.pageSize
  const sheetPage = sheetEnclosures.slice(sheetStart, sheetStart + sheetPm.pageSize)

  const countsOf = (r: Record<string, any>) => ({
    male: Number(r.male || 0),
    female: Number(r.female || 0),
    unsexed: Number(r.unsexed || 0)
  })
  const enc = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'enclosure' : 'enclosures'}`

  // Grains this species HAS: sites need >1 site, sections need >1 (site, section) pair;
  // enclosures always. One grain = no tabs, the title carries the count instead.
  const grainTabs = [
    ...(multiSite ? [{ key: 'site' as const, label: 'Sites', count: siteRows.length }] : []),
    ...(multiSection ? [{ key: 'section' as const, label: 'Sections', count: sectionRows.length }] : []),
    { key: 'enclosure' as const, label: 'Enclosures', count: allEnclosures.length }
  ]
  const grainValue = !multiSite && tableView === 'site' ? 'enclosure' : tableView

  // Composition filter belongs to the enclosure grain only (sections aggregate it away) —
  // the kit CategoryFilter drop chip, the ladder vocabulary (user call 2026-09-05).
  const enclFilterCtl = isEncl && compositionOptions.length > 1 && (
    <CategoryFilter fill options={compositionOptions} value={composition} onChange={v => setComposition(v)} placeholder='All compositions' title='Composition' />
  )

  // Site drop chip — section + enclosure grains, multi-site species only.
  const siteFilterCtl = !isSite && multiSite && (
    // THE standard site dropdown (2026-09-02): bottom-sheet picker with per-site counts
    <SiteFilterSelect
      fill
      sites={sites.map(st => ({ site: st.name, caption: `${st.total.toLocaleString()} animals • ${enc(st.enclosures.length)}` }))}
      value={siteFilter}
      onChange={v => setSiteFilter(v)}
      allCaption={`${sites.reduce((n, st) => n + st.total, 0).toLocaleString()} animals`}
    />
  )

  const openAnimals = (site: string, r: Record<string, any>) => setAnimalSheet({ site, enclosure: r.name, counts: countsOf(r) })

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px`, minWidth: 0 }}>
      {/* ONE white header card: the grain tabs (Sites · Sections · Enclosures, with their
          counts) over the control row (drop chips + the expanding search). */}
      {/* Secondary tabs dock under the main tab rail (kit HeaderSubTabs — the Medical grammar). */}
      {grainTabs.length > 1 && (
        <HeaderSubTabs tabs={grainTabs} value={grainValue} onChange={k => setTableView(k as typeof grainValue)} />
      )}
      <ListHeaderCard title={grainTabs.length > 1 ? undefined : 'Enclosures'} count={grainTabs.length > 1 ? undefined : filtered.length}>
        <ListControls
          search={q}
          onSearch={setQ}
          searchPlaceholder={isSite ? 'Search sites…' : isSection ? 'Search sections…' : 'Search enclosures…'}
        >
          {enclFilterCtl}
          {siteFilterCtl}
        </ListControls>
      </ListHeaderCard>

      {/* One card per row: name, ONE quiet line, the Total animals figure, and the FULL
          sex anatomy under the hairline. Site / section → that grain's enclosures sheet;
          enclosure → its animals. */}
      {/* the pick is stated ONCE; the cards apply the Site rule themselves */}
      <AnimalCardScope sitePicked={!!siteFilter}>
        <CardList empty={isSite ? 'No sites match your search' : isSection ? 'No sections match your search' : 'No enclosures match your search'}>
          {pageRows.map(r =>
            isSite || isSection ? (
              // the app shows sections with its site card too (SiteDetails → CustomSiteCard)
              <SiteCard
                key={`${r.site}||${r.name}`}
                name={r.name}
                total={Number(r.total || 0)}
                sections={isSite ? sectionRows.filter(sr => sr.site === r.name).length : undefined}
                enclosures={r.nEncl}
                male={Number(r.male || 0)}
                female={Number(r.female || 0)}
                ud={r.ud}
                ind={r.ind}
                grp={r.grp}
                onClick={() => (isSite ? setEnclSheet({ site: r.name }) : setEnclSheet({ site: r.site, section: r.name }))}
              />
            ) : (
            <EnclosureCard
              key={`${r.site}||${r.name}`}
              name={r.name}
              site={r.site}
              total={Number(r.total || 0)}
              male={Number(r.male || 0)}
              female={Number(r.female || 0)}
              ud={r.ud}
              ind={r.ind}
              grp={r.grp}
              onClick={() =>
                isSection ? setEnclSheet({ site: r.site, section: r.name }) : openAnimals(r.site, r)
              }
            />
            )
          )}
        </CardList>
      </AnimalCardScope>
      <CardPager total={filtered.length} paginationModel={pm} onChange={setPm} />

      {/* Sheet 1 — the enclosures within a picked site / section: search on the ground,
          then one EnclosureCard each (the sheet title already names the site). */}
      <DrillSheet
        open={!!enclSheet}
        onClose={() => setEnclSheet(null)}
        size='xxl'
        title={enclSheet?.section || enclSheet?.site}
        eyebrow={`${enclSheet?.section ? `${enclSheet.site} · ` : ''}${enc(sheetEnclosures.length)}`}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
          <SearchPill ground value={sheetQ} onChange={setSheetQ} placeholder='Search enclosures…' sx={{ width: '100%' }} />
          <CardList empty={sheetQ.trim() ? 'No enclosures match your search' : 'No enclosures for this site'}>
            {sheetPage.map(e => (
              <EnclosureCard
                key={e.name}
                name={e.name}
                total={Number(e.total || 0)}
                male={Number(e.male || 0)}
                female={Number(e.female || 0)}
                ud={e.ud}
                ind={e.ind}
                grp={e.grp}
                onClick={() => enclSheet && openAnimals(enclSheet.site, e)}
              />
            ))}
          </CardList>
          <CardPager total={sheetEnclosures.length} paginationModel={sheetPm} onChange={setSheetPm} scrollTop={false} />
        </Box>
      </DrillSheet>

      {/* Sheet 2 — stacked on top — the animals in one enclosure */}
      <EnclosureAnimalsSheet
        open={!!animalSheet}
        stacked
        site={animalSheet?.site}
        enclosure={animalSheet?.enclosure}
        counts={animalSheet?.counts}
        animals={animals}
        onClose={() => setAnimalSheet(null)}
      />
    </Box>
  )
}

export default HousingTab
