// ═══════════════════════════════════════════════════════════════════════════════
// iPad 3 SKIN — the Command Centre design language, lifted verbatim from
// /Users/nitin/Project/command-centre-Naveen (src/index.css + src/exec/system.tsx).
// This file is the ONE place iPad 3's look is decided; every ipad3 component reads
// from here instead of hardcoding. Values that overlap the antz theme (#37bd69,
// #006d35, #dae7df, …) stay theme-token reads at call sites; this file carries what
// the antz theme does NOT have (warm ink ramp, hairline, sage ground, emerald hero,
// motion curve). Fonts stay Inter by direction (2026-08-26) — CC's Figtree/Nunito
// split is intentionally NOT ported; numerals still get tabular-nums everywhere.
// ═══════════════════════════════════════════════════════════════════════════════

/** Warm near-black ink ramp — CC types EVERYTHING in these, never pure black. */
export const INK = '#1c1a16' // primary text
export const INK2 = '#3d3a34' // headings, section titles
export const MUTED = '#5c574f' // secondary body, list meta
export const FAINT = '#736e67' // notes, units, captions, table headers
export const VALUE = '#2f2424' // figures / numbers (warm)
export const HERO_INK = '#08100C' // hero figures only (green-black)
// ONE tracking token for ALL uppercase text (user 2026-09-07); normal-case text carries NO letterSpacing.
export const TRACK_CAPS = '0.08em'

/** Surfaces & separation. Cards are white on the sage ground with a hairline —
 *  CC has essentially NO card shadows (five shadows in the whole app). */
export const GROUND = '#e8f4f2' // the page ground — iPad 3 mint-teal (user hex, 2026-09-01)
export const SURFACE = '#f2fff8' // = antz customColors.Surface — tooltip header band etc.
export const ON_SURFACE = '#44544a' // = antz customColors.OnSurfaceVariant — primary ink on Surface
export const NEUTRAL_SEC = '#7a8684' // = antz customColors.neutralSecondary — tooltip labels
export const HAIR = '#f0efec' // the universal hairline / border
export const CARD_RADIUS = '8px' // Mobile V1: 8px max on every box (user 2026-12-09 "8px fix"); only true circles round
export const TRACK = '#dae7df' // unfilled meters/bars (= antz SurfaceVariant)
export const GRID = 'rgba(0,0,0,0.05)' // chart gridlines (neutral05)

/** Accent duality (CC's load-bearing rule): brand brights are FILLS ONLY;
 *  any accent that is also type/stroke wears the deep ink. */
export const ACCENT_FILL = '#37bd69' // = antz primary.main
export const ACCENT_INK = '#006d35' // = antz primary.dark — THE accent text ink
export const ADD_PRIMARY = '#00afd6' // = antz customColors.addPrimary — the antz blue (info / neutral-positive counts)

/** Semantic tones — split between type and marks on purpose (brand amber/error
 *  fail contrast at caption sizes). */
export const TONE_TYPE = { good: '#006d35', warn: '#b45309', bad: '#dc2626', neutral: '#44544a' } as const
export const TONE_FILL = { good: '#37bd69', warn: '#e4b819', bad: '#e93353', neutral: '#839d8d' } as const
export const TONE_SOFT = { good: '#e1f9ed', warn: '#fcf4ae', bad: '#ffd3d3', neutral: '#dae7df' } as const

/** Categorical series ramp (CVD-ordered) — for genuinely unlike categories only;
 *  default chart palette is lightness steps of ONE accent. */
export const SERIES = ['#006d35', '#00abab', '#1f415b', '#e4b819', '#00afd6', '#fa6140', '#e93353', '#839d8d'] as const

/** Lightness-step helper — CC flattens over white (mix), never uses opacity,
 *  so stacked marks stay crisp. step(0)=full accent, then 0.66, 0.46, … */
