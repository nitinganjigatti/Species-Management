'use client'

// Mobile V1 species detail shell (phone, 390px — 2026-12-09) — the CC SpeciesPage
// grammar. The hero is the ONE dark surface: photo card + identity + glass listing pills,
// the three jump cells in one row of equal thirds, the sex/chipped tag row wrapping
// beneath. The tabs are ONE white track with a sliding emerald pill (scrolls, never
// wraps). Once the in-flow rail scrolls under the shell bar, DetailStickyFold pins the
// rail (+ docked sub-tabs) with a compact identity row that folds on scroll down —
// the StickyFold model. The iPad rail view and its landscape rules are retired here.

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Box, IconButton, Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import {
  HERO_PHOTOS,
  HERO_PHOTO_FRAMES,
  HeaderSubTabsProvider,
  Sheet,
  SheetDrawer,
  SheetHeader,
  SheetRow,
  SheetSearch,
  sheetPaperSx,
  SHEET_PX,
  UnderlineTabs,
  useHeaderSubTabsSlot,
  setDetailJump
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import DetailStickyFold from 'src/views/pages/species-management/mobile1/detail/DetailStickyFold'
import type { SpeciesDetailHeader, SpeciesDetailTab } from 'src/types/species-management/detail'

export interface DetailAlerts {
  up: number
  stable: number
  down: number
  overdue: number
  neverAssessed: number
  gained: number
  lost: number
  underMonitored: number
  thresholdMonths: number
}

interface SpeciesDetailViewProps {
  header?: SpeciesDetailHeader
  speciesId: string
  activeTab: SpeciesDetailTab
  onTabChange: (tab: SpeciesDetailTab) => void
  onBack: () => void
  showEggs?: boolean
  showLiveBirth?: boolean
  alerts?: DetailAlerts | null
  onAlertClick?: (key: string) => void
  children: React.ReactNode
}

/** Drop a trailing parenthetical, e.g. "Endangered (Very High Risk)" → "Endangered". */
const stripParen = (s: string) => s.replace(/\s*\([^)]*\)\s*$/, '').trim()

const BASE_TABS: { labelKey: string; value: SpeciesDetailTab }[] = [
  // Overview HIDDEN for now (user call 2026-09-07) — restore by re-adding
  // { labelKey: 'Overview', value: 'overview' } here + 'overview' in DetailContainer VALID_TABS.
  { labelKey: 'Profile', value: 'profile' },
  { labelKey: 'Ledger', value: 'ledger' },
  { labelKey: 'Population', value: 'population' },
  { labelKey: 'Enclosure Demographics', value: 'pairing' },
  { labelKey: 'Housing', value: 'housing' },
  { labelKey: 'Circle of Life', value: 'circle' },
  { labelKey: 'Assessments', value: 'assessments' },
  { labelKey: 'Medical', value: 'medical' },
  { labelKey: 'Hospital', value: 'hospital' },
  { labelKey: 'Lab Module', value: 'lab' },
  { labelKey: 'Mortality', value: 'mortality' },
  { labelKey: 'Necropsy', value: 'necropsy' }
]

const TAB_ICONS: Record<string, string> = {
  overview: 'mdi:view-dashboard-outline',
  profile: 'mdi:card-account-details-outline',
  ledger: 'mdi:notebook-outline',
  population: 'mdi:paw',
  // Demo review 2026-09-04: the heart read as the retired "pairing" concept — this tab
  // is sex demographics now, so it wears the sex-composition mark.
  pairing: 'mdi:gender-male-female',
  housing: 'mdi:home-outline',
  circle: 'mdi:autorenew',
  assessments: 'mdi:clipboard-check-outline',
  medical: 'mdi:medical-bag',
  hospital: 'mdi:hospital-building',
  lab: 'mdi:flask-outline',
  mortality: 'mdi:grave-stone',
  necropsy: 'mdi:file-search-outline',
  eggs: 'mdi:egg-outline',
  // Live Birth wears the pacifier (user call 2026-09-16; faces/bottle rejected).
  // mdi has no pacifier — icon-park-outline's matches the outline glyph weight.
  livebirth: 'icon-park-outline:pacifier'
}

