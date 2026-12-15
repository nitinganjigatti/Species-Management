/**
 * Species Management — LIVE BIRTH data layer (2026-09-11).
 *
 * FRONTEND-ONLY, the breeding-eggs recipe: everything derives from the species' REAL
 * animal records (public/species-data/detail/<id>.json → animals). A live birth in antz
 * is an ANIMAL from day one (accessionType 'Birth'; the housing offspring module's
 * Litter/LitterDrawer anatomy) — there is no intermediate record like an egg.
 *
 * NOTHING BEYOND ANTZ (hard rule 2026-09-10): the semantics here are exactly the antz
 * offspring module's — litters (window dates, sex counts, alive/dead), offspring animals,
 * known/probable/unknown parentage, fetal death (stillbirth | abortion), per-mother
 * rollups. No gestation tracking, no due dates, no invented verdicts.
 *
 * Synthesis is DETERMINISTIC (seeded off ids) so the tab is stable across reloads:
 * - babies       = the real birth-accessioned animals (birth date = accession date)
 * - litters      = same-day, same-enclosure groups of those babies (antz litter grammar)
 * - parentage    = deterministic pick from the species' real adult females/males —
 *                  known (1 id) | probable (2+ candidates) | unknown
 * - alive/dead   = deterministic flag (~1 in 8 lost) — the dump carries no per-animal fate
 * - fetal deaths = a small synthetic set (the dump has none): stillbirth | abortion
 */

import type { AnimalRecord } from 'src/types/species-management/detail'

/* ------------------------------------------------------------------ types */

export type ParentKind = 'known' | 'probable' | 'unknown'
export type FetusType = 'stillbirth' | 'abortion'
export type BabySex = 'male' | 'female' | 'undetermined'

export interface ParentRef {
  kind: ParentKind
  /** known → [theOne]; probable → the candidate ids; unknown → [] */
  ids: string[]
}

export interface BabyRecord {
  antzId: string
  name?: string
  sex: BabySex
  birthDate: string
  site?: string
  enclosure?: string
  alive: boolean
  litterId?: string
  litterNo?: number
  mother: ParentRef
  father: ParentRef
}

export interface LitterRec {
  litterId: string
  litterNo: number
  start: string
  end: string
  site?: string
  enclosure?: string
  babyIds: string[]
  males: number
  females: number
  undetermined: number
  alive: number
  dead: number
  mother: ParentRef
  father: ParentRef
}

export interface FetusRec {
  code: string
  type: FetusType
  discovered: string
  site?: string
  mother: ParentRef
}

export interface MotherRow {
  antzId: string
  name?: string
  site?: string
  enclosure?: string
  idType?: string
  identifier?: string
  litters: number
  born: number
  alive: number
  lost: number
  lastBirth: string
  babyIds: string[]
}

export interface LiveBirths {
  speciesId: number
  babies: BabyRecord[]
  litters: LitterRec[]
  fetal: FetusRec[]
  mothers: MotherRow[]
  /** every animal that can be looked up by id (parents + babies) */
  animalsById: Record<string, AnimalRecord>
}

/* ------------------------------------------------------------------ helpers */

// the module's deterministic rng (same recipe as breeding-eggs)
const rnd = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453

  return x - Math.floor(x)
}

const seedOf = (s: string) => s.split('').reduce((t, ch) => t + ch.charCodeAt(0), 0)

const sexOf = (g?: string): BabySex => {
  const s = (g || '').toLowerCase()
  if (s.startsWith('m')) return 'male'
  if (s.startsWith('f')) return 'female'

  return 'undetermined'
}

const pick = <T,>(pool: T[], seed: number): T => pool[Math.floor(rnd(seed) * pool.length) % pool.length]

/** n distinct picks (pool permitting) */
const pickN = <T,>(pool: T[], seed: number, n: number): T[] => {
  const out: T[] = []
  let s = seed
  let guard = 0
  while (out.length < Math.min(n, pool.length) && guard < 50) {
    const c = pick(pool, s)
    if (!out.includes(c)) out.push(c)
    s += 13
    guard += 1
  }

  return out
}

