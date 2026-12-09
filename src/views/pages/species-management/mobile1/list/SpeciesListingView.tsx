'use client'

// Mobile V1 (phone, 390px) species listing — 2026-12-09 phone pass of the iPad 3 view.
// StickyFold pins the 16px title row (icon-only Download) + class tabs under the shell bar;
// its fold row (search → Site | IUCN → Filters + one-row chips) hides on scroll down and
// returns on scroll up. Below: the collection strip as a 2 × 2 grid, a results line with
// the Sort picker, the table rows as SpeciesCards, and the CardPager. The iPad landscape
// filter rail is retired here — the filter sheet is the one filter surface.

import React, { useState } from 'react'
import { Box, Button, IconButton, Typography } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import CircularProgress from '@mui/material/CircularProgress'
import SpeciesFilterSheet from 'src/views/pages/species-management/mobile1/SpeciesFilterSheet'
import type { GridColDef } from '@mui/x-data-grid'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import StickyFold from 'src/views/pages/species-management/mobile1/shell/StickyFold'
import { CategoryFilter, SearchPill } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { type MajorFilterRow } from 'src/views/pages/species-management/mobile1/list/SpeciesListMajorFilters'
import SpeciesCard from 'src/views/pages/species-management/mobile1/list/SpeciesCard'
import CardPager from 'src/views/pages/species-management/mobile1/list/CardPager'
import { SortButton } from 'src/views/pages/species-management/mobile1/list/SortSheet'
import AppliedChipsRow from 'src/views/pages/species-management/mobile1/list/AppliedChipsRow'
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

