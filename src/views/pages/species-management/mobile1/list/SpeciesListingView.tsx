'use client'

// Mobile V1 (phone, 390px) species listing — 2026-12-09 phone pass of the iPad 3 view.
// StickyFold pins the 16px title row (icon-only Download) + the class tabs (kit TabRail
// 'pill'); its fold row = the ONE ListControls row (Site ▾ · IUCN ▾ · expand search ·
// filter square with the applied count), held open while the search is open. Sort rides
// the filter sheet as a single-choice group (a third drop chip would not fit at 390).
// Below: the collection strip (2 × 2), a results line, each species its own white card
// (CardList), and the CardPager strip card. The filter sheet is the one filter surface.

import React, { useState } from 'react'
import { Box, IconButton, Typography } from '@mui/material'
import CircularProgress from '@mui/material/CircularProgress'
import SpeciesFilterSheet from 'src/views/pages/species-management/mobile1/SpeciesFilterSheet'
import type { GridColDef } from '@mui/x-data-grid'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import StickyFold from 'src/views/pages/species-management/mobile1/shell/StickyFold'
import { CardList, CategoryFilter, ListControls, TabRail } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { type MajorFilterRow } from 'src/views/pages/species-management/mobile1/list/SpeciesListMajorFilters'
import SpeciesCard, { SpeciesCardStats } from 'src/views/pages/species-management/mobile1/list/SpeciesCard'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import {
  SPECIES_SORTS,
  type AnalysisFilter,
  type SpeciesFilters,
  type SpeciesRow,
  type SpeciesSortKey
} from 'src/views/pages/species-management/mobile1/list/speciesListing.utils'

export interface AppliedChip {
  id: string
  label: string
  onRemove: () => void
}

export interface PostureStats {
  species: number
  totalSpecies: number
  animals: number
  sites: number // unique sites across the filtered set
  enclosures: number // enclosures across the filtered set
}

interface SpeciesListingViewProps {
  columns: GridColDef[]
  rows: Record<string, unknown>[]
  totalCount: number
  loading: boolean
  searchValue: string
  onSearchChange: (value: string) => void
  onSearchClear: () => void
  paginationModel: { page: number; pageSize: number }
  onPaginationChange: (model: { page: number; pageSize: number }) => void
  onCellClick: (params: { field: string; row: Record<string, unknown> }) => void
  onDownload: () => void
  isDownloading: boolean
  chips: AppliedChip[]
  onResetAll: () => void
  posture: PostureStats
  filterSections: MajorFilterRow[]
  appliedFilters: SpeciesFilters
  onToggleFacet: (key: keyof SpeciesFilters, value: string) => void
  onApplyFilters: (sel: Record<string, string[]>) => void
  analysis: AnalysisFilter
  analysisYears: number[]
  onAnalysisChange: (next: AnalysisFilter) => void
  classTabs: { label: string; value: string; count: number }[]
  otherClasses: string[]
  classAllCount: number
  classOthersCount: number
  onClassSelect: (values: string[]) => void
  onFacetSelect: (key: keyof SpeciesFilters, value: string | null) => void
  /** Phone "Sort by" (replaces column-header sorting on the cards). */
  sortKey: SpeciesSortKey
  onSortChange: (key: SpeciesSortKey) => void
}