const parentPick = (pool: AnimalRecord[], seed: number, knownP: number, probableP: number): ParentRef => {
  if (!pool.length) return { kind: 'unknown', ids: [] }
  const r = rnd(seed)
  if (r < knownP) return { kind: 'known', ids: [pick(pool, seed + 3).antzId] }
  if (r < knownP + probableP) {
    const n = 2 + Math.floor(rnd(seed + 5) * 2) // 2–3 candidates
    const ids = pickN(pool, seed + 7, n).map(a => a.antzId)

    return ids.length >= 2 ? { kind: 'probable', ids } : { kind: 'known', ids }
  }

  return { kind: 'unknown', ids: [] }
}

/* ------------------------------------------------------------------ birth date
   antz stamps a migrated (bulk-uploaded) animal's ACCESSION date with the upload day, so
   ~200 "births" can land on one day (e.g. 2150: 195 on 2024-01-04, ages 25–60y). The
   animal's age (measured on the dump's snapshot day) is the truth: accession date stands
   only when it agrees with the age; otherwise birth = snapshot − age. */
const AGE_SNAPSHOT = Date.UTC(2026, 4, 20) // ages in the dump are measured on 2026-05-20
const DAY = 86400000
const ageDays = (age?: string): number | null => {
  const m = /^\s*(?:(\d+)y)?\s*,?\s*(?:(\d+)m)?\s*,?\s*(?:(\d+)d)?\s*$/.exec(age || '')
  if (!m || !(m[1] || m[2] || m[3])) return null

  return Number(m[1] || 0) * 365.25 + Number(m[2] || 0) * 30.44 + Number(m[3] || 0)
}
const bornOn = (a: AnimalRecord): string => {
  const acc = String(a.accessionDate).slice(0, 10)
  const days = ageDays(a.age)
  if (days == null) return acc
  const dob = AGE_SNAPSHOT - Math.round(days) * DAY
  // a junk age (born before 1900) proves nothing → keep the accession date
  if (dob < Date.UTC(1900, 0, 1)) return acc
  // within ~6 weeks of the age → the accession date IS the birth (keeps exact days)
  if (Math.abs(Date.parse(acc) - dob) <= 45 * DAY) return acc

  return new Date(dob).toISOString().slice(0, 10)
}

/* ------------------------------------------------------------------ the build */

