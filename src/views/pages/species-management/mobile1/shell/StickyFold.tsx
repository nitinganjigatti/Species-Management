'use client'

// ═══════════════════════════════════════════════════════════════════════════════
// StickyFold — Mobile V1's ONE sticky-top / scroll-fold kit piece (user ask 2026-12-09).
//
//   ┌ shell top bar (IpadShell, sticky top 0) ┐
//   ├ pinned   — page header + tabs           ┤  ← stays pinned while scrolling
//   ├ fold     — search / filter row          ┤  ← folds away on scroll DOWN, returns on scroll UP
//   └──────── one shadow under the whole block ┘
//
// Pages pass content only; spacing / shadow / motion live here. Sits full-bleed:
// it cancels the shell's GUTTER with negative margins so the white block spans the
// phone edge-to-edge, and pads its own content back to BAR_PAD.
// ═══════════════════════════════════════════════════════════════════════════════

import React, { ReactNode, useEffect, useRef, useState } from 'react'

import Box from '@mui/material/Box'

import * as skin from 'src/views/pages/species-management/mobile1/skin'

/**
 * Scroll-direction fold signal. Returns true while the fold row should be hidden:
 * scrolling DOWN past `threshold` folds; any scroll UP (or returning to the top) unfolds.
 * `jitter` ignores sub-pixel / momentum noise.
 */
export const useScrollFold = (threshold = 120, travel = 32, lockMs = 360): boolean => {
  const [folded, setFolded] = useState(false)
  const foldedRef = useRef(false)
  // Where the current gesture's travel is measured from (moves with the scroll while it keeps going the same way).
  const anchor = useRef(0)
  // Folding/unfolding changes the page height → the browser re-anchors scrollY → a fake scroll in the
  // opposite direction → the fold flips back → endless flicker (user 2026-12-09). Ignore scroll events
  // while the fold animates, and only flip after a REAL `travel` px in one direction.
  const lockUntil = useRef(0)

  useEffect(() => {
    anchor.current = window.scrollY
    const set = (v: boolean) => {
      if (foldedRef.current === v) return
      foldedRef.current = v
      setFolded(v)
      lockUntil.current = performance.now() + lockMs
    }
    const onScroll = () => {
      const y = window.scrollY
      if (performance.now() < lockUntil.current) {
        anchor.current = y // the fold's own layout shift — not the user's gesture

        return
      }
      if (y <= threshold) {
        set(false)
        anchor.current = y

        return
      }
      const d = y - anchor.current
      if (foldedRef.current ? d < -travel : d > travel) {
        set(!foldedRef.current)
        anchor.current = y
      } else if (foldedRef.current ? d > 0 : d < 0) {
        anchor.current = y // still going the way we already are → measure the next turn from here
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold, travel, lockMs])

  return folded
}

/** True once the page has scrolled past `threshold` — for showing the block's shadow only when content runs under it. */
export const useScrolledPast = (threshold = 2): boolean => {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const onScroll = () => setPast(window.scrollY > threshold)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])

  return past
}

export interface StickyFoldProps {
  /** Always pinned: page header + tabs. */
  pinned: ReactNode
  /** Folds on scroll down, returns on scroll up: search / filter row. */
  fold?: ReactNode
  /** Force the fold open (e.g. while its search input has focus). */
  holdOpen?: boolean
  /** Pad the pinned / fold content to BAR_PAD (default). Pass false when the content brings its own padding. */
  padded?: boolean
}

const StickyFold: React.FC<StickyFoldProps> = ({ pinned, fold, holdOpen = false, padded = true }) => {
  const folded = useScrollFold() && !holdOpen
  const scrolled = useScrolledPast()
  const pad = padded ? `${skin.BAR_PAD}px` : 0

  // The fold NEVER changes layout height (Fable review 2026-12-09): the sticky block keeps its open
  // height in flow; folding only slides the fold row up UNDER the pinned row (transform) and hands the
  // block's edge (hairline + shadow) to the pinned row. Nothing below moves → scrollY never re-anchors
  // → no flicker loop, even on a short list. The empty strip left behind is transparent and click-through,
  // so cards scroll visibly beneath it.
  const edge = (on: boolean) => ({
    borderBottom: `1px solid ${on ? skin.HAIR : 'transparent'}`,
    boxShadow: on && scrolled ? skin.SHADOW_PIN : 'none'
  })

  return (
    <Box
      sx={{
        position: 'sticky',
        // Directly under the shell bar (which carries the safe-area inset on top).
        top: `calc(env(safe-area-inset-top) + ${skin.SHELL_BAR_H}px)`,
        // Below the shell bar (appBar 1100) so the block's shadow never paints over it.
        zIndex: 1090,
        // Full-bleed: cancel the shell gutter (sides + top) so the white block meets the bar.
        mx: `-${skin.GUTTER}px`,
        mt: `-${skin.GUTTER}px`,
        mb: `${skin.STACK_GAP}px`,
        overflowAnchor: 'none',
        pointerEvents: 'none'
      }}
    >
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          pointerEvents: 'auto',
          bgcolor: 'common.white',
          px: pad,
          pt: padded ? `${skin.CARD_PAD}px` : 0,
          pb: fold ? 0 : padded ? `${skin.CARD_PAD}px` : 0,
          ...(fold ? edge(folded) : edge(true)),
          transition: skin.phoneTransition(['box-shadow', 'border-color'])
        }}
      >
        {pinned}
      </Box>
      {fold && (
        <Box
          aria-hidden={folded}
          sx={{
            bgcolor: 'common.white',
            px: pad,
            pt: `${skin.CARD_PAD}px`,
            pb: padded ? `${skin.CARD_PAD}px` : 0,
            ...edge(!folded),
            transform: folded ? 'translateY(-100%)' : 'translateY(0)',
            opacity: folded ? 0 : 1,
            visibility: folded ? 'hidden' : 'visible',
            pointerEvents: folded ? 'none' : 'auto',
            transition: `${skin.phoneTransition(['transform', 'opacity', 'box-shadow', 'border-color'])}, visibility ${skin.DUR_PHONE}`
          }}
        >
          {fold}
        </Box>
      )}
    </Box>
  )
}

export default StickyFold