// The kit's underline-tab pattern (MedicalTab status tabs): label + count on a 2.5px
// underline, one row. Phone: the ONE row allowed to scroll sideways — it bleeds to the
// screen edges (cancels the pinned block's padding) so tabs slide out under the edge,
// tighter 20px gaps, 44px tap height, 14px type, 280ms underline/ink transition.
const ClassTabs: React.FC<{
  tabs: { label: string; value: string; count: number }[]
  active: string
  onChange: (v: string) => void
}> = ({ tabs, active, onChange }) => {
  const theme = useTheme()
  const c = theme.palette.customColors as Record<string, string>

  return (
    <Box
      role='tablist'
      sx={{
        display: 'flex',
        alignItems: 'stretch',
        gap: '20px',
        flexWrap: 'nowrap',
        overflowX: 'auto',
        mx: `-${skin.BAR_PAD}px`,
        px: `${skin.BAR_PAD}px`,
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' }
      }}
    >
      {tabs.map(t => {
        const on = t.value === active

        return (
          <Box
            key={t.value}
            role='tab'
            aria-selected={on}
            onClick={() => onChange(t.value)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              height: skin.TAP,
              flexShrink: 0,
              borderBottom: '2.5px solid',
              borderColor: on ? skin.INK : 'transparent',
              cursor: 'pointer',
              transition: skin.phoneTransition(['border-color', 'color']),
              '&:hover': { borderColor: on ? skin.INK : c.OutlineVariant }
            }}
          >
            <Typography
              sx={{ fontSize: `${skin.FS_BODY}px`, fontWeight: 600, color: on ? skin.INK : c.neutralSecondary, whiteSpace: 'nowrap', transition: skin.phoneTransition(['color']) }}
            >
              {t.label}
            </Typography>
            <Typography
              sx={{ fontSize: `${skin.FS_BODY}px`, fontWeight: 700, color: on ? skin.INK : c.Outline, fontVariantNumeric: 'tabular-nums', transition: skin.phoneTransition(['color']) }}
            >
              {t.count.toLocaleString()}
            </Typography>
          </Box>
        )
      })}
    </Box>
  )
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
  // The fold row stays open while the search field holds focus.
  const [searchFocused, setSearchFocused] = useState(false)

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
      <ClassTabs tabs={classTabItems} active={activeClassTab} onChange={handleClassTab} />
    </Box>
  )

  // The Filters pill — anchors the applied-chips row (44px tap, count rides the label).
  const filtersButton = (
    <Button
      startIcon={<Icon icon='mage:filter' color={skin.LIST_GREEN} />}
      onClick={() => setFilterSheetOpen(true)}
      sx={{
        textTransform: 'none',
        fontSize: `${skin.FS_BODY}px`,
        fontWeight: 500,
        color: skin.INK2,
        bgcolor: '#ffffff',
        border: `1px solid ${skin.DROPDOWN_BORDER}`,
        borderRadius: '999px',
        px: '12px',
        whiteSpace: 'nowrap',
        height: skin.TAP,
        ...skin.cardPressSx,
        '&:hover': { bgcolor: skin.ROW_HOVER }
      }}
    >
      Filters{chips.length > 0 ? ` · ${chips.length}` : ''}
    </Button>
  )

  // ── Fold: search (own row) → Site | IUCN (equal) → Filters + one-row chips ──
  const fold = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <Box onFocusCapture={() => setSearchFocused(true)} onBlurCapture={() => setSearchFocused(false)}>
        <SearchPill value={searchValue} onChange={v => (v ? onSearchChange(v) : onSearchClear())} placeholder='Search species…' sx={{ width: '100%' }} />
      </Box>
      <Box sx={skin.equalRowSx}>
        <Box sx={{ minWidth: 0 }}>
          <CategoryFilter
            radius='999px'
            width='100%'
            options={siteOptions}
            value={appliedFilters.Site[0] ?? null}
            onChange={v => onFacetSelect('Site', v)}
            placeholder='All sites'
          />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <CategoryFilter
            radius='999px'
            width='100%'
            options={iucnOptions}
            value={appliedFilters.Conservation[0] ?? null}
            onChange={v => onFacetSelect('Conservation', v)}
            placeholder='All IUCN'
          />
        </Box>
      </Box>
      <AppliedChipsRow chips={chips} onClearAll={onResetAll} leading={filtersButton} />
    </Box>
  )

  const cards = rows as unknown as SpeciesRow[]

  return (
    <Box>
      <StickyFold pinned={pinned} fold={fold} holdOpen={searchFocused} />

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${skin.STACK_GAP}px` }}>
        {statBand}

        {/* Results line — the count of the visible set + the Sort picker (replaces header sorting) */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minWidth: 0 }}>
          <Typography sx={{ ...skin.bodySx, fontWeight: 500, fontVariantNumeric: 'tabular-nums', ...skin.ellipsisSx }}>
            {totalCount.toLocaleString()} species
          </Typography>
          <Box sx={{ minWidth: 0, maxWidth: '60%', display: 'flex' }}>
            <SortButton options={SPECIES_SORTS} value={sortKey} onChange={onSortChange} />
          </Box>
        </Box>

        {/* Species cards — the table rows on the phone; a tap is the old row-click into detail */}
        {loading && cards.length === 0 ? (
          <Box sx={{ ...skin.phoneCardSx, display: 'grid', placeItems: 'center', minHeight: 120 }}>
            <CircularProgress size={24} sx={{ color: skin.LIST_GREEN }} />
          </Box>
        ) : cards.length === 0 ? (
          <Box sx={{ ...skin.phoneCardSx, textAlign: 'center', py: '24px' }}>
            <Typography sx={skin.bodySx}>No species match your filters</Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {cards.map(r => (
              <SpeciesCard
                key={r.species_id ?? r.id}
                row={r}
                onClick={() => onCellClick({ field: 'species_name', row: r as unknown as Record<string, unknown> })}
              />
            ))}
          </Box>
        )}

        <CardPager total={totalCount} paginationModel={paginationModel} onChange={onPaginationChange} />
      </Box>

      {/* Filter sheet — sections mirror the facets (same options + counts). Apply commits the draft. */}
      <SpeciesFilterSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        sections={filterSections.map(s => ({ key: s.key as string, label: s.label, options: s.options }))}
        selected={appliedFilters as unknown as Record<string, string[]>}
        onApply={onApplyFilters}
      />
    </Box>
  )
}

export default SpeciesListingView
