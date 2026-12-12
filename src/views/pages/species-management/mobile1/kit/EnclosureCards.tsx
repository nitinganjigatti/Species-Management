'use client'

// Mobile V1 kit (2026-12-10) — the enclosure grammar shared by Housing and Enclosure
// Demographics, so both tabs read as ONE system:
//   EnclosureCard — the app's EnclosureCustomCard (icon well, name, "Site: …", total) + sex
//     chips under the text; a sex with 0 animals gets no chip.
//   SiteCard / SiteTypeChips — the app's CustomSiteCard (sites AND sections) + plain-word types.
//   EnclosureAnimalsSheet — the animals in one enclosure (search + the standard animal card
//     rows), reconciled against the row's counts by kit enclosureAnimalsOf.

import React, { useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react'
import { useTheme } from '@mui/material/styles'
import { Box, Typography } from '@mui/material'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import type { AnimalRecord } from 'src/types/species-management/detail'
import {
  CardListItem,
  DrillSheet,
  EmptyState,
  enclosureAnimalsOf,
  pressProps,
  RealAnimalCardRow,
  SearchPill
} from 'src/views/pages/species-management/mobile1/detail/detailUi'
import Icon from 'src/@core/components/icon'
import { useSitePicked } from 'src/views/pages/species-management/mobile1/kit/AnimalCard'
import { SexChips } from 'src/views/pages/species-management/mobile1/kit/StockCards'
import type { SexChipItem } from 'src/views/pages/species-management/mobile1/kit/StockCards'

/** The app's sex chips for a count split — a sex with 0 animals gets no chip. */
const sexChipsOf = (r: { male: number; female: number; ud: number; ind: number; grp: number }): SexChipItem[] =>
  (
    [
      { key: 'male', label: 'M', n: r.male },
      { key: 'female', label: 'F', n: r.female },
      { key: 'undetermined', label: 'UD', n: r.ud },
      { key: 'indetermined', label: 'ID', n: r.ind },
      { key: 'group', label: 'G', n: r.grp }
    ] as const
  )
    .filter(c => Number(c.n || 0) > 0)
    .map(c => ({ key: c.key, label: c.label, value: Number(c.n).toLocaleString() }))

/* ── EnclosureCard — THE antz mobile app's EnclosureCustomCard (components/
   EnclosureCustomCard.tsx), brought over (user call 2026-12-12): white card; a 50px square
   icon well (displaybgPrimary) with the enclosure glyph; the name (16/600) and the
   12px "Site: …" line (no composition line — the chips say it); the animal total at the
   right (app 24/600). Web addition: the app's sex chips under it — a sex with 0 animals
   gets no chip. ── */
export const EnclosureCard: React.FC<{
  name: string
  /** The site — ALWAYS pass it; the card prints "Site: …" unless a single site is picked. */
  site?: string | null | false
  total: number
  male: number
  female: number
  ud: number
  ind: number
  grp: number
  onClick?: () => void
}> = ({ name, site, total, male, female, ud, ind, grp, onClick }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors
  // Site rule lives in the card (user call 2026-12-12): always shown, hidden ONLY when the
  // user picked a single site (stated once above via AnimalCardScope sitePicked).
  const sitePicked = useSitePicked()
  // No composition line ("Male & Female") — the sex chips below already say it (user call
  // 2026-12-12). The only text line is the Site.
  const lines = [site && !sitePicked && `Site: ${site}`].filter(Boolean) as string[]
  const chips = sexChipsOf({ male, female, ud, ind, grp })

  return (
    <CardListItem onClick={onClick}>
      {/* icon, text and total all top-aligned (user call 2026-12-12) */}
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: `${skin.CARD_PAD}px`, minWidth: 0 }}>
        <Box
          sx={{
            width: 50,
            height: 50,
            borderRadius: `${skin.RADIUS}px`, // square, our 8px corners (user call 2026-12-12)
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            bgcolor: cc.displaybgPrimary // user call 2026-12-12 (app: neutralPrimary @ 10%)
          }}
        >
          <Box component='img' src={skin.ENCLOSURE_ICON} alt='' sx={{ width: 30, height: 30, objectFit: 'contain' }} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: `${skin.FS_TITLE}px`, fontWeight: 600, lineHeight: 1.3, color: cc.OnSurfaceVariant, mb: '2px' }}>
            {name}
          </Typography>
          {lines.map((l, i) => (
            <Typography key={i} sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 400, color: cc.OnSurfaceVariant, mb: '2px', ...skin.ellipsisSx, display: 'block' }}>
              {l}
            </Typography>
          ))}
          {/* chips start under the text, aligned with the name — not under the icon */}
          {chips.length > 0 && (
            <Box sx={{ mt: `${skin.GAP_XS}px` }}>
              <SexChips items={chips} />
            </Box>
          )}
        </Box>
        {total > 0 && (
          <Typography
            sx={{ flexShrink: 0, fontSize: `${skin.FS_FIGURE}px`, fontWeight: 600, lineHeight: 1.1, color: cc.OnSurface ?? cc.OnSurfaceVariant, fontVariantNumeric: 'tabular-nums' }}
          >
            {total.toLocaleString()}
          </Typography>
        )}
      </Box>
    </CardListItem>
  )
}