/* ── the CC tab strip — one white track, a sliding emerald pill ─────────────
   The active pill is ONE element that moves, not a background each tab paints
   for itself. Measured off the active button in a layout effect so the first
   paint never slides; re-measured on tab change and resize. Scrolls, never
   wraps (the ONE sanctioned sideways scroller on phone).
   Mobile V1: 44px tabs, 14px labels, tighter gaps; `flat` drops the track's own
   radius/inset for the full-bleed pinned block. The picked tab is scrolled into
   view by moving the RAIL only — scrollIntoView would also scroll the page. */
const CCTabs: React.FC<{
  tabs: { labelKey: string; value: SpeciesDetailTab }[]
  active: SpeciesDetailTab
  onChange: (tab: SpeciesDetailTab) => void
  /** Opens the tab-navigator sheet — rendered as a STICKY first item so it stays reachable
   *  however far the rail is scrolled (user call 2026-09-02). */
  onMenu?: () => void
  /** Full-bleed variant (inside the pinned block): no track radius / inset stroke. */
  flat?: boolean
}> = ({ tabs, active, onChange, onMenu, flat }) => {
  const railRef = useRef<HTMLDivElement | null>(null)
  const btns = useRef(new Map<string, HTMLElement | null>())
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)
  // true once the rail is horizontally scrolled — tabs are sliding under the menu button
  const [railScrolled, setRailScrolled] = useState(false)

  useLayoutEffect(() => {
    const el = btns.current.get(active)
    if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth })
  }, [active, tabs])

  useEffect(() => {
    const remeasure = () => {
      const el = btns.current.get(active)
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth })
    }
    window.addEventListener('resize', remeasure)
    // The mount-time measurement can land before the webfont swaps in — observe the
    // active button so any size change (font load included) re-syncs the pill.
    const el = btns.current.get(active)
    const ro = typeof ResizeObserver !== 'undefined' && el ? new ResizeObserver(remeasure) : null
    if (ro && el) ro.observe(el)

    // A tab picked at the clipped end of the rail slides itself into view (rail only).
    const rail = railRef.current
    if (rail && el) {
      const menuW = onMenu ? skin.TAP + 8 : 0
      const left = el.offsetLeft - menuW - 8
      const right = el.offsetLeft + el.offsetWidth + 8 - rail.clientWidth
      if (rail.scrollLeft > left) rail.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
      else if (rail.scrollLeft < right) rail.scrollTo({ left: right, behavior: 'smooth' })
    }

    return () => {
      window.removeEventListener('resize', remeasure)
      ro?.disconnect()
    }
  }, [active, onMenu])

  return (
    <Box
      ref={railRef}
      role='tablist'
      onScroll={e => setRailScrolled((e.target as HTMLElement).scrollLeft > 0)}
      sx={{
        position: 'relative',
        display: 'flex',
        gap: '4px',
        overflowX: 'auto',
        borderRadius: flat ? 0 : `${skin.RADIUS}px`,
        backgroundColor: '#ffffff',
        p: '6px',
        boxShadow: flat ? 'none' : skin.TAB_TRACK_INSET,
        // the partly-clipped last tab is the affordance that says there is more
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' },
        WebkitOverflowScrolling: 'touch'
      }}
    >
      {onMenu && (
        <Box
          onClick={onMenu}
          role='button'
          aria-label='All tabs'
          sx={{
            position: 'sticky',
            left: 0,
            zIndex: 2,
            flexShrink: 0,
            width: skin.TAP,
            height: skin.TAP,
            display: 'grid',
            placeItems: 'center',
            mr: '4px',
            cursor: 'pointer',
            // ::before is the button's real surface: it bleeds over the track's 6px padding
            // so no tab peeks through, and carries the scrolled-under shadow.
            '&::before': {
              content: '""',
              position: 'absolute',
              top: -6,
              bottom: -6,
              left: -6,
              right: 0,
              zIndex: -1,
              backgroundColor: '#ffffff',
              borderRadius: flat ? 0 : `${skin.RADIUS}px 0 0 ${skin.RADIUS}px`,
              boxShadow: railScrolled ? '10px 0 12px -8px rgba(0,0,0,0.28)' : 'none',
              transition: skin.phoneTransition(['background-color', 'box-shadow'])
            },
            '&:active::before': { backgroundColor: '#f4f3ef' }
          }}
        >
          <Icon icon='mdi:menu' fontSize='1.25rem' color={skin.TAB_ICON_OFF} />
        </Box>
      )}
      {pill && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            top: '6px',
            bottom: '6px',
            left: `${pill.left}px`,
            width: `${pill.width}px`,
            borderRadius: `${skin.RADIUS}px`,
            backgroundColor: skin.TAB_PILL,
            transition: skin.phoneTransition(['left', 'width'])
          }}
        />
      )}
      {tabs.map(t => {
        const on = t.value === active

        return (
          <Box
            key={t.value}
            ref={(el: HTMLElement | null) => {
              btns.current.set(t.value, el)
            }}
            role='tab'
            aria-selected={on}
            onClick={() => onChange(t.value)}
            sx={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              flexShrink: 0,
              height: skin.TAP,
              px: '12px',
              borderRadius: `${skin.RADIUS}px`,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              fontSize: `${skin.FS_BODY}px`,
              fontWeight: 500,
              color: on ? '#ffffff' : '#55524a',
              ...skin.cardPressSx,
              transition: skin.phoneTransition(['transform', 'color']),
              // the pill fill lives on the sliding pill — this paints only the frame
              // before the first measurement lands
              ...(on && !pill && { backgroundColor: skin.TAB_PILL })
            }}
          >
            <Icon icon={TAB_ICONS[t.value] || 'mdi:circle-small'} fontSize='1rem' color={on ? skin.TAB_ICON_ON : skin.TAB_ICON_OFF} />
            {t.labelKey}
          </Box>
        )
      })}
    </Box>
  )
}

