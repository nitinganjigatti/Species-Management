'use client'

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Skeleton from '@mui/material/Skeleton'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import { useTranslation } from 'react-i18next'

import Icon from 'src/@core/components/icon'
import { getAnimalCardInfo } from 'src/lib/api/housing/animal'

// Web port of mobile's NewAnimalCustomCard as rendered in TagsHistory
// (components/NewAnimalCustomCard.tsx): a collapsed row (image + AAID / IDs /
// names / Encl) that expands on image tap into a full-width banner (AAID + Age /
// Weight pills) with the full details below. Sizes, colours and fade windows
// follow mobile; its spring (damping 18, stiffness 90, mass 1.1 ≈ 0.5s, near
// critically damped) is approximated with a 500ms ease-out curve.

const IMAGE_COLLAPSED = 100 // Species Management (user call 2026-12-11); app default 115
// App: cards with an extra row (mortality date, necropsy) grow taller (115 → 150); ours
// scales the same step (100 → 130) whenever the collapsed text needs a 5th row.
const IMAGE_COLLAPSED_TALL = 130
// CONDITION — a mortality card takes the app's mortality photo WIDTH (NewAnimalCustomCard
// phone: 115); its height is elastic to the text (user call 2026-12-12).
const MORTALITY_W = 115
const IMAGE_HEIGHT_EXPANDED = 150
const GAP = 8 // Spacing.small
const MAX_IDENTIFIERS = 5
const DURATION = 500
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const FALLBACK_IMAGE = '/images/branding/Antz_logomark_h_color.svg'

// Mobile assets/Expand_icon.svg (white corners) and shrink-svgrepo-com.svg (stroke).
const ExpandIcon = ({ color, shadow }: { color: string; shadow: string }) => (
  <svg width={16} height={16} viewBox='0 0 24 24' fill='none' style={{ filter: `drop-shadow(0 4px 2px ${shadow})` }}>
    <path
      d='M19 9C18.4 9 18 9.4 18 10V14H14C13.4 14 13 14.4 13 15C13 15.6 13.4 16 14 16H19C19.6 16 20 15.6 20 15V10C20 9.4 19.6 9 19 9ZM5 0C4.4 0 4 0.4 4 1V6C4 6.6 4.4 7 5 7C5.6 7 6 6.6 6 6V2H10C10.6 2 11 1.6 11 1C11 0.4 10.6 0 10 0H5Z'
      fill={color}
    />
  </svg>
)

const ShrinkIcon = ({ color }: { color: string }) => (
  <svg width={22} height={22} viewBox='0 0 24 24' fill='none'>
    <path d='M5 14H10V19M19 10H14V5' stroke={color} strokeWidth={2} strokeLinecap='round' strokeLinejoin='round' />
  </svg>
)

