'use client'

// Mobile V1 kit (2026-12-10) — ParentRefText: THE parentage grammar as an inline fact (the
// antz offspring semantics, nothing beyond): the parent's id when KNOWN · `Probable (N)` when
// the record names N candidates (tappable → the candidate sheet, kit LinkText) · `Unknown`
// otherwise. One source for the Live Birth births cards, the mother page's litter cards and
// any other card line that names a parent.

import React from 'react'
import { LinkText, ToneText } from 'src/views/pages/species-management/mobile1/kit/RecordHead'

export interface ParentRefLike {
  kind: 'known' | 'probable' | 'unknown' | string
  ids: string[]
}

export const ParentRefText: React.FC<{
  parent: ParentRefLike
  /** Display id of a known parent (real ring/chip beats the AID). */
  labelOf: (id: string) => string
  /** Probable → open the candidates. Without it the marker is plain accent text. */
  onProbable?: (ids: string[]) => void
}> = ({ parent, labelOf, onProbable }) => {
  if (parent.kind === 'known' && parent.ids[0]) return <ToneText>{labelOf(parent.ids[0])}</ToneText>
  if (parent.kind === 'probable' && parent.ids.length) {
    const text = `Probable (${parent.ids.length})`

    return onProbable ? <LinkText onClick={() => onProbable(parent.ids)}>{text}</LinkText> : <ToneText tone='accent'>{text}</ToneText>
  }

  return <>Unknown</>
}

export default ParentRefText