/* ── the docked second-level row — UnderlineTabs attached under the CC track ─
   Scrolls, never wraps. The optional gear is the main track's menu-button anatomy
   MIRRORED: a fixed block at the right end the tabs slide beneath, casting a soft
   leftward shadow while more tabs hide behind it. Phone: 14px labels, 44px taps. */
const DockedSubTabs: React.FC<{
  tabs: { key: string; label: string }[]
  value: string
  onChange: (k: string) => void
  onSettings?: () => void
}> = ({ tabs, value, onChange, onSettings }) => {
  // true while tabs are clipped behind the right edge (→ the gear casts its shadow)
  const [more, setMore] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const measure = () => {
    const el = scrollRef.current
    if (el) setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1)
  }
  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)

    return () => window.removeEventListener('resize', measure)
    // re-measure when the tab set changes (e.g. categories toggled in settings)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabs])

  return (
    <Box sx={{ borderTop: `1px solid ${skin.HAIR}`, display: 'flex', alignItems: 'stretch', bgcolor: '#ffffff' }}>
      <Box
        ref={scrollRef}
        onScroll={measure}
        sx={{
          flex: '1 1 auto',
          minWidth: 0,
          px: `${skin.BAR_PAD}px`,
          // Breathing room on TOP only — the 2.5px accent bar must TOUCH the block's
          // bottom edge, so the tabs' own bottom padding is the gap.
          pt: '6px',
          '& [role="tab"]': { pb: 3, display: 'flex', alignItems: 'flex-end', minHeight: skin.TAP - 6 },
          '& [role="tab"] .MuiTypography-root': { fontSize: `${skin.FS_BODY}px` },
          '& > div': { flexWrap: 'nowrap', gap: 5 },
          display: 'flex',
          overflowX: 'auto',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
          WebkitOverflowScrolling: 'touch'
        }}
      >
        <UnderlineTabs tabs={tabs} value={value} onChange={onChange} />
      </Box>
      {onSettings && (
        <Box
          onClick={onSettings}
          role='button'
          aria-label='Settings'
          sx={{
            flexShrink: 0,
            width: skin.TAP,
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            backgroundColor: '#ffffff',
            boxShadow: more ? '-10px 0 12px -8px rgba(0,0,0,0.28)' : 'none',
            transition: skin.phoneTransition(['background-color', 'box-shadow']),
            '&:active': { backgroundColor: '#f4f3ef' }
          }}
        >
          <Icon icon='mdi:cog-outline' fontSize='1.25rem' color={skin.TAB_ICON_OFF} />
        </Box>
      )}
    </Box>
  )
}

