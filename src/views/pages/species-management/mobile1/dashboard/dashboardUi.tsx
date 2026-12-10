'use client'

import React from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'
import Icon from 'src/@core/components/icon'
import { SectionCard, StatCell } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { SliceKey, Slices } from 'src/views/pages/species-management/mobile1/marks'
import type { DashboardData } from 'src/types/species-management/dashboard'

export interface CompositionSegment {
  label: string
  value: number // species count (drives proportion / bar length)
  animalCount?: number
  onClick?: () => void
}

/** Donut / pie of nominal segments — the CC Slices mark (SVG, gap-separated, graded fills),
 *  clickable to drill, with the SliceKey legend below. */
export const ProportionChart: React.FC<{ segments: CompositionSegment[]; variant: 'donut' | 'pie' }> = ({ segments, variant }) => {
  const data = segments.filter(s => s.value > 0)
  if (!data.length) return null
  const items = data.map(d => ({ label: d.label, value: d.value, onSelect: d.onClick }))

  return (
    <>
      <Slices items={items} inner={variant === 'donut' ? 0.62 : 0} />
      <SliceKey items={items} />
    </>
  )
}

/** Single-species mode — replaces the cross-species explore grid (which collapses to one value
 *  per facet for a single species) with a clickable taxonomy & status chip strip → Profile tab. */
export interface StatusChip {
  label: string
  value: string
  icon: string
  onClick?: () => void
}

export function TaxonomyStatusStrip({ chips }: { chips: StatusChip[] }) {
  const theme = useTheme() as any
  const cc = theme.palette.customColors

  // Mobile V1: 2 per row, 8px corners, 12 inside, 8 apart (phone tokens); value wraps to
  // two lines rather than clipping a long IUCN / category name.
  return (
    <SectionCard title='Taxonomy & Status'>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
        {chips.map(c => (
          <Box
            key={c.label}
            onClick={c.onClick}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              p: `${skin.CARD_PAD}px`,
              minHeight: skin.TAP,
              borderRadius: `${skin.RADIUS}px`,
              border: `1px solid ${skin.HAIR}`,
              bgcolor: 'common.white',
              minWidth: 0,
              cursor: c.onClick ? 'pointer' : 'default',
              ...(c.onClick && skin.cardPressSx)
            }}
          >
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: `${skin.RADIUS}px`,
                bgcolor: cc.Surface,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Icon icon={c.icon} fontSize={20} color={skin.ACCENT_INK} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ ...skin.subSx, textTransform: 'uppercase', letterSpacing: skin.TRACK_CAPS, display: 'block' }}>{c.label}</Typography>
              <Typography
                sx={{
                  ...skin.bodySx,
                  fontWeight: 600,
                  color: skin.INK,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  overflowWrap: 'anywhere'
                }}
              >
                {c.value}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </SectionCard>
  )
}

/** Sex composition — the CC sex ring: Slices with "Sexed NN%" in the centre, huesFor
 *  giving Male the chart green, Female the sky, and Unsexed the held-back absence grey. */
export function SexDonut({ animals, onClick }: { animals: DashboardData['totals']['animals']; onClick?: () => void }) {
  const { m, f, u, total } = animals
  const sexedPct = total ? Math.round(((m + f) / total) * 100) : 0
  const items = [
    { label: 'Male', value: m },
    { label: 'Female', value: f },
    { label: 'Unsexed', value: u }
  ].filter(d => d.value > 0)

  return (
    <SectionCard
      title='Sex Composition'
      sx={{ height: '100%', width: '100%' }}
      onClick={onClick}
      action={onClick ? <Icon icon='mdi:chevron-right' fontSize='1.1rem' color={skin.FAINT} /> : undefined}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }}>
        <Slices items={items} centre={['Sexed', `${sexedPct}%`]} size={200} />
        <SliceKey items={items} />
      </Box>
    </SectionCard>
  )
}

/* ═══════════════════════════════════════════════════════════════════════════════
   Mobile V1 dashboard pieces (2026-12-10) — moved out of Dashboard2View so the page
   passes data only.
   ═══════════════════════════════════════════════════════════════════════════════ */

export interface VerdictStat {
  label: string
  value: string
  /** 'green' = bright headline (totals & good news) · 'white' = neutral. Nothing hot on the dark ground. */
  accent: 'green' | 'white'
  caption?: string
  icon?: string
}

/** THE verdict — the CC emerald hero ramp (the ONE dark surface in the language): 2 × 2 at
 *  390, mint-white figures, hairline-on-dark dividers. The screen's one headline. */
export function VerdictBand({ stats }: { stats: VerdictStat[] }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        rowGap: `${skin.BAR_PAD}px`,
        background: skin.HERO_RAMP,
        borderRadius: skin.CARD_RADIUS,
        boxShadow: skin.HERO_SHADOW,
        py: `${skin.BAR_PAD}px`
      }}
    >
      {stats.map((s, i) => (
        <Box key={s.label} sx={{ px: `${skin.CARD_PAD}px`, borderLeft: i % 2 === 1 ? `1px solid ${skin.HERO_HAIR}` : 'none', minWidth: 0 }}>
          <Typography
            sx={{ ...skin.subSx, color: skin.HERO_MUTE, textTransform: 'uppercase', letterSpacing: skin.TRACK_CAPS, fontWeight: 500, ...skin.ellipsisSx, display: 'block', mb: '6px' }}
          >
            {s.label}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
            {s.icon && <Icon icon={s.icon} fontSize={22} color={s.accent === 'green' ? skin.HERO_MINT : skin.HERO_SOFT} style={{ flexShrink: 0 }} />}
            <Typography sx={{ fontSize: `${skin.FS_FIGURE_HERO}px`, fontWeight: 700, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums', color: skin.HERO_ON, ...skin.ellipsisSx }}>
              {s.value}
            </Typography>
          </Box>
          {s.caption && (
            <Typography sx={{ ...skin.subSx, color: skin.HERO_MUTE, display: 'block', mt: '6px', fontVariantNumeric: 'tabular-nums', ...skin.ellipsisSx }}>
              {s.caption}
            </Typography>
          )}
        </Box>
      ))}
    </Box>
  )
}

export interface StatusCheck {
  key: string
  label: string
  value: string
  ok: boolean
  /** Why it is flagged — shown ONLY when the check fails (a clear check is a silence). */
  note?: string
  onOpen?: () => void
}

/** Single-species health checks — the SignalsGrid anatomy (ONE white card, 2 × 2, hairline
 *  dividers): caps label + the check / alert mark, the value, and the finding line only
 *  when the check fails (tone ink). Each cell deep-links to its detail tab. */
export function StatusGrid({ checks }: { checks: StatusCheck[] }) {
  return (
    <Box
      sx={{
        ...skin.cardSx,
        overflow: 'hidden',
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: '1px',
        backgroundColor: skin.HAIR
      }}
    >
      {checks.map(c => (
        <StatCell key={c.key} label={c.label} value={c.value} onOpen={c.onOpen} mark={c.ok ? 'ok' : 'alert'} note={c.note} />
      ))}
    </Box>
  )
}
