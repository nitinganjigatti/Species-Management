'use client'

// iPad 3 fork of the Diet-module filter (CustomFilterDrawer + SpeciesManagementFilterDrawer2
// merged into ONE generic component) — the single filter surface for the whole iPad tree:
// species listing "Filters" AND detail-tab "Other Filters" both open this. UI is a straight
// copy of the Diet filter (left menu rail w/ badges, search, Select all, checkbox list w/
// counts, Cancel All / Apply Filter footer); geometry comes from the kit SheetDrawer
// (portrait = full-width 88dvh bottom sheet w/ grab handle, landscape = right side sheet).
// Originals in src/components/drawers + src/components/species-management stay untouched.
// Mobile V1 phone pass (2026-12-09): ≤ 90vh (kit bottom sheet is 88dvh), head/body/footer
// on BAR_PAD 16, a narrower 128px menu so the option pane survives 390px, every row ≥ 44px,
// labels ellipsize (never sideways), footer buttons equal-width and pinned visible.

import React, { useEffect, useMemo, useState } from 'react'
import { Box, Button, Checkbox, Divider, IconButton, List, ListItemButton, ListItemText, Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'
import Search from 'src/views/utility/Search'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { SheetDrawer } from 'src/views/pages/species-management/mobile1/detail/detailUi'

export interface FilterSheetOption {
  value: string
  label: string
  /** Omit for options that aren't counts (e.g. sort keys). */
  count?: number
}

export interface FilterSheetSection {
  key: string
  label: string
  options: FilterSheetOption[]
  /** SINGLE-choice section (e.g. a duration/period facet): picking an option replaces
   *  the selection, tapping the selected one keeps it, and Select all is hidden. */
  single?: boolean
  /** Single sections only: tapping the picked option clears it (back to "all") — for a
   *  one-of-N FILTER (e.g. Hospital), as opposed to a required choice like Sort. */
  clearable?: boolean
  /** Not a filter (e.g. a Sort group): left out of the heading count. */
  uncounted?: boolean
}

interface SpeciesFilterSheetProps {
  open: boolean
  onClose: () => void
  title?: string
  sections: FilterSheetSection[]
  /** Optional LIVE sections — recomputed from the staged DRAFT on every change, so facet
   *  options and counts react to picks BEFORE Apply (e.g. Ledger's Transfer In/Out
   *  appearing the moment a Site is staged). Falls back to the static `sections`. */
  resolveSections?: (draft: Record<string, string[]>) => FilterSheetSection[]
  /** Applied selection per section key — the sheet stages a draft and commits on Apply. */
  selected: Record<string, string[]>
  onApply: (selected: Record<string, string[]>) => void
  /** Filters held OUTSIDE the sheet's sections that the screen's filter badge counts (e.g. a
   *  Site drop chip, an alert): Cancel All stages their reset too, committed on Apply. */
  onClearAll?: () => void
}

/** Section menu width — narrow enough that the option pane keeps ~200px at 390px. */
const MENU_W = 128

const SpeciesFilterSheet: React.FC<SpeciesFilterSheetProps> = ({
  open,
  onClose,
  title = 'Filter',
  sections,
  resolveSections,
  selected,
  onApply,
  onClearAll
}) => {
  const [selectedMenu, setSelectedMenu] = useState<string>(sections[0]?.key || '')
  const [searchQuery, setSearchQuery] = useState('')
  const [draft, setDraft] = useState<Record<string, string[]>>({})
  // Cancel All pressed in this visit — Apply then also clears the outside filters.
  const [clearOutside, setClearOutside] = useState(false)

  useEffect(() => {
    if (open) {
      setDraft({ ...selected })
      setClearOutside(false)
      setSearchQuery('')
      setSelectedMenu(prev => (sections.some(s => s.key === prev) ? prev : sections[0]?.key || ''))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Live mode recomputes the whole section list from the staged draft each change.
  const allSections = resolveSections ? resolveSections(draft) : sections
  const section = allSections.find(s => s.key === selectedMenu) || allSections[0]
  const draftFor = (key: string) => draft[key] || []

  const currentOptions = useMemo(() => {
    const opts = section?.options || []
    if (!searchQuery) return opts

    return opts.filter(o => o.label.toLowerCase().includes(searchQuery.toLowerCase()))
  }, [section, searchQuery])

  const toggleOption = (value: string) => {
    if (!section) return
    setDraft(prev => {
      if (section.single) {
        const picked = (prev[section.key] || []).includes(value)

        return { ...prev, [section.key]: picked && section.clearable ? [] : [value] }
      }
      const cur = prev[section.key] || []
      const next = cur.includes(value) ? cur.filter(v => v !== value) : [...cur, value]

      return { ...prev, [section.key]: next }
    })
  }

  const allVisibleSelected = !!section && currentOptions.length > 0 && currentOptions.every(o => draftFor(section.key).includes(o.value))

  const handleSelectAll = () => {
    if (!section) return
    setDraft(prev => {
      const values = currentOptions.map(o => o.value)
      const cur = prev[section.key] || []
      const allSel = values.every(v => cur.includes(v))
      const next = allSel ? cur.filter(v => !values.includes(v)) : Array.from(new Set([...cur, ...values]))

      return { ...prev, [section.key]: next }
    })
  }

  const handleCancelAll = () => {
    setDraft({})
    setClearOutside(true)
  }

  const handleApply = () => {
    if (clearOutside) onClearAll?.()
    onApply(draft)
    onClose()
  }

  const totalCount = allSections.reduce((n, s) => n + (s.uncounted ? 0 : draftFor(s.key).length), 0)
  const heading = totalCount > 0 ? `${title} - ${totalCount}` : title

  return (
    <SheetDrawer
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 560 },
            maxHeight: '90vh',
            backgroundColor: '#ffffff',
            display: 'flex',
            flexDirection: 'column'
          }
        }
      }}
    >
      {/* Header (copy of CustomFilterDrawer) */}
      <Box
        sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', pl: `${skin.BAR_PAD}px`, pr: '8px', py: '4px', flexShrink: 0 }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <Icon icon='mage:filter' fontSize={20} color={skin.LIST_GREEN} style={{ flexShrink: 0 }} />
          <Typography sx={{ ...skin.titleSx, ...skin.ellipsisSx }}>{heading}</Typography>
        </Box>
        <IconButton onClick={onClose} aria-label='Close' sx={{ width: skin.TAP, height: skin.TAP, flexShrink: 0 }}>
          <Icon icon='mdi:close' />
        </IconButton>
      </Box>

      {/* Content — left menu rail + option panel */}
      <Box sx={{ display: 'flex', flexDirection: 'row', flex: 1, overflow: 'hidden', px: `${skin.BAR_PAD}px`, minHeight: 0 }}>
        <Box sx={{ width: MENU_W, flexShrink: 0, overflowY: 'auto', overscrollBehavior: 'contain', pr: '8px' }}>
          <List sx={{ p: 0 }}>
            {allSections.map(s => (
              <ListItemButton
                key={s.key}
                onClick={() => {
                  setSelectedMenu(s.key)
                  setSearchQuery('')
                }}
                sx={{
                  minHeight: skin.TAP,
                  px: '8px',
                  py: '6px',
                  fontWeight: 400,
                  borderRadius: `${skin.RADIUS}px`,
                  mb: 0.5,
                  transition: skin.phoneTransition(['background-color']),
                  backgroundColor: selectedMenu === s.key ? skin.mixOverWhite(skin.LIST_GREEN, 0.1) : 'transparent',
                  '&:hover': {
                    backgroundColor: selectedMenu === s.key ? skin.mixOverWhite(skin.LIST_GREEN, 0.13) : skin.ROW_HOVER
                  }
                }}
              >
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      <Typography
                        sx={{
                          fontSize: `${skin.FS_BODY}px`,
                          lineHeight: 1.3,
                          fontWeight: selectedMenu === s.key ? 600 : 400,
                          color: selectedMenu === s.key ? skin.LIST_GREEN : skin.INK2,
                          minWidth: 0,
                          overflowWrap: 'anywhere'
                        }}
                      >
                        {s.label}
                      </Typography>
                      {draftFor(s.key).length > 0 && (
                        <Box
                          sx={{
                            ml: 'auto',
                            flexShrink: 0,
                            minWidth: 20,
                            height: 20,
                            px: '4px',
                            borderRadius: '999px',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: `${skin.FS_SUB}px`,
                            fontWeight: 600,
                            bgcolor: skin.LIST_GREEN,
                            color: '#ffffff'
                          }}
                        >
                          {draftFor(s.key).length}
                        </Box>
                      )}
                    </Box>
                  }
                  sx={{ my: 0, '& .MuiListItemText-primary': { fontSize: `${skin.FS_BODY}px` } }}
                />
              </ListItemButton>
            ))}
          </List>
        </Box>

        <Box sx={{ width: '100%', borderLeft: `1px solid ${skin.HAIR}`, pl: `${skin.CARD_PAD}px`, flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 }}>
            <Box sx={{ mb: '8px' }}>
              <Search
                value={searchQuery}
                placeholder={`Search ${(section?.label || '').toLowerCase()}...`}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                onClear={() => setSearchQuery('')}
                borderRadius='999px'
                backgroundColor={skin.FIELD_BG}
                textFielsSX={{
                  '& .MuiInputBase-root': { height: skin.TAP, fontSize: `${skin.FS_BODY}px` },
                  '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                  '& .MuiInputBase-root.Mui-focused': { boxShadow: `0 0 0 2px ${skin.FOCUS_RING}` }
                }}
              />
            </Box>
            <Box sx={{ flex: 1, overflowY: 'auto', overscrollBehavior: 'contain', minWidth: 0 }}>
              {currentOptions.length > 0 ? (
                <>
                  {/* The WHOLE row is the tap target (checkbox alone is a fiddly
                      target on glass); the checkbox stops propagation so a direct
                      tap on it doesn't toggle twice. Single-choice sections have no
                      Select all — exactly one option holds at a time. */}
                  {!section?.single && (
                    <>
                      <Box
                        onClick={handleSelectAll}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          minHeight: skin.TAP,
                          mb: '4px',
                          cursor: 'pointer',
                          borderRadius: `${skin.RADIUS}px`,
                          ...skin.cardPressSx,
                          '&:hover': { bgcolor: skin.ROW_HOVER }
                        }}
                      >
                        <Checkbox
                          checked={allVisibleSelected}
                          indeterminate={!!section && draftFor(section.key).length > 0 && !allVisibleSelected}
                          onChange={handleSelectAll}
                          onClick={e => e.stopPropagation()}
                          sx={{ color: skin.DASH_INK, '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: skin.LIST_GREEN } }}
                        />
                        <Typography sx={{ ...skin.bodySx, color: skin.MUTED }}>
                          Select all
                        </Typography>
                      </Box>
                      <Divider sx={{ mb: '4px', borderColor: skin.HAIR }} />
                    </>
                  )}
                  <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                    {currentOptions.map(opt => (
                      <Box
                        key={opt.value}
                        onClick={() => toggleOption(opt.value)}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          minHeight: skin.TAP,
                          minWidth: 0,
                          cursor: 'pointer',
                          borderRadius: `${skin.RADIUS}px`,
                          pr: '4px',
                          ...skin.cardPressSx,
                          '&:hover': { bgcolor: skin.ROW_HOVER }
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
                          <Checkbox
                            checked={!!section && draftFor(section.key).includes(opt.value)}
                            onChange={() => toggleOption(opt.value)}
                            onClick={e => e.stopPropagation()}
                            sx={{ color: skin.DASH_INK, '&.Mui-checked': { color: skin.LIST_GREEN } }}
                          />
                          <Typography sx={{ ...skin.bodySx, ...skin.ellipsisSx }}>{opt.label}</Typography>
                        </Box>
                        {opt.count != null && (
                          <Typography sx={{ ...skin.subSx, flexShrink: 0, ml: '8px', fontVariantNumeric: 'tabular-nums' }}>
                            {opt.count.toLocaleString()}
                          </Typography>
                        )}
                      </Box>
                    ))}
                  </Box>
                </>
              ) : (
                <Typography sx={{ ...skin.bodySx, color: skin.FAINT, textAlign: 'center', py: 4 }}>
                  No options found
                </Typography>
              )}
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Footer (copy of CustomFilterDrawer) */}
      <Box
        sx={{
          ...skin.equalRowSx,
          bgcolor: '#ffffff',
          borderTop: `1px solid ${skin.HAIR}`,
          px: `${skin.BAR_PAD}px`,
          pt: `${skin.CARD_PAD}px`,
          pb: `calc(env(safe-area-inset-bottom) + ${skin.CARD_PAD}px)`,
          flexShrink: 0
        }}
      >
        {/* color='inherit' / variant='contained' keep these off the theme's
            text-primary hover rule (primary @ 8% — a pale wash that outranks
            a plain sx '&:hover' and washed the CTA out). */}
        <Button
          fullWidth
          color='inherit'
          onClick={handleCancelAll}
          sx={{
            textTransform: 'none',
            fontSize: `${skin.FS_BODY}px`,
            fontWeight: 600,
            height: skin.TAP,
            borderRadius: '999px',
            color: skin.INK2,
            border: `1px solid ${skin.TRACK}`,
            ...skin.cardPressSx,
            '&:hover': { bgcolor: skin.ROW_HOVER }
          }}
        >
          Cancel All
        </Button>
        <Button
          fullWidth
          variant='contained'
          disableElevation
          onClick={handleApply}
          sx={{
            textTransform: 'none',
            fontSize: `${skin.FS_BODY}px`,
            fontWeight: 600,
            height: skin.TAP,
            borderRadius: '999px',
            color: '#ffffff',
            bgcolor: skin.LIST_GREEN,
            ...skin.cardPressSx,
            '&:hover': { bgcolor: skin.ACCENT_INK, color: '#ffffff' }
          }}
        >
          Apply Filter
        </Button>
      </Box>
    </SheetDrawer>
  )
}

export default SpeciesFilterSheet