const STEPS = [1, 0.66, 0.46, 0.31, 0.2, 0.13]
export const mixOverWhite = (hex: string, a: number): string => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (shift: number) => Math.round(((n >> shift) & 255) * a + 255 * (1 - a))

  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`
}
export const step = (accent: string, i: number) => mixOverWhite(accent, STEPS[i] ?? 0.1)

/** Fill → stroke/type pairing (CC's `strokeOf`): when an accent must be drawn thin
 *  or written as text, it swaps to its deep ink partner. */
export const STROKE_OF: Record<string, string> = {
  '#37bd69': '#006d35',
  '#00d6c9': '#1f515b',
  '#00abab': '#1f515b',
  '#e4b819': '#8a6d00',
  '#fa6140': '#b8360f',
  '#00afd6': '#1f415b'
}
export const strokeOf = (fill: string): string => STROKE_OF[fill.toLowerCase()] ?? fill

/** The species hero — the ONE dark surface in the language. The tab rail's active
 *  pill (#2f6449) and its icons (#8fd6ae) are matched to this ramp: move together. */
export const HERO_RAMP = 'linear-gradient(145deg, #3e7d5d 0%, #2f6449 52%, #245239 100%)'
export const HERO_MID = '#2f6449' // sliding tab pill
export const HERO_ON = '#eef8f1' // mint-white — title & figures on the hero
export const HERO_SOFT = '#c8e2d1' // binomial, badge text
export const HERO_MUTE = '#b4d4c0' // labels, sub-figures, lineage
export const HERO_MINT = '#8fd6ae' // stat icons, active-tab icon
export const HERO_HAIR = 'rgba(255,255,255,0.2)' // only separation on the hero
export const HERO_GLASS = 'rgba(255,255,255,0.16)' // pills & back button on the hero
export const HERO_SHADOW = '0 3px 18px rgba(15,42,30,0.10)' // the hero's own lift

/** iPad 3 detail tab rail (user hexes, 2026-09-01) — the active pill goes slate-navy
 *  with the banner-green icon inside; resting icons wear the same slate-navy. */
export const TAB_PILL = '#1f515b' // active tab pill fill
export const TAB_ICON_ON = '#52f990' // icon inside the active pill
export const TAB_ICON_OFF = '#1f515b' // icons on resting (non-active) tabs

/** Segmented view toggles (user hexes 2026-09-01) — slate-navy track at 15%,
 *  active segment's text + icon in the full-strength slate-navy. */
export const TOGGLE_TRACK = '#E8F4F2' // pale teal track (user call 2026-09-05; was #1F515B @ 15%)
export const TOGGLE_ON = '#1f515b' // active segment ink (text + icon)

/** The species-detail BANNER — iPad 3 bluish ramp (Figma 62:652 overlay 62:654,
 *  2026-09-01) and semantic figure inks (all three inks = existing antz theme tokens). */
export const BANNER_GRAD = 'linear-gradient(119.68089465958582deg, rgb(37,93,104) 3.3851%, rgb(22,54,79) 67.734%)'
// Same ramp at 90% — laid over the species photo so it ghosts through the banner
// (the Figma layer is exactly this 0.9-alpha gradient over the full-bleed photo).
export const BANNER_GRAD_SCRIM =
  'linear-gradient(119.68089465958582deg, rgba(37,93,104,0.9) 3.3851%, rgba(22,54,79,0.9) 67.734%)'
// Site card photo overlay (user call 2026-12-12): plain black at 20% (not the navy ramp)
// so the photo keeps its own colour while the white name + figures stay legible.
export const SITE_PHOTO_SCRIM = 'linear-gradient(rgba(0,0,0,0.2), rgba(0,0,0,0.2))'
/** The app's enclosure glyph for the EnclosureCard icon well. */
export const ENCLOSURE_ICON = '/images/housing/enclosure-icon-colored.svg'
/** Placeholder site photos = the antz mobile app's own background photos (assets/images/
 *  background/Background1–4) until real antz `site_image`s reach our data. */
export const SITE_PHOTOS = [1, 2, 3, 4].map(i => `/images/species-management/sites/site-${i}.png`)
export const BANNER_YELLOW = '#ffe86e' // = antz customColors.antzNotes80 — Animals
export const BANNER_GREEN = '#52f990' // = antz customColors.PrimaryContainer — Male / Female
export const BANNER_TEAL = '#00d6c9' // = antz customColors.Secondary — Site / Enclosure
export const BANNER_CELL = 'rgba(0,0,0,0.10)' // stat-cell wash over the gradient
export const BANNER_CELL_HAIR = 'rgba(255,255,255,0.10)' // divider between cells
export const BANNER_PHOTO_SHADOW = '7px 4px 54px 0 rgba(0,0,0,0.25)' // photo card lift
export const BANNER_PHOTO_SCRIM = 'rgba(0,0,0,0.40)' // wash over the photo

/** The five shadows CC allows — nothing else casts. */
export const SHADOW_LIFT = '0 1px 2px rgba(15,42,30,0.06)'
export const SHADOW_RAISED = '0 10px 30px rgba(20,40,30,0.14)'
export const SHADOW_TIP = '0 8px 24px rgba(8,16,12,0.28)' // chart tooltip
export const SHADOW_MODAL = '0 24px 70px rgba(15,18,16,0.22)' // sheets / modals
export const TAB_TRACK_INSET = 'inset 0 0 0 1px rgba(31,81,91,0.07)' // tab-strip track stroke

/** Motion — CC's house curve; no springs, no overshoot. */
export const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
export const DUR_FAST = '130ms' // press / hover
export const DUR_STD = '220ms' // content changing in place
export const DUR_EMPH = '320ms' // a surface arriving
export const DUR_REVEAL = '560ms' // a data mark drawing itself in

/** Focus ring — one value everywhere, never browser blue. */
export const FOCUS_RING = 'rgba(55,189,105,0.45)'

/** ── The species-table language (CC speciesList's page inks) ──────────────
 *  The table header is a pale teal-green (not a grey), rows separate with ONE
 *  horizontal hairline (no vertical rules), and only two figures wear colour:
 *  population/births in the list green, deaths in the soft coral. Zeros print
 *  as an em dash in the pale ink — "0 deaths" is a silence, not a finding. */
export const TABLE_HEAD_BG = '#ddebe9' // header bar fill — iPad 3 teal wash (user hex, 2026-09-01)
export const TABLE_HEAD_BG_SUB = '#E8F4F2' // grouped-table LEAF header tier — one shade lighter than the group tier (user hex, 2026-09-09)
export const TABLE_HEAD_INK = '#4a6156' // header type — muted dark green, uppercase
export const ROW_LINE = '#eef1ee' // the one row separator
export const ROW_HOVER = '#f4f9f6' // row / option hover wash
export const CORAL = '#d4553a' // deaths & the critical figure — never the alarm red
export const LIST_GREEN = '#1f6b45' // population/births figures + filter accents
export const DASH_INK = '#a9b3ad' // the em-dash / absent-figure ink

// ── Animal identity card (Figma Antz-Mobile 38280:31073, adopted 2026-09-02) ──
// The mobile app's animal-card grammar: 84px photo/placeholder block with a gender
// badge riding its top-left corner + a max-2 identifier stack (primary bold navy).
// Badge fills are the MOBILE tag scale (MD3_Antz) — NOT the banner sex hues below;
// scoped to the card while the two systems coexist (Medical preventive tables first).
export const ANIMAL_TAG: Record<string, string> = {
  male: '#00d6c9', // = MD3_Antz/Secondary
  female: '#fc917a',
  undetermined: '#f07187', // "UD"
  indetermined: '#79d5e9', // "ID"
  group: '#66a786', // wider chip, carries the group count ("G 12")
  mortality: '#4a0415' // = MD3_Antz/OnErrorContainer — dead animals
}
export const CARD_ID_INK = '#1f515b' // primary-identifier ink (= TAB_PILL navy / MD3 OnPrimaryContainer)
export const CARD_PLACEHOLDER_BG = GROUND // no-photo block = the mint displaybgPrimary (#e8f4f2)

// Banner tag hues (user-specified 2026-08-28) — the sex/chip tags under the hero strip.
export const BANNER_TAG_MALE = '#00afd6'
export const BANNER_TAG_FEMALE = '#fa6140' // = customColors.Tertiary
export const BANNER_TAG_UNSEXED = '#e93353'
// Search fills are CONTEXTUAL — the rule keys on the SURFACE BEHIND the search
// (user standard 2026-09-01, clarified 2026-09-02): on a WHITE surface (cards, white
// Sheet bodies) it's the quiet FIELD_BG grey with no outline; on the mint/sage GROUND
// (page ground, sage drill sheets) it's SEARCH_BG white + HAIR outline.
export const FIELD_BG = '#f4f6f4' // quiet fill — searches in white sections + tiles
// Dropdown triggers wear ONE border everywhere (user call 2026-09-02: the darker grey,
// never the HAIR hairline — three different weights on one row read as three components).
export const DROPDOWN_BORDER = '#c3cec7' // = antz OutlineVariant
export const CONTROL_H = 44 // ONE height for every dropdown/search control in a row
export const DROPDOWN_BORDER_HOVER = '#839d8d' // = antz Outline
export const SEARCH_BG = '#ffffff' // search fill on the mint ground / sheet bodies
export const RIBBON_FEMALE = '#8fd9ae' // sex ribbon: female step
export const RIBBON_UNSEXED = '#dcebe1' // sex ribbon: the pale undetermined step

/** IUCN Red List — the published fills, non-negotiable. The FILL carries the
 *  encoding; type set beside it is always readable ink (CC's contrast rule —
 *  the standard's own yellow is 1.9:1 on white). NE's published fill is WHITE,
 *  so it alone carries an outline. */
export const RED_LIST: { code: string; name: string; fill: string; outline?: string }[] = [
  { code: 'EX', name: 'Extinct', fill: '#000000' },
  { code: 'EW', name: 'Extinct in the Wild', fill: '#542344' },
  { code: 'CR', name: 'Critically Endangered', fill: '#D81E05' },
  { code: 'EN', name: 'Endangered', fill: '#FC7F3F' },
  { code: 'VU', name: 'Vulnerable', fill: '#F9E814' },
  { code: 'NT', name: 'Near Threatened', fill: '#CCE226' },
  { code: 'LC', name: 'Least Concern', fill: '#60C659' },
  { code: 'DD', name: 'Data Deficient', fill: '#D1D1C6' },
  { code: 'NE', name: 'Not Evaluated', fill: '#ffffff', outline: '#c8c3ba' },
  { code: 'NC', name: 'Not Checked', fill: '#B7B7B7' }
]
/** Regionally Extinct (RE) — the regional code the antz app's IUCN scale shows that the
 *  global list lacks (published regional fill). */
export const RED_LIST_RE_FILL = '#8f4a7c'

/** card-press — CC's universal pressed feel (asymmetric on purpose). */
export const cardPressSx = {
  transition: `transform ${DUR_STD} ${EASE}`,
  '&:active': { transform: 'scale(0.98)', transitionDuration: DUR_FAST }
} as const

/** The canonical CC card: white on sage, hairline, 16px radius, NO shadow. */
export const cardSx = {
  backgroundColor: '#ffffff',
  border: `1px solid ${HAIR}`,
  borderRadius: CARD_RADIUS,
  boxShadow: 'none'
} as const

// ═══════════════════════════════════════════════════════════════════════════════
// MOBILE V1 PHONE TOKENS (HARD standard 2026-12-09, target 390px). The ONE place
// phone spacing / type / motion is decided — screens read these, never per-screen values.
// ═══════════════════════════════════════════════════════════════════════════════
/** Spacing (px). GUTTER = screen edge; CARD_PAD = inside a white box on the ground
 *  (sections, sub-sections, inner items); BAR_PAD = full-width white bar / header / sheet head. */
export const GUTTER = 16
export const CARD_PAD = 12
export const BAR_PAD = 16
/** Gap between stacked cards / sections on the ground. */
export const STACK_GAP = 12
/** Inline gaps (px): GAP_SM between sibling controls / columns inside a card; GAP_XS
 *  between a label and its line, or a hit-area bleed. */
export const GAP_SM = 8
export const GAP_XS = 4
/** Radius — 8px max on every box; only true circles round. */
export const RADIUS = 8
/** Type scale (px) — floor 12, never 10. title 16 / body 14 / sub 12; card heading 16 medium. */
export const FS_TITLE = 16
export const FS_BODY = 14
export const FS_SUB = 12
/** Chart MONTH-AXIS labels (Jan…Dec) ONLY — 10px. The user's single named exception to the
 *  12px floor (2026-12-12): nothing else in the module may use it. */
export const FS_CHART_MONTH_AXIS = 10
/** App header title (antz mobile app Header.tsx Antz_Medium_Medium 20/500) — the ONE agreed exception to the 16 title cap. */
export const FS_HEADER = 20
/** THE key-figure size (px) — stat cells (SignalsGrid / StatCell), the record card's figure
 *  (FigureCard), SplitCells lg, ProfileStatsCard, chart-title totals. Declared once here. */
export const FS_FIGURE = 22
/** The ONE hero step — the dashboard VerdictBand's figures on the dark hero ramp (the
 *  screen's single headline sits one step above every other figure). */
export const FS_FIGURE_HERO = 26
export const titleSx = { fontSize: `${FS_TITLE}px`, fontWeight: 600, color: INK, lineHeight: 1.3 } as const
export const cardHeadingSx = { fontSize: `${FS_TITLE}px`, fontWeight: 500, color: INK, lineHeight: 1.3 } as const
export const bodySx = { fontSize: `${FS_BODY}px`, fontWeight: 400, color: INK2, lineHeight: 1.4 } as const
export const subSx = { fontSize: `${FS_SUB}px`, fontWeight: 400, color: FAINT, lineHeight: 1.35 } as const
/** One-line label that never overflows sideways. */
export const ellipsisSx = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 } as const
/** Minimum tap target. */
export const TAP = 44
/** Phone transition — tabs / toggles / open-close (~280ms on the house curve). */
export const DUR_PHONE = '280ms'
export const phoneTransition = (props: string[]) => props.map(p => `${p} ${DUR_PHONE} ${EASE}`).join(', ')
/** Shell top bar height (px, excluding the safe-area inset) — StickyFold pins directly beneath it. */
export const SHELL_BAR_H = 56
/** Shadow under the WHOLE pinned block (shell bar + StickyFold read as one). */
export const SHADOW_PIN = '0 4px 12px rgba(15,42,30,0.10)'
/** Phone card: white on the ground, hairline, 8px, CARD_PAD inside. */
export const phoneCardSx = { ...cardSx, p: `${CARD_PAD}px` } as const
/** Equal-width side-by-side buttons / controls: wrap a row in this. */
export const equalRowSx = { display: 'grid', gridAutoFlow: 'column', gridAutoColumns: '1fr', gap: '8px' } as const

// ═══════════════════════════════════════════════════════════════════════════════
// ANTZ-APP CONTROL ROLES (Mobile V1 kit, 2026-12-09) — the mobile app's task-list
// controls (TaskListControls / TaskChoiceChip / TaskTabs) mapped onto the skin: ONE
// token per role, each pointing at an existing skin value (no new hues).
// ═══════════════════════════════════════════════════════════════════════════════
/** Side of every control-row box (drop chip height, search square, filter square). */
export const CHIP_H = 40
/** Drop chip, unset: the mint ground fill (= app displaybgPrimary) + the theme ink. */
export const CHIP_FILL = GROUND
export const CHIP_INK = ON_SURFACE
/** Drop chip, set / pill tab, picked: slate-navy fill (= app onPrimaryContainer) + white ink. */
export const CHIP_FILL_ON = TAB_PILL
export const CHIP_INK_ON = SEARCH_BG // white
/** Search square + filter square: white box with the dropdown outline. */
export const BOX_FILL = SEARCH_BG
export const BOX_LINE = DROPDOWN_BORDER // = app outlineVariant
/** Filter-count badge: brand green fill, white figure. */
export const BADGE_FILL = ACCENT_FILL
/** Tab counts at rest (pill + underline). */
export const TAB_COUNT = NEUTRAL_SEC
/** Underline tabs: full-width hairline under the rail, green line under the picked tab
 *  (fill green — it is a mark), picked label in the accent INK (CC rule: brights never set type). */
export const TAB_HAIR = DROPDOWN_BORDER
export const TAB_LINE = ACCENT_FILL
export const TAB_LINE_INK = ACCENT_INK

// ═══════════════════════════════════════════════════════════════════════════════
// OPTION SHEET ROLES (Mobile V1 kit OptionSheet, 2026-12-09) — the antz app's task-module
// option sheet (TaskAssessmentOptionSheet / TaskSheetRow / TaskStickyFooter) on the skin.
// Each points at an existing value (no new hues).
// ═══════════════════════════════════════════════════════════════════════════════
/** Picked row wash (= app primary @10% → antz customColors.OnBackground). */
export const OPTION_ON_WASH = TONE_SOFT.good
/** Picked row label ink (accent INK — CC rule: brights never set type). */
export const OPTION_ON_INK = ACCENT_INK
/** Radio / checkbox mark, picked (= antz primary.main) and resting (= antz Outline). */
export const OPTION_MARK_ON = ACCENT_FILL
export const OPTION_MARK_OFF = DROPDOWN_BORDER_HOVER
/** Row label ink (= antz OnSurfaceVariant) + note ink (= neutralSecondary). */
export const OPTION_INK = ON_SURFACE
export const OPTION_NOTE = NEUTRAL_SEC
/** Hairline between rows + under the sheet header (= antz OutlineVariant). */
export const OPTION_HAIR = DROPDOWN_BORDER
/** Option row min height + the Done button height (app 56). */
export const OPTION_ROW_H = 56
/** Space between option rows; the straight divider sits in its middle (user 2026-12-09). */
export const OPTION_ROW_GAP = 8
/** The Done bar's soft top shadow — the list reads as sliding under it (app TASK_FOOTER_SHADOW). */
export const SHADOW_FOOTER = '0 -4px 7px rgba(0,0,0,0.06)'
/** How long the tick shows before a single-choice sheet closes (app PICK_HOLD_MS). */
export const PICK_HOLD_MS = 160