// Mobile assets/weightScale.svg, recoloured like mobile does.
const WeightIcon = ({ color }: { color: string }) => (
  <svg width={14} height={15} viewBox='0 0 14 15' fill='none'>
    <path
      d='M11.5 0.5H2.5C1.83696 0.5 1.20107 0.763392 0.732233 1.23223C0.263392 1.70107 0 2.33696 0 3V12C0 12.663 0.263392 13.2989 0.732233 13.7678C1.20107 14.2366 1.83696 14.5 2.5 14.5H11.5C12.163 14.5 12.7989 14.2366 13.2678 13.7678C13.7366 13.2989 14 12.663 14 12V3C14 2.33696 13.7366 1.70107 13.2678 1.23223C12.7989 0.763392 12.163 0.5 11.5 0.5ZM13 12C13 12.3978 12.842 12.7794 12.5607 13.0607C12.2794 13.342 11.8978 13.5 11.5 13.5H2.5C2.10218 13.5 1.72064 13.342 1.43934 13.0607C1.15804 12.7794 1 12.3978 1 12V3C1 2.60218 1.15804 2.22064 1.43934 1.93934C1.72064 1.65804 2.10218 1.5 2.5 1.5H11.5C11.8978 1.5 12.2794 1.65804 12.5607 1.93934C12.842 2.22064 13 2.60218 13 3V12ZM11.89 4.91C11.1951 4.09747 10.3318 3.44575 9.36 3C8.61342 2.6802 7.80969 2.51531 6.9975 2.51531C6.18531 2.51531 5.38158 2.6802 4.635 3C3.67305 3.45461 2.82036 4.11118 2.135 4.925C2.09394 4.97669 2.06352 5.036 2.0455 5.0995C2.02748 5.163 2.02221 5.22945 2.03 5.295C2.03733 5.36025 2.05744 5.42342 2.08918 5.4809C2.12092 5.53838 2.16368 5.58904 2.215 5.63L4.465 7.405C4.51912 7.45024 4.58272 7.48272 4.6511 7.50003C4.71948 7.51734 4.79088 7.51904 4.86 7.505C4.92972 7.49291 4.99608 7.46615 5.05469 7.4265C5.1133 7.38685 5.16283 7.33521 5.2 7.275C5.37895 6.95056 5.63872 6.67788 5.95409 6.4834C6.26947 6.28891 6.62975 6.17924 7 6.165C7.37307 6.17345 7.73751 6.27885 8.0575 6.47084C8.37748 6.66283 8.64198 6.9348 8.825 7.26C8.86217 7.32021 8.9117 7.37185 8.97031 7.4115C9.02892 7.45115 9.09528 7.4779 9.165 7.49C9.1931 7.49517 9.2219 7.49517 9.25 7.49C9.36278 7.48935 9.47203 7.45058 9.56 7.38L11.81 5.605C11.8613 5.56404 11.9041 5.51338 11.9358 5.4559C11.9676 5.39842 11.9877 5.33525 11.995 5.27C12.008 5.14092 11.9704 5.01183 11.89 4.91ZM9.345 6.285C8.87648 5.72066 8.2225 5.34139 7.5 5.215V4.5C7.5 4.36739 7.44732 4.24021 7.35355 4.14645C7.25979 4.05268 7.13261 4 7 4C6.86739 4 6.74021 4.05268 6.64645 4.14645C6.55268 4.24021 6.5 4.36739 6.5 4.5V5.215C5.7775 5.34139 5.12352 5.72066 4.655 6.285L3.23 5.16C3.75465 4.64053 4.36535 4.21592 5.035 3.905C5.6561 3.63955 6.32455 3.50269 7 3.50269C7.67545 3.50269 8.3439 3.63955 8.965 3.905C9.63465 4.21592 10.2454 4.64053 10.77 5.16L9.345 6.285Z'
      fill={color}
    />
  </svg>
)

// Mobile shortenAge: at most two units — "2y 1m" from a year up, else "2m 1d".
const shortenAge = (value?: string | null): string | undefined => {
  if (!value) return undefined
  if (!/\d/.test(value) && value === 'Just Born') return value
  const years = value.match(/(\d+)\s*Years?/i)?.[1]
  const months = value.match(/(\d+)\s*Months?/i)?.[1]
  const days = value.match(/(\d+)\s*Days?/i)?.[1]
  const parts =
    years && Number(years) > 0
      ? [`${years}y`, months ? `${months}m` : '']
      : [months ? `${months}m` : '', days ? `${days}d` : '']

  return parts.filter(Boolean).join(' ') || undefined
}

interface Identifier {
  name: string
  value: string
}

export interface CardInfo {
  age: string | null
  weight: { latest_weight?: string; latest_weight_unit?: string; weight_measured_recently?: string | number } | null
  identifiers: Identifier[]
  cites: string | null
  iucn: string | null
}

export interface TagHistoryAnimalCardProps {
  animal: Record<string, any>
  // Card press (e.g. open the animal). Like mobile, the image still only
  // expands/collapses, and a trailing chevron appears. Omit → no chevron
  // (Tag History, mobile `noArrow`).
  onClick?: () => void
  // 'tinted' = Tag History entity card; 'paper' = white list card (Entities tab).
  // 'bare' = no frame — the card drawn INSIDE another card (Species Management records).
  surface?: 'tinted' | 'paper' | 'bare'
  // Preloaded card details (age / weight / identifiers / CITES / IUCN). When given, the
  // card uses them and skips the on-expand fetch — for static-data surfaces (Species
  // Management) whose ids aren't backend animal ids.
  info?: CardInfo
  // Site row, collapsed AND expanded (Species Management site-row rule): show it only when
  // the list spans more than one site; a single-site list states the site once above.
  showSite?: boolean
  // The app card's right-hand slot (mobile `customRightIcon`): chips / counts beside the
  // collapsed rows, top-right. And its under-the-rows line (mobile `bottomLabel`): quiet
  // meta lines (dates, medicine names) under the card body, full width.
  trailing?: ReactNode
  footer?: ReactNode
  // Mobile `showMortality` (Species Management, 2026-12-12): the animal is dead → the
  // sex chip turns onErrorContainer with the app's death icon, the photo box turns
  // errorContainer @ 70%, the Age / Weight pills hide, and a "Mortality: <date>" row
  // (tertiary ink) is added when a date is known. Omitted → a live animal, unchanged.
  mortality?: { date?: string | null; age?: string | null; cause?: string | null } | false
  // Birth (Species Management, 2026-12-12 — no mobile equivalent): a "Birth: <date>" row in
  // the same place as the mortality row, primary-dark ink (green = an addition). Nothing
  // else on the card changes.
  // `label` swaps the row's label (e.g. "Last birth" on a mother's card, 2026-12-16).
  birth?: { date?: string | null; age?: string | null; label?: string } | false
  // A status strip along the card's bottom edge (e.g. the necropsy strip) — full width,
  // bleeding past the card's padding to its edges and bottom corners.
  strip?: ReactNode
}

