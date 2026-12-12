'use client'

// ═══════════════════════════════════════════════════════════════════════════════
// AnimalCard — THE Mobile V1 animal card (user call 2026-12-11: "make this card the
// component"). It is the app's animal card reused as it is: the web port of mobile's
// NewAnimalCustomCard (src/components/tags/TagHistoryAnimalCard — Tags module, Anil),
// collapsed row + tap-the-photo expand. Screens pass an AnimalRecord; this maps our
// static record onto the card's fields and hands the details in (`info`) so the card
// never calls the backend (Species Management ids aren't backend animal ids).
//
// Rules carried here, not per screen:
//   · ID rows bold, every other row 14 medium (in the card).
//   · Site row rule (user call 2026-12-12 — corrects the old "list spans >1 site" test):
//     the card SHOWS its site, always — EXCEPT when the user has PICKED a single site
//     (a site filter on this screen, or a site chosen on the screen that opened this
//     sheet), because that site is then stated once above the list. Results that merely
//     happen to sit in one site (other filters, a one-site species) still show it.
//     The screen states the pick once: <AnimalCardScope sitePicked={!!site}> around its
//     list / sheets; every animal card inside (AnimalCard, AnimalCardRow, AnimalIdCard)
//     decides by itself. `showSite` still overrides.
//   · Weight pill = the card's neutral (recent) style — the web has no weigh date.
// ═══════════════════════════════════════════════════════════════════════════════

import React from 'react'
import TagHistoryAnimalCard from 'src/components/tags/TagHistoryAnimalCard'
import type { AnimalRecord } from 'src/types/species-management/detail'
import type { AnimalCardId } from 'src/views/pages/species-management/mobile1/detail/detailUi'

/** True when the animals sit in MORE than one site — the Site-row rule. */
export const spansSites = (animals: { site?: string }[]): boolean => new Set(animals.map(a => a.site).filter(Boolean)).size > 1

// true = the user has picked ONE site for the cards below (no scope = nothing picked).
const SitePickedCtx = React.createContext<boolean>(false)

/** Tell every animal card below that the user picked a single site (hide the Site row). */
export const AnimalCardScope: React.FC<{ sitePicked: boolean; children: React.ReactNode }> = ({ sitePicked, children }) => (
  <SitePickedCtx.Provider value={sitePicked}>{children}</SitePickedCtx.Provider>
)

/** The cards' own read of the rule. */
export const useSitePicked = (): boolean => React.useContext(SitePickedCtx)

/** Our age ("47y, 9m, 20d" or decimal years) → the backend's "N Years N Months N Days",
 *  which the card's own shortener expects. */
export const appAge = (age?: string): string | null => {
  const t = (age || '').trim()
  if (!t) return null
  const n = Number(t)
  if (Number.isFinite(n)) return `${Math.floor(n)} Years ${Math.round((n % 1) * 12)} Months`
  const y = t.match(/(\d+)\s*y/i)?.[1]
  const m = t.match(/(\d+)\s*m/i)?.[1]
  const d = t.match(/(\d+)\s*d/i)?.[1]

  return [y && `${y} Years`, m && `${m} Months`, d && `${d} Days`].filter(Boolean).join(' ') || null
}

export interface AnimalCardProps {
  animal: AnimalRecord
  /** Ordered identifiers, PRIMARY FIRST (the screen's identity setting); the AID is the
   *  card's own AAID line, so an AID entry here is skipped. */
  identifiers?: AnimalCardId[]
  /** Real photo URL, if the animal has one — else the antz logomark. */
  photo?: string
  /** Override of the Site-row rule (normally decided by the enclosing AnimalCardScope). */
  showSite?: boolean
  onClick?: () => void
}

const AnimalCard: React.FC<AnimalCardProps> = ({ animal: a, identifiers = [], photo, showSite: showSiteProp, onClick }) => {
  const sitePicked = React.useContext(SitePickedCtx)
  const showSite = showSiteProp ?? !sitePicked
  const ids = identifiers.filter(id => id.value && id.value !== a.antzId)
  const kg = String(a.weight ?? '')
    .trim()
    .replace(/\s*kgs?\.?$/i, '')
    .trim()

  return (
    <TagHistoryAnimalCard
      surface='paper'
      showSite={showSite}
      onClick={onClick}
      animal={{
        animal_id: a.antzId,
        sex: a.gender,
        default_icon: photo,
        local_identifier_name: ids[0]?.label,
        local_identifier_value: ids[0]?.value,
        user_enclosure_name: a.enclosure,
        section_name: a.section,
        site_name: a.site,
        breed_name: a.breed,
        morph_name: a.morph
      }}
      info={{
        age: appAge(a.age),
        // weight_measured_recently 1 = the card's neutral pill (no weigh date on web)
        weight: kg ? { latest_weight: kg, latest_weight_unit: 'kg', weight_measured_recently: 1 } : null,
        identifiers: ids.slice(1).map(id => ({ name: id.label, value: id.value })),
        cites: null,
        iucn: null
      }}
    />
  )
}

export default AnimalCard
