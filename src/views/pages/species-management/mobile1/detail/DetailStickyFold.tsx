'use client'

// ═══════════════════════════════════════════════════════════════════════════════
// DetailStickyFold — the species-detail variant of shell/StickyFold (Mobile V1, 2026-12-09).
//
// StickyFold is IN-FLOW: it is the first thing on a page and pins from the start. The
// detail page is different — its own tab rail sits in-flow UNDER the hero banner, and the
// pinned block should only APPEAR once that rail has scrolled up under the shell bar.
// So this one is an OVERLAY: a zero-height sticky wrapper (never reflows the page) that
// reveals a white block when `show` is true:
//
//   ┌ shell top bar (IpadShell, sticky top 0) ┐
//   ├ fold    — compact identity row          ┤  ← folds on scroll DOWN, returns on scroll UP (useScrollFold)
//   ├ pinned  — tab rail (+ docked sub-tabs)  ┤  ← stays while `show`
//   └──────── one shadow under the whole block ┘
//
// Same tokens as StickyFold: pins at calc(safe-area + SHELL_BAR_H), z 1090 (under the
// shell bar's appBar 1100), full-bleed over the GUTTER, SHADOW_PIN, DUR_PHONE motion.
// The forwarded ref is the sticky wrapper — callers measure it to know where the pin
// line is (its rect.top once stuck), so the trigger needs no safe-area arithmetic.
//
// Candidate for StickyFold itself: an `overlay` + `show` mode and a `foldPosition='top'`
// option would let this file collapse into the shell kit piece.
// ═══════════════════════════════════════════════════════════════════════════════

import React, { forwardRef, ReactNode } from 'react'

import Box from '@mui/material/Box'

import * as skin from 'src/views/pages/species-management/mobile1/skin'
import { useScrollFold } from 'src/views/pages/species-management/mobile1/shell/StickyFold'

export interface DetailStickyFoldProps {
  /** Engaged — the page's in-flow tab rail has scrolled up under the pin line. */
  show: boolean
  /** Always visible while engaged: the tab rail (+ docked sub-tabs). Brings its own padding. */
  pinned: ReactNode
  /** Sits ABOVE `pinned`; folds away on scroll down, returns on scroll up. Brings its own padding. */
  fold?: ReactNode
}

const DetailStickyFold = forwardRef<HTMLDivElement, DetailStickyFoldProps>(({ show, pinned, fold }, ref) => {
  const folded = useScrollFold()
  const foldOpen = show && !folded

  return (
    <Box
      ref={ref}
      sx={{
        position: 'sticky',
        top: `calc(env(safe-area-inset-top) + ${skin.SHELL_BAR_H}px)`,
        zIndex: 1090,
        height: 0,
        mx: `-${skin.GUTTER}px`
      }}
    >
      <Box
        aria-hidden={!show}
        sx={{
          bgcolor: '#ffffff',
          borderBottom: `1px solid ${skin.HAIR}`,
          boxShadow: skin.SHADOW_PIN,
          // visibility + opacity + a small slide — never a big translate (a translated
          // block parks above the wrapper's slot and shows at load)
          opacity: show ? 1 : 0,
          visibility: show ? 'visible' : 'hidden',
          pointerEvents: show ? 'auto' : 'none',
          transform: show ? 'translateY(0)' : 'translateY(-8px)',
          transition: `${skin.phoneTransition(['opacity', 'transform'])}, visibility ${skin.DUR_PHONE}`
        }}
      >
        {fold && (
          // grid-rows 1fr ↔ 0fr: animates to the row's real height, no magic numbers
          <Box
            aria-hidden={!foldOpen}
            sx={{
              display: 'grid',
              gridTemplateRows: foldOpen ? '1fr' : '0fr',
              opacity: foldOpen ? 1 : 0,
              transition: skin.phoneTransition(['grid-template-rows', 'opacity'])
            }}
          >
            <Box sx={{ minHeight: 0, overflow: 'hidden', visibility: foldOpen ? 'visible' : 'hidden', transition: `visibility ${skin.DUR_PHONE}` }}>
              {fold}
            </Box>
          </Box>
        )}
        {pinned}
      </Box>
    </Box>
  )
})

DetailStickyFold.displayName = 'DetailStickyFold'

export default DetailStickyFold