const TagHistoryAnimalCard = ({ animal, onClick, surface = 'tinted', info: preloaded, showSite = false, trailing, footer, mortality, birth, strip }: TagHistoryAnimalCardProps) => {
  const dead = !!mortality
  const mortalityDate = mortality ? mortality.date ?? null : null
  // Species Management mortality condition (user call 2026-12-12): age at death rides the
  // collapsed PHOTO (the app's Age pill, bottom edge, beside the expand icon); age and
  // cause of death are listed in the expanded details — never as a big figure upfront.
  const deathAge = mortality ? mortality.age ?? null : null
  const deathCause = mortality ? mortality.cause ?? null : null
  const birthDate = birth ? birth.date ?? null : null
  // Birth cards (user call 2026-12-12): the animal's age today rides the collapsed photo,
  // like the mortality age pill — only on birth / mortality cards, never a normal card.
  const birthAge = birth ? birth.age ?? null : null
  const photoAge = dead ? deathAge : birthAge
  const theme = useTheme()
  const { t } = useTranslation()
  // this branch's theme typing marks some customColors optional — same values at runtime
  const c = theme.palette.customColors as Record<string, string>

  const [expanded, setExpanded] = useState(false)
  const [imgSrc, setImgSrc] = useState<string>(animal?.default_icon || FALLBACK_IMAGE)
  const [info, setInfo] = useState<CardInfo | null>(preloaded ?? null)
  const [infoLoading, setInfoLoading] = useState(false)
  // Failed detail fetch → error line + Retry (clearing infoError re-runs the fetch).
  const [infoError, setInfoError] = useState(false)

  // Collapsed text block, measured live (elastic mortality / birth height).
  const rowsRef = useRef<HTMLDivElement>(null)
  const [rowsH, setRowsH] = useState(0)
  useLayoutEffect(() => {
    const el = rowsRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setRowsH(el.offsetHeight))
    ro.observe(el)
    setRowsH(el.offsetHeight)

    return () => ro.disconnect()
  }, [])

  // Expanded height = banner + gap + details; details are measured live.
  const detailsRef = useRef<HTMLDivElement>(null)
  const [detailsH, setDetailsH] = useState(0)
  useLayoutEffect(() => {
    const el = detailsRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setDetailsH(el.offsetHeight))
    ro.observe(el)
    setDetailsH(el.offsetHeight)

    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    setImgSrc(animal?.default_icon || FALLBACK_IMAGE)
  }, [animal?.default_icon])

  // Same as mobile: age / weight / identifiers / CITES / IUCN load on first expand.
  useEffect(() => {
    if (!expanded || info || infoError || !animal?.animal_id) return
    let active = true
    setInfoLoading(true)
    getAnimalCardInfo(animal.animal_id)
      .then((res: any) => {
        if (!active) return
        const d = res?.data ?? {}
        setInfo({
          age: d?.age ?? null,
          weight: d?.weight_info ?? null,
          identifiers: (d?.identifiers ?? []).map((i: any) => ({ name: i?.type_label ?? '', value: i?.value ?? '' })),
          cites: d?.cites_and_iucn?.cites?.label ?? null,
          iucn: d?.cites_and_iucn?.iucn?.label ?? null
        })
      })
      .catch(() => {
        if (active) setInfoError(true)
      })
      .finally(() => active && setInfoLoading(false))

    return () => {
      active = false
    }
  }, [expanded, info, infoError, animal?.animal_id])

  const sex = String(animal?.sex ?? animal?.gender ?? '').toLowerCase()
  const isGroup = animal?.type === 'group' || animal?.group === 'group'
  const sexLabel = isGroup
    ? `G${animal?.total_animal ?? ''}`
    : sex === 'male'
    ? 'M'
    : sex === 'female'
    ? 'F'
    : sex === 'undetermined'
    ? 'U'
    : sex === 'indeterminate'
    ? 'I'
    : ''
  const sexBg = dead
    ? c.rusticRed // mobile onErrorContainer (the web theme's name for that ink)
    : isGroup
    ? c.addPrimary // mobile `skyblue` — the web's sky-blue token
    : sex === 'male'
    ? theme.palette.secondary.main
    : sex === 'female'
    ? c.Tertiary
    : sex === 'undetermined' || sex === 'indeterminate'
    ? c.addPrimary
    : c.SurfaceVariant

  const aaid = `AAID: ${animal?.animal_id ?? ''}`
  const isContainImage = imgSrc === FALLBACK_IMAGE || /\.svg/i.test(imgSrc) || /svg/i.test(animal?.default_icon ?? '')
  const commonName = animal?.common_name || animal?.default_common_name
  const scientificName = animal?.scientific_name || animal?.complete_name
  const primaryIdentifier: Identifier | null =
    animal?.local_identifier_name && animal?.local_identifier_value
      ? { name: animal.local_identifier_name, value: String(animal.local_identifier_value) }
      : null
  const identifiers = (primaryIdentifier ? [primaryIdentifier, ...(info?.identifiers ?? [])] : info?.identifiers ?? []).slice(
    0,
    MAX_IDENTIFIERS
  )

  const ageText = shortenAge(info?.age)
  const weightText =
    info?.weight?.latest_weight && info?.weight?.latest_weight_unit
      ? `${info.weight.latest_weight} ${info.weight.latest_weight_unit}`.trim()
      : null
  const isWeightRecent = Number(info?.weight?.weight_measured_recently) === 1

  // Collapsed text rows actually shown: AAID + identifier + names + Encl + Site.
  const collapsedRowCount = [
    true,
    !!primaryIdentifier,
    !!commonName,
    !!scientificName,
    !!animal?.user_enclosure_name,
    showSite && !!animal?.site_name,
    !!mortalityDate,
    !!birthDate
  ].filter(Boolean).length

  // 5+ text rows don't fit 100px → the app's taller card (photo grows with it, width stays)
  // Mortality / birth cards (user call 2026-12-12): ELASTIC — the photo's height follows
  // the text beside it (never below the standard square); its width stays fixed.
  const elastic = dead || !!birthDate
  const collapsedH = elastic
    ? Math.max(IMAGE_COLLAPSED, rowsH)
    : collapsedRowCount > 4
    ? IMAGE_COLLAPSED_TALL
    : IMAGE_COLLAPSED
  const collapsedW = dead ? MORTALITY_W : IMAGE_COLLAPSED
  const expandedHeight = IMAGE_HEIGHT_EXPANDED + GAP + detailsH
  const tr = (prop: string) => `${prop} ${DURATION}ms ${EASE}`

  // Fade windows from mobile: collapsed text 0→35% of the motion, banner 40→100%.
  const fade = (visible: boolean, windowStart: number, windowEnd: number) => {
    const dur = DURATION * (windowEnd - windowStart)

    return {
      opacity: visible ? 1 : 0,
      transition: `opacity ${dur}ms linear ${visible ? DURATION * windowStart : 0}ms`
    }
  }

  // Species Management (user call 2026-12-11): ID rows bold (600), every other row 14 medium (500).
  const row = (label: string | null, value?: string | null, valueSx?: object, bold?: boolean) =>
    value ? (
      <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0, py: '1px' }}>
        {label && (
          <Typography variant='body2' noWrap sx={{ fontWeight: bold ? 600 : 500, color: 'customColors.OnSurfaceVariant', flexShrink: 0, mr: 1 }}>
            {label}:
          </Typography>
        )}
        <Typography variant='body2' noWrap sx={{ fontWeight: bold ? 600 : 500, color: 'customColors.OnSurfaceVariant', minWidth: 0, ...valueSx }}>
          {value}
        </Typography>
      </Box>
    ) : null

  const scientificSx = { fontWeight: 400, fontStyle: 'italic', color: 'customColors.neutralSecondary' }

  const fetchedRow = (label: string, value: string | null): ReactNode =>
    infoLoading ? (
      <Box sx={{ display: 'flex', alignItems: 'center', py: '1px' }}>
        <Typography variant='body2' sx={{ fontWeight: 500, color: 'customColors.OnSurfaceVariant', mr: 1 }}>
          {label}
        </Typography>
        <Skeleton variant='rounded' width={120} height={12} />
      </Box>
    ) : (
      row(label, value)
    )

  const pill = (icon: ReactNode, text: string, bg: string, color: string, ml = 0) => (
    <Box sx={{ display: 'flex', alignItems: 'center', px: 2, py: 1, borderRadius: '16px', bgcolor: bg, ml, flexShrink: 0 }}>
      {icon}
      <Typography variant='caption' noWrap sx={{ fontWeight: 600, color, ml: 1 }}>
        {text}
      </Typography>
    </Box>
  )

  // Trailing chevron (mobile renderRightIcon) — only when the card is pressable.
  const chevron = onClick ? (
    <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0, ml: 1 }}>
      <Icon icon='mdi:chevron-right' fontSize='1.4rem' color={c.neutralSecondary} />
    </Box>
  ) : null

  // Keyboard: Enter / Space act like a click on a role='button' element.
  const isActivateKey = (e: KeyboardEvent) => e.key === 'Enter' || e.key === ' '
  // Photo button: NO outline (user call 2026-12-12) — it drew outside the photo and the
  // card clipped it to a stray green line under the expanded image.
  const focusRing = { outline: 'none', '&:focus-visible': { outline: 'none' } }
  // Drawn inside the edge — the wrapper's overflow: hidden would clip an outer ring.
  const innerFocusRing = {
    borderRadius: '6px',
    '&:focus-visible': { outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: -2 }
  }
  const toggleExpanded = () => setExpanded(v => !v)

  // Keyboard / screen-reader "open animal" button = the visible text area, a
  // sibling of the image button (a button inside a button is invalid). Only the
  // visible half is focusable; the click itself bubbles to the card's onClick.
  const openProps = (visible: boolean) =>
    onClick
      ? {
          role: 'button',
          tabIndex: visible ? 0 : -1,
          onKeyDown: (e: KeyboardEvent) => {
            if (!isActivateKey(e)) return
            e.preventDefault()
            onClick()
          }
        }
      : {}

  return (
    // Mouse: the whole card opens the animal. Not a role='button' itself — it
    // contains the image button; the keyboard button is the text area (openProps).
    <Box
      onClick={onClick}
      sx={{
        bgcolor: surface === 'paper' ? 'common.white' : surface === 'bare' ? 'transparent' : 'customColors.Background',
        border: surface === 'paper' ? `1px solid ${c.SurfaceVariant}` : 'none',
        borderRadius: '12px',
        p: surface === 'bare' ? 0 : 2,
        overflow: 'hidden',
        cursor: onClick ? 'pointer' : 'default'
      }}
    >
      <Box
        sx={{ position: 'relative', overflow: 'hidden', width: '100%' }}
        style={{ height: expanded ? expandedHeight : collapsedH, transition: tr('height') }}
      >
        {/* Image — 115² thumbnail that grows into the full-width banner */}
        <Box
          role='button'
          tabIndex={0}
          aria-expanded={expanded}
          aria-label={expanded ? t('tags_module.collapse_card') : t('tags_module.expand_card')}
          onClick={e => {
            // The image only expands — it must not also trigger the card press.
            e.stopPropagation()
            toggleExpanded()
          }}
          onKeyDown={e => {
            if (!isActivateKey(e)) return
            e.preventDefault()
            e.stopPropagation()
            toggleExpanded()
          }}
          sx={{
            ...focusRing,
            position: 'absolute',
            top: 0,
            left: 0,
            borderRadius: '8px',
            overflow: 'hidden',
            cursor: 'pointer',
            bgcolor: dead ? alpha(c.ErrorContainer, 0.7) : alpha(c.SecondaryContainer, 0.5)
          }}
          style={{
            width: expanded ? '100%' : collapsedW,
            height: expanded ? IMAGE_HEIGHT_EXPANDED : collapsedH,
            transition: `${tr('width')}, ${tr('height')}`
          }}
        >
          {/* Photos cover the box; SVG / fallback logos are contained (centred,
              never cropped) — the SVG's own padding gives mobile's look. */}
          <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Box
              component='img'
              src={imgSrc}
              alt={commonName ?? ''}
              onError={() => setImgSrc(FALLBACK_IMAGE)}
              sx={
                isContainImage
                  ? { width: '100%', height: '100%', display: 'block', objectFit: 'contain' }
                  : { width: '100%', height: '100%', display: 'block', objectFit: 'cover' }
              }
            />
          </Box>

          {/* Sex chip — 4px inset collapsed, 8px expanded */}
          {(sexLabel || dead) && (
            <Box
              sx={{
                position: 'absolute',
                minWidth: 24,
                minHeight: 24,
                px: '6px',
                py: 1,
                borderRadius: '6px',
                bgcolor: sexBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              style={{ top: expanded ? 8 : 4, left: expanded ? 8 : 4, transition: `${tr('top')}, ${tr('left')}` }}
            >
              {sexLabel && (
                <Typography variant='caption' sx={{ fontWeight: 500, color: 'common.white' }}>
                  {sexLabel}
                </Typography>
              )}
              {dead && (
                // the app's death icon (assets/death.svg), white on the dark-red chip
                <Box component='img' src='/images/species-management/death.svg' alt='Dead' sx={{ width: 12, height: 12, ml: sexLabel ? 1 : 0, display: 'block' }} />
              )}
            </Box>
          )}

          {/* Mortality: age at death on the collapsed photo, bottom-left (expand icon is
              bottom-right). Hidden once expanded — the details list it. */}
          {photoAge && (
            <Box sx={{ position: 'absolute', left: 4, bottom: 4, pointerEvents: 'none' }} style={fade(!expanded, 0, 0.35)}>
              {pill(<Icon icon='mdi:calendar-blank-outline' fontSize={14} color={c.OnPrimaryContainer} />, photoAge, c.displaybgPrimary, c.OnPrimaryContainer)}
            </Box>
          )}

          {/* Expand (collapsed, bottom-right) ↔ shrink (expanded, top-right) */}
          <Box
            sx={{ position: 'absolute', display: 'flex' }}
            style={{
              top: expanded ? 8 : collapsedH - 16,
              right: expanded ? 8 : 1,
              transition: `${tr('top')}, ${tr('right')}`
            }}
          >
            {expanded ? (
              <ShrinkIcon color={theme.palette.common.white} />
            ) : (
              <ExpandIcon color={theme.palette.common.white} shadow={alpha(theme.palette.common.black, 0.35)} />
            )}
          </Box>

          {/* Banner strip — AAID + Age / Weight pills */}
          <Box
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              px: 2,
              py: 1,
              bgcolor: alpha(theme.palette.common.black, 0.35),
              pointerEvents: 'none'
            }}
            aria-hidden={!expanded}
            style={fade(expanded, 0.4, 1)}
          >
            <Typography variant='body2' noWrap sx={{ fontWeight: 600, color: 'common.white', mr: 2, minWidth: 0 }}>
              {aaid}
            </Typography>
            {/* Mobile: the Age pill is hidden for groups; Weight always shows. */}
            {/* Species Management (user call 2026-12-12): mortality cards KEEP the pills —
                Age = age at death; Weight only when one is recorded (never "-- --"). */}
            <Box sx={{ display: 'flex' }}>
              {!isGroup &&
                (!dead || deathAge) &&
                pill(
                  <Icon icon='mdi:calendar-blank-outline' fontSize={14} color={c.OnPrimaryContainer} />,
                  (dead ? deathAge : ageText || birthAge) || '--',
                  c.displaybgPrimary,
                  c.OnPrimaryContainer
                )}
              {(!dead || weightText) &&
                pill(
                  <WeightIcon color={isWeightRecent ? c.OnPrimaryContainer : c.Tertiary} />,
                  weightText || '-- --',
                  isWeightRecent ? c.displaybgPrimary : c.TertiaryContainer,
                  isWeightRecent ? c.OnPrimaryContainer : c.OnTertiaryContainer,
                  isGroup || (dead && !deathAge) ? 0 : 2
                )}
            </Box>
          </Box>
        </Box>

        {/* Collapsed info — right of the thumbnail */}
        <Box
          sx={{
            ...innerFocusRing,
            position: 'absolute',
            top: 0,
            right: 0,
            left: collapsedW + GAP,
            height: collapsedH,
            display: 'flex',
            alignItems: 'center',
            minWidth: 0,
            pointerEvents: expanded ? 'none' : 'auto'
          }}
          // Faded-out half stays in the DOM for the animation — hide it from screen readers.
          aria-hidden={expanded}
          {...openProps(!expanded)}
          style={fade(!expanded, 0, 0.35)}
        >
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              alignSelf: 'stretch',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
              // 3 rows or fewer → centred beside the photo; 4+ fill from the top (user rule 2026-12-11)
              justifyContent: collapsedRowCount <= 3 ? 'center' : 'flex-start'
            }}
          >
            {/* measured: mortality / birth cards size the photo to this block's height */}
            <Box ref={rowsRef} sx={{ display: 'flex', flexDirection: 'column', gap: '2px', flexShrink: 0, minWidth: 0 }}>
            <Typography variant='body2' noWrap sx={{ fontWeight: 600, color: 'customColors.OnPrimaryContainer' }}>
              {aaid}
            </Typography>
            {/* app order: the Mortality line sits RIGHT under the AAID, label + date all orange */}
            {mortalityDate && (
              <Typography variant='body2' noWrap sx={{ fontWeight: 500, color: 'customColors.Tertiary', py: '1px' }}>
                Mortality: {mortalityDate}
              </Typography>
            )}
            {primaryIdentifier && row(primaryIdentifier.name, primaryIdentifier.value, undefined, true)}
            {row(null, commonName)}
            {row(null, scientificName, scientificSx)}
            {row(t('encl'), animal?.user_enclosure_name)}
            {showSite && row(t('site'), animal?.site_name)}
            {row((birth && birth.label) || 'Birth', birthDate, { color: 'primary.dark' })}
            </Box>
          </Box>
          {trailing != null && (
            <Box
              sx={{ alignSelf: 'flex-start', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1, flexShrink: 0, maxWidth: '40%', minWidth: 0, ml: 1 }}
            >
              {trailing}
            </Box>
          )}
          {chevron}
        </Box>

        {/* Expanded details — below the banner. The text block is the "open
            animal" button; the error/Retry line sits beside it, not inside it. */}
        <Box
          ref={detailsRef}
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: IMAGE_HEIGHT_EXPANDED + GAP,
            pointerEvents: expanded ? 'auto' : 'none'
          }}
          aria-hidden={!expanded}
          style={fade(expanded, 0, 1)}
        >
          <Box sx={{ ...innerFocusRing, display: 'flex', alignItems: 'center' }} {...openProps(expanded)}>
            <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
              {identifiers.map(id => (
                <Box key={`${id.name}-${id.value}`}>{row(id.name, id.value, undefined, true)}</Box>
              ))}
              {row(t('species'), commonName)}
              {row(t('tags_module.sci_name'), scientificName, scientificSx)}
              {row(t('breed'), animal?.breed_name)}
              {row(t('variant'), animal?.morph_name)}
              {row('Age at death', deathAge)}
              {row('Cause of death', deathCause, { color: 'customColors.Tertiary' })}
              {row(t('enclosure'), animal?.user_enclosure_name)}
              {row(t('section'), animal?.section_name)}
              {showSite && row(t('site'), animal?.site_name)}
              {fetchedRow(t('tags_module.cites'), info?.cites ?? null)}
              {fetchedRow(t('tags_module.iucn'), info?.iucn ?? null)}
            </Box>
            {chevron}
          </Box>

          {/* Only while expanded, so the hidden half never holds a focusable button. */}
          {expanded && infoError && !infoLoading && (
            <Box role='alert' sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1 }}>
              <Typography variant='caption' sx={{ color: 'customColors.Error' }}>
                {t('tags_module.details_load_failed')}
              </Typography>
              <Button
                size='small'
                variant='text'
                startIcon={<Icon icon='mdi:refresh' fontSize='1rem' />}
                onClick={e => {
                  // Retry must not also trigger the card's "open animal" click.
                  e.stopPropagation()
                  setInfoError(false)
                }}
              >
                {t('retry')}
              </Button>
            </Box>
          )}
        </Box>
      </Box>
      {footer != null && (
        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.5, minWidth: 0 }}>{footer}</Box>
      )}
      {strip != null && strip !== false && (
        <Box sx={{ mt: 2, ...(surface === 'bare' ? {} : { mx: -2, mb: -2 }) }}>{strip}</Box>
      )}
    </Box>
  )
}

export default TagHistoryAnimalCard