export async function getSpeciesLiveBirths(id: number | string, animals: AnimalRecord[]): Promise<LiveBirths> {
  const speciesId = Number(id) || 0
  const all = animals ?? []
  const animalsById: Record<string, AnimalRecord> = {}
  all.forEach(a => (animalsById[a.antzId] = a))

  // the REAL births: birth-accessioned animals; accession date IS the birth date
  const born = all
    .filter(a => a.accessionType === 'Birth' && a.accessionDate)
    .map(a => ({ ...a, bornOn: bornOn(a) }))
    .sort((a, b) => a.bornOn.localeCompare(b.bornOn))

  const babySet = new Set(born.map(a => a.antzId))

  // parent pools: the species' real adults (never a baby itself); females relax to any if thin
  let femalePool = all.filter(a => sexOf(a.gender) === 'female' && !babySet.has(a.antzId))
  if (femalePool.length < 3) femalePool = all.filter(a => sexOf(a.gender) === 'female')
  let malePool = all.filter(a => sexOf(a.gender) === 'male' && !babySet.has(a.antzId))
  if (malePool.length < 3) malePool = all.filter(a => sexOf(a.gender) === 'male')

  // ---- litters: same day + same enclosure = one birth event (the antz litter unit).
  // A share of singletons stays UNLINKED (antz offspring can exist without a litter).
  const groups = new Map<string, (AnimalRecord & { bornOn: string })[]>()
  born.forEach(a => {
    const k = `${a.bornOn}|${a.enclosure || a.site || ''}`
    const g = groups.get(k)
    if (g) g.push(a)
    else groups.set(k, [a])
  })

  const litters: LitterRec[] = []
  const babies: BabyRecord[] = []
  let litterNo = 0

  const orderedGroups = [...groups.values()] // already date-ascending via `born`

  orderedGroups.forEach(g => {
    const first = g[0]
    const gSeed = seedOf(first.antzId) + speciesId
    const loose = g.length === 1 && rnd(gSeed + 1) < 0.2

    const mother = parentPick(femalePool, gSeed + 11, 0.55, 0.3)
    const father = parentPick(malePool, gSeed + 29, 0.4, 0.35)

    let litter: LitterRec | null = null
    if (!loose) {
      litterNo += 1
      litter = {
        litterId: `L-${speciesId}-${litterNo}`,
        litterNo,
        start: first.bornOn,
        end: g[g.length - 1].bornOn,
        site: first.site,
        enclosure: first.enclosure,
        babyIds: g.map(a => a.antzId),
        males: 0,
        females: 0,
        undetermined: 0,
        alive: 0,
        dead: 0,
        mother,
        father
      }
      litters.push(litter)
    }

    g.forEach(a => {
      const bSeed = seedOf(a.antzId) + speciesId
      const alive = rnd(bSeed + 41) > 0.13
      const sex = sexOf(a.gender)
      const baby: BabyRecord = {
        antzId: a.antzId,
        name: a.name,
        sex,
        birthDate: a.bornOn,
        site: a.site,
        enclosure: a.enclosure,
        alive,
        litterId: litter?.litterId,
        litterNo: litter?.litterNo,
        mother,
        father
      }
      babies.push(baby)
      if (litter) {
        if (sex === 'male') litter.males += 1
        else if (sex === 'female') litter.females += 1
        else litter.undetermined += 1
        if (alive) litter.alive += 1
        else litter.dead += 1
      }
    })
  })

  // ---- fetal deaths (synthetic — the dump has none): a small stillbirth/abortion set
  const fetal: FetusRec[] = []
  if (born.length > 0) {
    const n = Math.min(6, Math.max(2, Math.round(born.length * 0.04)))
    const today = new Date()
    for (let i = 0; i < n; i += 1) {
      const fSeed = speciesId * 31 + i * 97
      const daysBack = 30 + Math.floor(rnd(fSeed + 2) * 500)
      const d = new Date(today)
      d.setDate(d.getDate() - daysBack)
      const mother = parentPick(femalePool, fSeed + 17, 0.7, 0.3)
      const motherRec = mother.kind === 'known' ? animalsById[mother.ids[0]] : undefined
      fetal.push({
        code: `FD-${speciesId}-${101 + i}`,
        type: rnd(fSeed + 5) < 0.6 ? 'stillbirth' : 'abortion',
        discovered: d.toISOString().slice(0, 10),
        site: motherRec?.site || pick(born, fSeed + 9)?.site,
        mother
      })
    }
    fetal.sort((a, b) => b.discovered.localeCompare(a.discovered))
  }

  // ---- mothers rollup: only KNOWN-mother births attribute (probable/unknown can't)
  const byMother = new Map<string, MotherRow>()
  babies.forEach(b => {
    if (b.mother.kind !== 'known') return
    const mid = b.mother.ids[0]
    const rec = animalsById[mid]
    let row = byMother.get(mid)
    if (!row) {
      const hasRealId = !!(rec?.ring || rec?.chip)
      row = {
        antzId: mid,
        name: rec?.name,
        site: rec?.site,
        enclosure: rec?.enclosure,
        idType: rec?.idType,
        identifier: hasRealId ? rec?.ring || rec?.chip : undefined,
        litters: 0,
        born: 0,
        alive: 0,
        lost: 0,
        lastBirth: b.birthDate,
        babyIds: []
      }
      byMother.set(mid, row)
    }
    row.born += 1
    if (b.alive) row.alive += 1
    else row.lost += 1
    if (b.birthDate > row.lastBirth) row.lastBirth = b.birthDate
    row.babyIds.push(b.antzId)
  })
  litters.forEach(l => {
    if (l.mother.kind === 'known') {
      const row = byMother.get(l.mother.ids[0])
      if (row) row.litters += 1
    }
  })
  // loose known-mother babies count as a birth event too
  babies.forEach(b => {
    if (!b.litterId && b.mother.kind === 'known') {
      const row = byMother.get(b.mother.ids[0])
      if (row) row.litters += 1
    }
  })

  const mothers = [...byMother.values()].sort((a, b) => b.lastBirth.localeCompare(a.lastBirth))

  return { speciesId, babies, litters, fetal, mothers, animalsById }
}