const SpeciesListingView: React.FC<SpeciesListingViewProps> = ({
  rows,
  totalCount,
  loading,
  searchValue,
  onSearchChange,
  onSearchClear,
  paginationModel,
  onPaginationChange,
  onCellClick,
  onDownload,
  isDownloading,
  chips,
  onResetAll,
  posture,
  filterSections,
  appliedFilters,
  onApplyFilters,
  classTabs,
  otherClasses,
  classAllCount,
  classOthersCount,
  onClassSelect,
  onFacetSelect,
  sortKey,
  onSortChange
}) => {
  // Filter sheet (phone bottom sheet). The iPad landscape left rail is retired on the
  // phone — the sheet is the one filter surface (Mobile V1, 2026-12-09).
  const [filterSheetOpen, setFilterSheetOpen] = useState(false)
  // The fold row stays open while the search is open (expanded or holding text).
  const [searchOpen, setSearchOpen] = useState(false)

  // ── Class tabs — All · Birds · Mammals · Reptiles · Others (stakeholder call 2026-08-27).
  // Others is a REAL tab — it filters to every class outside the featured three at once.
  const classTabItems = [
    { label: 'All', value: '__all__', count: classAllCount },
    ...classTabs,
    ...(otherClasses.length > 0 ? [{ label: 'Others', value: '__others__', count: classOthersCount }] : [])
  ]
  const selectedClasses = appliedFilters.Class
  const activeClassTab =
    selectedClasses.length === 0
      ? '__all__'
      : selectedClasses.length === 1 && classTabs.some(t => t.value === selectedClasses[0])
      ? selectedClasses[0]
      : selectedClasses.length > 0 && selectedClasses.every(c => otherClasses.includes(c))
      ? '__others__'
      : '__all__'
  const handleClassTab = (v: string) => onClassSelect(v === '__all__' ? [] : v === '__others__' ? otherClasses : [v])

  // The two always-on dropdowns (stakeholder call: Site + IUCN are the filters that matter
  // — no sheet trip for them). Options come from the same facet rows the sheet uses.
  const siteOptions = (filterSections.find(s => s.key === 'Site')?.options || []).map(o => o.value)
  const iucnOptions = (filterSections.find(s => s.key === 'Conservation')?.options || []).map(o => o.value)

  // ── The collection strip — Species · Animals · Sites · Enclosures, 2 × 2 on the phone.
  const stats = [
    { label: 'Species', value: posture.species },
    { label: 'Animals', value: posture.animals },
    { label: 'Sites', value: posture.sites },
    { label: 'Enclosures', value: posture.enclosures }
  ]

  const statBand = (
    <Box sx={{ ...skin.cardSx, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
      {stats.map((s, i) => (
        <Box
          key={s.label}
          sx={{
            p: `${skin.CARD_PAD}px`,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            borderLeft: i % 2 === 0 ? 'none' : `1px solid ${skin.HAIR}`,
            borderTop: i < 2 ? 'none' : `1px solid ${skin.HAIR}`
          }}
        >
          <Typography
            sx={{ ...skin.subSx, ...skin.ellipsisSx, fontWeight: 600, letterSpacing: skin.TRACK_CAPS, textTransform: 'uppercase' }}
          >
            {s.label}
          </Typography>
          <Typography sx={{ fontSize: '20px', fontWeight: 700, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums', color: skin.VALUE }}>
            {s.value.toLocaleString()}
          </Typography>
        </Box>
      ))}
    </Box>
  )

  // ── Pinned: title row (16px title + icon-only Download) + the class tabs ──
  const pinned = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minHeight: skin.TAP }}>
        <Typography component='h1' sx={{ ...skin.titleSx, ...skin.ellipsisSx }}>
          Species List
        </Typography>
        <IconButton
          onClick={onDownload}
          disabled={isDownloading}
          aria-label={isDownloading ? 'Preparing species report' : 'Download species report'}
          aria-busy={isDownloading}
          sx={{
            width: skin.TAP,
            height: skin.TAP,
            flexShrink: 0,
            border: `1px solid ${skin.HAIR}`,
            bgcolor: '#ffffff',
            ...skin.cardPressSx,
            '&:hover': { bgcolor: skin.ROW_HOVER }
          }}
        >
          {isDownloading ? (
            <CircularProgress size={18} sx={{ color: skin.LIST_GREEN }} />
          ) : (
            <Icon icon='mdi:download-outline' fontSize='1.25rem' color={skin.LIST_GREEN} />
          )}
        </IconButton>
      </Box>
      <TabRail
        variant='pill'
        inset={skin.BAR_PAD}
        tabs={classTabItems.map(t => ({ key: t.value, label: t.label, count: t.count }))}
        value={activeClassTab}
        onChange={handleClassTab}
      />
    </Box>
  )

  // Sort rides the filter sheet as a single-choice group (Site + IUCN already fill the
  // row's two drop-chip slots). Not a filter: left out of the badge and the heading count;
  // a Cancel All lands back on the default order.
  const SORT_KEY = '__sort'
  const sheetSections = [
    { key: SORT_KEY, label: 'Sort by', single: true, uncounted: true, options: SPECIES_SORTS.map(o => ({ value: o.key, label: o.label })) },
    ...filterSections.map(s => ({ key: s.key as string, label: s.label, options: s.options }))
  ]
  const sheetSelected = { ...(appliedFilters as unknown as Record<string, string[]>), [SORT_KEY]: [sortKey] }
  const applySheet = (sel: Record<string, string[]>) => {
    const { [SORT_KEY]: sortSel, ...facets } = sel
    onSortChange(((sortSel || [])[0] as SpeciesSortKey) || 'default')
    onApplyFilters(facets)
  }

  // ── Fold: the ONE controls row — Site ▾ · IUCN ▾ · 🔍 · filter (badge = applied filters) ──
  const fold = (
    <ListControls
      search={searchValue}
      onSearch={v => (v ? onSearchChange(v) : onSearchClear())}
      searchPlaceholder='Search species…'
      onSearchOpenChange={setSearchOpen}
      onFilter={() => setFilterSheetOpen(true)}
      filterCount={chips.length}
    >
      <CategoryFilter fill options={siteOptions} value={appliedFilters.Site[0] ?? null} onChange={v => onFacetSelect('Site', v)} placeholder='All sites' />
      <CategoryFilter
        fill
        options={iucnOptions}
        value={appliedFilters.Conservation[0] ?? null}
        onChange={v => onFacetSelect('Conservation', v)}
        placeholder='All IUCN'
      />
    </ListControls>
  )

  const cards = rows as unknown as SpeciesRow[]

  return (
    <Box>
      <StickyFold pinned={pinned} fold={fold} holdOpen={searchOpen || !!searchValue} />

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
        {statBand}

        {/* Results line — the count of the visible set */}
        <Typography sx={{ ...skin.bodySx, fontWeight: 500, fontVariantNumeric: 'tabular-nums', ...skin.ellipsisSx }}>
          {totalCount.toLocaleString()} species
        </Typography>

        {/* Species cards — each its own white card; a tap is the old row-click into detail */}
        {loading && cards.length === 0 ? (
          <Box sx={{ ...skin.phoneCardSx, display: 'grid', placeItems: 'center', minHeight: 120 }}>
            <CircularProgress size={24} sx={{ color: skin.LIST_GREEN }} />
          </Box>
        ) : (
          <CardList empty='No species match your filters'>
            {cards.map(r => (
              // The app's standard species card as it is + the list's details under one divider
              <SpeciesCard
                key={r.species_id ?? r.id}
                row={r}
                showArrow
                details={<SpeciesCardStats row={r} />}
                onClick={() => onCellClick({ field: 'species_name', row: r as unknown as Record<string, unknown> })}
              />
            ))}
          </CardList>
        )}

        <CardPager total={totalCount} paginationModel={paginationModel} onChange={onPaginationChange} />
      </Box>

      {/* Filter sheet — sections mirror the facets (same options + counts). Apply commits the draft. */}
      <SpeciesFilterSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        sections={sheetSections}
        selected={sheetSelected}
        onApply={applySheet}
        onClearAll={onResetAll}
      />
    </Box>
  )
}

export default SpeciesListingView