/* ── SiteCard — THE antz mobile app's CustomSiteCard (components/CustomSiteCard.tsx),
   brought over as-is (user call 2026-12-12): ONE dark card (onPrimaryContainer, 8px
   corners) with the site photo filling it; title 2 lines white; a stats row (count +
   label, centred, spread across) that shows a stat only when it has a count. Web
   differences: (1) no dark bottom strip (user call 2026-12-12) — the app's strip carries
   the in-charge + call/message, which we don't have; the app's sex chips sit at the
   card's foot on the photo instead (a sex with 0 animals gets no chip); (2) a navy overlay over the
   photo (user call) so white text reads on any photo; (3) until antz site photos reach
   our data, the photo is one of the app's own background photos, picked by site name. ── */
const placeholderPhoto = (name: string) => {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0

  return skin.SITE_PHOTOS[h % skin.SITE_PHOTOS.length]
}

export const SiteCard: React.FC<{
  name: string
  total: number
  sections?: number
  enclosures: number
  male: number
  female: number
  ud: number
  ind: number
  grp: number
  /** The site's own photo (antz `site_image` banner); omitted → a placeholder app photo. */
  photo?: string
  /** Extra details under the photo (e.g. SiteTypeChips). Given → the card becomes a WHITE
   *  card with the photo FULL WIDTH across its top and the details below it (user call
   *  2026-12-12, Enclosure Demographics). Omitted → the full-bleed photo card (Housing). */
  details?: React.ReactNode
  onClick?: () => void
}> = ({ name, total, sections, enclosures, male, female, ud, ind, grp, photo, details, onClick }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors
  const white = theme.palette.common.white
  const chips = sexChipsOf({ male, female, ud, ind, grp })
  // app: a stat shows only when its count is truthy; label singular at 1
  const stats = [
    { one: 'Animal', many: 'Animals', n: total },
    { one: 'Section', many: 'Sections', n: sections },
    { one: 'Enclosure', many: 'Enclosures', n: enclosures }
  ].filter(st => Number(st.n || 0) > 0)
  const pad = `${skin.CARD_PAD + 2}px` // app: Spacing.body + Spacing.micro

  const inset = details != null && details !== false
  const photoBox = (
    <Box
      {...(inset ? {} : pressProps(onClick))}
      sx={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        // one even gap between name, stats and chips; card padding all round
        gap: '16px',
        p: `${skin.CARD_PAD}px ${pad}`,
        // standalone: its own corners; inside the white card: the card clips it
        borderRadius: inset ? 0 : `${skin.RADIUS}px`,
        overflow: 'hidden',
        bgcolor: cc.OnPrimaryContainer,
        backgroundImage: `${skin.SITE_PHOTO_SCRIM}, url(${photo ?? placeholderPhoto(name)})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        ...(!inset && onClick ? { cursor: 'pointer', ...skin.cardPressSx } : {})
      }}
    >
      <Typography
        sx={{
          fontSize: `${skin.FS_HEADER}px`,
          fontWeight: 600,
          lineHeight: 1.3,
          color: white,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden'
        }}
      >
        {name}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        {stats.map(st => (
          <Box key={st.many} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Typography sx={{ fontSize: `${skin.FS_FIGURE}px`, fontWeight: 500, lineHeight: 1.2, color: white, fontVariantNumeric: 'tabular-nums' }}>
              {Number(st.n).toLocaleString()}
            </Typography>
            <Typography sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 400, color: white, mt: '2px' }}>
              {Number(st.n) === 1 ? st.one : st.many}
            </Typography>
          </Box>
        ))}
      </Box>
      {chips.length > 0 && (
        <SexChips items={chips} />
      )}
    </Box>
  )

  if (!inset) return photoBox

  return (
    // photo runs edge to edge across the card's top (user call 2026-12-12); the card's own
    // 8px corners clip it, so the top corners match; the details sit padded below.
    <CardListItem onClick={onClick} sx={{ display: 'flex', flexDirection: 'column', p: 0, overflow: 'hidden' }}>
      {photoBox}
      <Box sx={{ px: `${skin.CARD_PAD}px`, pt: `${skin.GAP_XS}px`, pb: `${skin.CARD_PAD}px` }}>{details}</Box>
    </CardListItem>
  )
}

/* ── SiteTypeChips — a site's enclosures by TYPE, ONE ROW per type (user call 2026-12-12:
   the wrapped chips read odd → rows with a very light hairline between, breathing room).
   Row = the type on the left; "60 encl" + the animals inside as the app's sex chips (fill
   + ink, never bare letters) on the right. The component owns every rule:
   · one row per type that HOLDS enclosures, in the fixed SITE_TYPES order with its name;
   · a sex with 0 animals is left out; Empty carries no animal part;
   · past MAX_ROWS rows the rest fold behind "+N more ⌄" / "View less ⌃" — no link when
     everything fits; only ONE card open at a time (opening one folds the other). ── */
/** THE enclosure types, in THE order every card lists them, with their names. */
export const SITE_TYPES = [
  { key: 'maleOnly', label: 'Male only' },
  { key: 'femaleOnly', label: 'Female only' },
  { key: 'maleDom', label: 'Male dominant' },
  { key: 'femaleDom', label: 'Female dominant' },
  { key: 'pair', label: 'Pair' },
  { key: 'mixedB', label: 'Mixed' },
  { key: 'undet', label: 'Undetermined' },
  { key: 'indet', label: 'Indeterminate' },
  { key: 'groupB', label: 'Group' },
  { key: 'emptyB', label: 'Empty' }
] as const
export type SiteTypeKey = (typeof SITE_TYPES)[number]['key']

/** One type's counts — the screen passes counts only; order + names come from SITE_TYPES. */
export interface SiteTypeRow {
  key: SiteTypeKey
  /** enclosures of this type */
  e: number
  m: number
  f: number
  ud: number
  ind: number
  grp: number
}

const MAX_ROWS = 2

// ONE card expanded at a time (user call 2026-12-12): every SiteTypeChips shares this
// "open id"; expanding one card folds whichever card was open. Screens add nothing.
let openTypeRowsId: string | null = null
const openTypeRowsSubs = new Set<() => void>()
const setOpenTypeRows = (id: string | null) => {
  openTypeRowsId = id
  openTypeRowsSubs.forEach(fn => fn())
}
const useOpenTypeRows = () =>
  useSyncExternalStore(
    fn => {
      openTypeRowsSubs.add(fn)

      return () => openTypeRowsSubs.delete(fn)
    },
    () => openTypeRowsId,
    () => null
  )

export const SiteTypeChips: React.FC<{ rows: SiteTypeRow[] }> = ({ rows }) => {
  const id = useId()
  const open = useOpenTypeRows() === id
  const setOpen = (fn: (o: boolean) => boolean) => setOpenTypeRows(fn(open) ? id : null)
  // a card leaving the screen (paging, search) never leaves a stale "open" behind
  useEffect(() => () => (openTypeRowsId === id ? setOpenTypeRows(null) : undefined), [id])
  const byKey = new Map(rows.map(r => [r.key, r]))
  const shown = SITE_TYPES.flatMap(t => {
    const r = byKey.get(t.key)

    return r && r.e > 0 ? [{ ...r, label: t.label }] : []
  })
  if (!shown.length) return null

  const extra = shown.length - MAX_ROWS
  const visible = extra > 0 && !open ? shown.slice(0, MAX_ROWS) : shown

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {visible.map((r, i) => (
        <Box
          key={r.key}
          sx={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: `${skin.CARD_PAD}px`,
            py: '10px',
            ...(i > 0 && { borderTop: `1px solid ${skin.HAIR}` })
          }}
        >
          <Typography sx={{ ...skin.bodySx, fontWeight: 500, color: skin.INK2, minWidth: 0 }}>{r.label}</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap', gap: `${skin.GAP_SM}px`, flexShrink: 0, maxWidth: '65%' }}>
            <Typography sx={{ ...skin.bodySx, color: skin.MUTED, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
              {`${r.e.toLocaleString()} encl`}
            </Typography>
            {/* the app never prints bare sex letters — always its chip (fill + ink), on any ground */}
            <SexChips items={sexChipsOf({ male: r.m, female: r.f, ud: r.ud, ind: r.ind, grp: r.grp })} />
          </Box>
        </Box>
      ))}
      {extra > 0 && (
        <Box
          {...pressProps(() => setOpen(o => !o), true)}
          sx={{
            alignSelf: 'flex-start',
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
            pt: `${skin.GAP_SM}px`,
            cursor: 'pointer',
            color: skin.TAB_LINE_INK
          }}
        >
          <Typography sx={{ fontSize: `${skin.FS_SUB}px`, fontWeight: 600, color: 'inherit' }}>
            {open ? 'View less' : `+${extra} more`}
          </Typography>
          <Icon icon={open ? 'mdi:chevron-up' : 'mdi:chevron-down'} fontSize={16} />
        </Box>
      )}
    </Box>
  )
}

export const EnclosureAnimalsSheet: React.FC<{
  open: boolean
  site?: string
  enclosure?: string
  counts?: { male: number; female: number; unsexed: number }
  animals: AnimalRecord[]
  onClose: () => void
  /** Stack over another sheet (sheet #2). */
  stacked?: boolean
}> = ({ open, site, enclosure, counts, animals, onClose, stacked }) => {
  const theme = useTheme() as any
  const [q, setQ] = useState('')
  useEffect(() => {
    if (open) setQ('')
  }, [open, enclosure])

  const list = useMemo(() => enclosureAnimalsOf(animals, site, enclosure, counts), [animals, site, enclosure, counts])
  const query = q.trim().toLowerCase()
  const filtered = query
    ? list.filter(a => `${a.name || ''} ${a.antzId} ${a.ring || ''} ${a.chip || ''}`.toLowerCase().includes(query))
    : list

  return (
    <DrillSheet
      open={open}
      onClose={onClose}
      size='md'
      zIndex={stacked ? theme.zIndex.modal + 4 : undefined}
      title={enclosure}
      eyebrow={[site, `${list.length} animal${list.length === 1 ? '' : 's'}`].filter(Boolean).join('  ·  ')}
    >
      <SearchPill ground value={q} onChange={setQ} placeholder='Search animals…' sx={{ width: '100%', mb: `${skin.STACK_GAP}px` }} />

      {filtered.length ? (
        // the animal card is the ONLY card here — no white card behind it (user call 2026-12-12)
        <Box sx={{ minWidth: 0 }}>
          {filtered.map((a, i) => (
            <RealAnimalCardRow key={a.antzId || i} a={a} last={i === filtered.length - 1} />
          ))}
        </Box>
      ) : (
        <EmptyState message={list.length ? 'No animals match your search' : 'No animal records for this enclosure'} />
      )}
    </DrillSheet>
  )
}