/* Glass pill on the hero (IUCN / CITES) — 12px, wraps with its row, never overflows. */
const heroPillSx = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  maxWidth: '100%',
  minWidth: 0,
  px: '10px',
  py: '4px',
  borderRadius: '999px',
  backgroundColor: 'rgba(255,255,255,0.10)',
  border: '1px solid rgba(255,255,255,0.18)'
} as const

const SpeciesDetailView: React.FC<SpeciesDetailViewProps> = ({
  header,
  speciesId,
  activeTab,
  onTabChange,
  onBack,
  showEggs,
  showLiveBirth,
  children
}) => {
  const h = header

  // Docked second-level tabs (user call 2026-09-05): a screen publishes its sub-tabs via
  // <HeaderSubTabs> (Medical, Assessments) and the shell paints them here, attached
  // under the main tab track with a hairline between — one navigation block.
  const subTabsSlot = useHeaderSubTabsSlot()
  const subTabsRow = subTabsSlot.spec ? (
    <DockedSubTabs
      tabs={subTabsSlot.spec.tabs}
      value={subTabsSlot.spec.value}
      onChange={subTabsSlot.onChange}
      onSettings={subTabsSlot.spec.hasSettings ? subTabsSlot.onSettings : undefined}
    />
  ) : null

  // Tab-navigator sheet (menu button in the rail): all tabs, searchable, tap to jump.
  const [navOpen, setNavOpen] = useState(false)
  const [navQ, setNavQ] = useState('')
  const openNav = () => {
    setNavQ('')
    setNavOpen(true)
  }

  // Pinned block (Mobile V1 — the StickyFold model): engages exactly when the in-flow
  // tab rail crosses the pin line under the shell bar. The pin line is MEASURED off the
  // sticky wrapper itself (its top once stuck), so safe-area insets need no arithmetic.
  const tabsAnchorRef = useRef<HTMLDivElement | null>(null)
  const pinRef = useRef<HTMLDivElement | null>(null)
  const [pinned, setPinned] = useState(false)
  useEffect(() => {
    const onScroll = () => {
      const anchor = tabsAnchorRef.current
      const pin = pinRef.current
      // y > 0 guard: at the very top nothing may pin, whatever first paint measures.
      setPinned(window.scrollY > 0 && !!anchor && !!pin && anchor.getBoundingClientRect().top <= pin.getBoundingClientRect().top + 1)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // Breeding tab slot after Circle of Life: Eggs for egg-layers, Live Birth for mammals.
  const TABS = BASE_TABS.flatMap(t =>
    t.value === 'circle'
      ? [
          t,
          ...(showEggs ? [{ labelKey: 'Eggs', value: 'eggs' as SpeciesDetailTab }] : []),
          ...(showLiveBirth ? [{ labelKey: 'Live Birth', value: 'livebirth' as SpeciesDetailTab }] : [])
        ]
      : [t]
  )

  const m = h?.males ?? 0
  const f = h?.females ?? 0

  // Banner stat cells — THREE (user call 2026-08-28): Animals = antzNotes80 yellow,
  // Site = PrimaryContainer green, Enclosure = Secondary teal. Every cell is a JUMP
  // (user call 2026-09-07): Animals → Population; Site/Enclosure → Housing on that view.
  const bannerCells: { label: string; value: string; color: string; onTap: () => void }[] = [
    { label: 'Animals', value: (h?.total ?? 0).toLocaleString(), color: skin.BANNER_YELLOW, onTap: () => onTabChange('population') },
    {
      label: 'Site',
      value: (h?.sites ?? 0).toLocaleString(),
      color: skin.BANNER_GREEN,
      onTap: () => {
        setDetailJump({ kind: 'housingView', view: 'site' })
        onTabChange('housing')
      }
    },
    {
      label: 'Enclosure',
      value: (h?.enclosures ?? 0).toLocaleString(),
      color: skin.BANNER_TEAL,
      onTap: () => {
        setDetailJump({ kind: 'housingView', view: 'enclosure' })
        onTabChange('housing')
      }
    }
  ]

  // Species with a real hero photo — everything else gets the antz logomark card.
  const heroPhoto = HERO_PHOTOS[String(speciesId)]

  // Photo SLIDER (user call 2026-09-07): swipe / dot-tap between frames; the banner
  // backdrop follows the active frame's crop with a slow object-position glide.
  const heroFrames = HERO_PHOTO_FRAMES[String(speciesId)] ?? (heroPhoto ? [heroPhoto] : [])
  const [heroIdx, setHeroIdx] = useState(0)
  useEffect(() => setHeroIdx(0), [speciesId])
  const activeFrame = heroFrames[Math.min(heroIdx, heroFrames.length - 1)] ?? heroPhoto
  const dragX = useRef<number | null>(null)
  const heroSwipeStart = (e: React.PointerEvent) => {
    dragX.current = e.clientX
  }
  const heroSwipeEnd = (e: React.PointerEvent) => {
    if (dragX.current == null) return
    const d = e.clientX - dragX.current
    dragX.current = null
    if (d < -30) setHeroIdx(i => Math.min(heroFrames.length - 1, i + 1))
    else if (d > 30) setHeroIdx(i => Math.max(0, i - 1))
  }

  // The IUCN pill's dot carries the Red List category's own published fill.
  const iucnName = h?.iucnStatus ? stripParen(h.iucnStatus) : ''
  const iucnEntry = skin.RED_LIST.find(r => r.name === iucnName)

  // Sex / chipped tag pills — sex pills JUMP to Enclosure Demographics with the
  // composition chip pre-applied (user call 2026-09-07); Chipped stays inert.
  const tagPills = [
    { text: `M - ${m.toLocaleString()}`, color: skin.BANNER_TAG_MALE, comp: 'Male' },
    { text: `F - ${f.toLocaleString()}`, color: skin.BANNER_TAG_FEMALE, comp: 'Female' },
    ...((h?.total ?? 0) - m - f > 0
      ? [{ text: `U - ${((h?.total ?? 0) - m - f).toLocaleString()}`, color: skin.BANNER_TAG_UNSEXED, comp: 'Undetermined' }]
      : []),
    ...(typeof h?.chippedPct === 'number'
      ? [
          {
            // 100% stands alone; anything less carries the (derived) head-count too.
            text:
              h.chippedPct >= 100
                ? 'Chipped - 100%'
                : `Chipped - ${h.chippedPct}% (${Math.round(((h?.total ?? 0) * h.chippedPct) / 100).toLocaleString()})`,
            color: skin.INK2
          }
        ]
      : [])
  ] as { text: string; color: string; comp?: string }[]

  const PHOTO = 96

  return (
    <HeaderSubTabsProvider value={subTabsSlot.ctxValue}>
    <Box>
      {/* Pinned block — appears once the in-flow rail scrolls under the shell bar:
          compact identity row (folds on scroll down) + the rail + docked sub-tabs. */}
      <DetailStickyFold
        ref={pinRef}
        show={pinned}
        fold={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, pl: '4px', pr: `${skin.BAR_PAD}px`, borderBottom: `1px solid ${skin.HAIR}` }}>
            <IconButton onClick={onBack} aria-label='Back' sx={{ width: skin.TAP, height: skin.TAP, flexShrink: 0, color: skin.INK2 }}>
              <Icon icon='mdi:arrow-left' />
            </IconButton>
            <Typography sx={{ ...skin.titleSx, ...skin.ellipsisSx }}>{h?.commonName || `Species #${speciesId}`}</Typography>
          </Box>
        }
        pinned={
          <>
            <CCTabs tabs={TABS} active={activeTab} onChange={onTabChange} onMenu={openNav} flat />
            {subTabsRow}
          </>
        }
      />

      {/* ── The hero BANNER, phone layout (Mobile V1): photo card + identity side by side,
          the three jump cells in one row of equal thirds, the tag row wrapping beneath.
          Same gradient + ghosted species photo as the Figma 23:471 banner. ── */}
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: `${skin.RADIUS}px`,
          background: skin.BANNER_GRAD,
          p: `${skin.CARD_PAD}px`,
          mb: `${skin.STACK_GAP}px`,
          display: 'flex',
          flexDirection: 'column',
          gap: `${skin.CARD_PAD}px`
        }}
      >
        {heroPhoto && (
          <>
            <Box
              component='img'
              src={activeFrame.src}
              alt=''
              aria-hidden
              sx={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: activeFrame.bgPos,
                transition: `object-position 700ms ${skin.EASE}`
              }}
            />
            <Box sx={{ position: 'absolute', inset: 0, background: skin.BANNER_GRAD_SCRIM }} />
          </>
        )}

        {/* Row 1 — photo card + name / binomial / listing pills */}
        <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: `${skin.CARD_PAD}px`, minWidth: 0 }}>
          <Box
            sx={{
              position: 'relative',
              flexShrink: 0,
              overflow: 'hidden',
              backgroundColor: heroPhoto ? '#ffffff' : 'transparent',
              boxShadow: skin.BANNER_PHOTO_SHADOW,
              width: PHOTO,
              height: PHOTO,
              borderRadius: `${skin.RADIUS}px`
            }}
          >
            {heroPhoto ? (
              <>
                <Box
                  onPointerDown={heroSwipeStart}
                  onPointerUp={heroSwipeEnd}
                  onPointerCancel={() => (dragX.current = null)}
                  sx={{ position: 'absolute', inset: 0, overflow: 'hidden', touchAction: 'pan-y', cursor: heroFrames.length > 1 ? 'grab' : 'default' }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      width: '100%',
                      height: '100%',
                      transform: `translateX(-${heroIdx * 100}%)`,
                      transition: 'transform 480ms cubic-bezier(0.22, 0.9, 0.26, 1)'
                    }}
                  >
                    {heroFrames.map((fr, i) => (
                      <Box
                        key={i}
                        component='img'
                        src={fr.src}
                        alt={i === 0 ? h?.commonName || 'Species' : ''}
                        draggable={false}
                        sx={{ flex: '0 0 100%', width: '100%', height: '100%', objectFit: 'cover', objectPosition: fr.bgPos }}
                      />
                    ))}
                  </Box>
                </Box>
                {heroFrames.length > 1 && (
                  <Box sx={{ position: 'absolute', bottom: 2, left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 2 }}>
                    {heroFrames.map((_, i) => (
                      // padded hit area around each 6px dot (swipe is the primary gesture)
                      <Box
                        key={i}
                        onClick={e => {
                          e.stopPropagation()
                          setHeroIdx(i)
                        }}
                        role='button'
                        aria-label={`Photo ${i + 1}`}
                        sx={{ p: '6px 3px', cursor: 'pointer', display: 'flex' }}
                      >
                        <Box
                          sx={{
                            height: 6,
                            borderRadius: '999px',
                            width: i === heroIdx ? 16 : 6,
                            backgroundColor: '#ffffff',
                            opacity: i === heroIdx ? 0.95 : 0.55,
                            boxShadow: '0 1px 4px rgba(0,0,0,0.35)',
                            transition: skin.phoneTransition(['width', 'opacity'])
                          }}
                        />
                      </Box>
                    ))}
                  </Box>
                )}
              </>
            ) : (
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  display: 'grid',
                  placeItems: 'center',
                  // no-photo card: a glass portrait with a soft mint spotlight behind the logomark
                  backgroundColor: 'rgba(255,255,255,0.10)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: `${skin.RADIUS}px`,
                  backgroundImage: `radial-gradient(circle at 50% 44%, ${skin.HERO_MINT}59 0%, transparent 68%)`
                }}
              >
                <Box
                  component='img'
                  src='/images/branding/Antz_logomark_h_color.svg'
                  alt=''
                  sx={{ width: '52%', opacity: 0.95, filter: 'brightness(0) invert(1) drop-shadow(0 6px 18px rgba(0,0,0,0.30))' }}
                />
              </Box>
            )}
          </Box>

          <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {/* the species name may take two lines on a phone, then ellipsis */}
            <Typography
              sx={{
                ...skin.titleSx,
                color: '#ffffff',
                overflow: 'hidden',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflowWrap: 'anywhere'
              }}
            >
              {h?.commonName || `Species #${speciesId}`}
            </Typography>
            {h?.scientificName && (
              <Typography sx={{ ...skin.bodySx, color: '#ffffff', opacity: 0.85, ...skin.ellipsisSx }}>{h.scientificName}</Typography>
            )}
            {(h?.iucnStatus || h?.citesAppendix) && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px', mt: '2px', minWidth: 0 }}>
                {h?.iucnStatus && (
                  <Box title={iucnName} sx={heroPillSx}>
                    {iucnEntry && (
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          flexShrink: 0,
                          borderRadius: '50%',
                          bgcolor: iucnEntry.fill,
                          boxShadow: iucnEntry.outline ? `inset 0 0 0 1px ${iucnEntry.outline}` : undefined
                        }}
                      />
                    )}
                    <Typography sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 500, lineHeight: 1.3, color: '#ffffff', ...skin.ellipsisSx }}>
                      IUCN · {iucnEntry?.code || iucnName}
                    </Typography>
                  </Box>
                )}
                {h?.citesAppendix && (
                  <Box sx={heroPillSx}>
                    <Typography sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 500, lineHeight: 1.3, color: '#ffffff', ...skin.ellipsisSx }}>
                      CITES · {stripParen(h.citesAppendix)}
                    </Typography>
                  </Box>
                )}
              </Box>
            )}
          </Box>
        </Box>

        {/* Row 2 — the three jump cells, equal thirds, one row */}
        <Box
          sx={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            borderRadius: `${skin.RADIUS}px`,
            overflow: 'hidden'
          }}
        >
          {bannerCells.map((c, i) => (
            <Box
              key={c.label}
              onClick={c.onTap}
              role='button'
              sx={{
                minWidth: 0,
                minHeight: 64,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                px: 1,
                py: '10px',
                backgroundColor: skin.BANNER_CELL,
                borderRight: i < bannerCells.length - 1 ? `1px solid ${skin.BANNER_CELL_HAIR}` : 'none',
                cursor: 'pointer',
                transition: skin.phoneTransition(['filter']),
                '&:active': { filter: 'brightness(1.2)' }
              }}
            >
              <Typography sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 400, lineHeight: 1.3, color: '#ffffff', opacity: 0.78, maxWidth: '100%', ...skin.ellipsisSx }}>
                {c.label}
              </Typography>
              <Typography sx={{ fontSize: '22px', fontWeight: 700, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums', color: c.color, maxWidth: '100%', ...skin.ellipsisSx }}>
                {c.value}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* Row 3 — tag pills; the row WRAPS (never scrolls sideways). Each pill's hit
            area is padded out to the 44px tap floor without growing the pill. */}
        <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', minWidth: 0 }}>
          {tagPills.map(t => (
            <Box
              key={t.text}
              onClick={
                t.comp
                  ? () => {
                      setDetailJump({ kind: 'pairingComposition', composition: t.comp as string })
                      onTabChange('pairing')
                    }
                  : undefined
              }
              role={t.comp ? 'button' : undefined}
              sx={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                maxWidth: '100%',
                height: 32,
                px: '12px',
                borderRadius: '999px',
                backgroundColor: skin.ROW_HOVER,
                border: `1px solid ${skin.HAIR}`,
                ...(t.comp && {
                  cursor: 'pointer',
                  transition: skin.phoneTransition(['background-color']),
                  '&:active': { backgroundColor: '#ffffff' },
                  '&::after': { content: '""', position: 'absolute', left: 0, right: 0, top: -6, bottom: -6 }
                })
              }}
            >
              <Typography sx={{ fontSize: `${skin.FS_BODY}px`, fontWeight: 700, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums', color: t.color, ...skin.ellipsisSx }}>
                {t.text}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* In-flow tab rail — the ref anchors the pinned-block trigger. The container
          carries the white ground + radius + inset stroke so a screen's docked sub-tabs
          attach below the track as ONE block. */}
      <Box
        ref={tabsAnchorRef}
        sx={{
          mb: `${skin.STACK_GAP}px`,
          backgroundColor: '#ffffff',
          borderRadius: `${skin.RADIUS}px`,
          boxShadow: skin.TAB_TRACK_INSET,
          overflow: 'hidden',
          '& > div[role="tablist"]': { boxShadow: 'none' }
        }}
      >
        <CCTabs tabs={TABS} active={activeTab} onChange={onTabChange} onMenu={openNav} />
        {subTabsRow}
      </Box>

      {/* Active tab content */}
      <Box sx={{ minWidth: 0 }}>{children}</Box>

      {/* Tab navigator — the rail's menu button opens every tab as a searchable list. */}
      <SheetDrawer open={navOpen} onClose={() => setNavOpen(false)} PaperProps={{ sx: sheetPaperSx('md') }}>
        <Sheet>
          {/* No leading icon chip — with one it reads as the first list item, not a header
              (user call 2026-09-02). Title + count line only. */}
          <SheetHeader title='All Tabs' stats={[{ label: 'Tabs', value: TABS.length }]} onClose={() => setNavOpen(false)} />
          <SheetSearch value={navQ} onChange={setNavQ} placeholder='Search tabs…' />
          <Box sx={{ flex: 1, overflowY: 'auto', px: SHEET_PX, pb: 3, mt: 1 }}>
            {TABS.filter(t => !navQ.trim() || t.labelKey.toLowerCase().includes(navQ.trim().toLowerCase())).map(
              (t, i, arr) => {
                const on = t.value === activeTab

                return (
                  <SheetRow
                    key={t.value}
                    icon={TAB_ICONS[t.value] || 'mdi:circle-small'}
                    title={t.labelKey}
                    trailing={on ? <Icon icon='mdi:check-circle' fontSize='1.4rem' color={skin.ACCENT_FILL} /> : undefined}
                    last={i === arr.length - 1}
                    onClick={() => {
                      onTabChange(t.value)
                      setNavOpen(false)
                    }}
                  />
                )
              }
            )}
          </Box>
        </Sheet>
      </SheetDrawer>
    </Box>
    </HeaderSubTabsProvider>
  )
}

export default SpeciesDetailView
