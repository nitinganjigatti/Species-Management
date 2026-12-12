'use client'

import { useShellTitle } from 'src/views/pages/species-management/mobile1/shell/IpadShell'
import React, { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Box, CircularProgress } from '@mui/material'
import { useQuery } from '@tanstack/react-query'

import * as detailApi from 'src/lib/api/species-management/detail'
import { HeroPhotoContext, HERO_PHOTOS } from 'src/views/pages/species-management/mobile1/detail/detailUi'
import { getSpeciesEggs } from 'src/lib/api/species-management/eggs'
import { getSpeciesBreeding } from 'src/lib/api/species-management/breeding-eggs'
import { getSpeciesLiveBirths } from 'src/lib/api/species-management/breeding-births'
import type { SpeciesDetailTab } from 'src/types/species-management/detail'
import SpeciesDetailView from 'src/views/pages/species-management/mobile1/detail/SpeciesDetailView'
import OverviewTab from 'src/views/pages/species-management/mobile1/detail/tabs/OverviewTab'
import ProfileTab from 'src/views/pages/species-management/mobile1/detail/tabs/ProfileTab'
import PopulationTab from 'src/views/pages/species-management/mobile1/detail/tabs/PopulationTab'
import LedgerTab from 'src/views/pages/species-management/mobile1/detail/tabs/LedgerTab'
import PairingTab from 'src/views/pages/species-management/mobile1/detail/tabs/PairingTab'
import HousingTab from 'src/views/pages/species-management/mobile1/detail/tabs/HousingTab'
import CircleOfLifeTab from 'src/views/pages/species-management/mobile1/detail/tabs/CircleOfLifeTab'
import EggsTab from 'src/views/pages/species-management/mobile1/detail/tabs/EggsTab'
import LiveBirthTab from 'src/views/pages/species-management/mobile1/detail/tabs/LiveBirthTab'
import AssessmentsTab from 'src/views/pages/species-management/mobile1/detail/tabs/AssessmentsTab'
import MedicalTab from 'src/views/pages/species-management/mobile1/detail/tabs/MedicalTab'
import HospitalTab from 'src/views/pages/species-management/mobile1/detail/tabs/HospitalTab'
import LabTab from 'src/views/pages/species-management/mobile1/detail/tabs/LabTab'
import MortalityTab from 'src/views/pages/species-management/mobile1/detail/tabs/MortalityTab'
import NecropsyTab from 'src/views/pages/species-management/mobile1/detail/tabs/NecropsyTab'
import { V2TypeScale } from 'src/views/pages/species-management/mobile1/detail/detailUi'

// Backend endpoints don't exist yet — don't hammer with retries; surface empty states instead.
// Called unconditionally in a fixed order every render, so it's hook-safe.
const useTabQuery = <T,>(key: unknown[], fn: () => Promise<T>, enabled: boolean) =>
  useQuery<T>({ queryKey: key, queryFn: fn, enabled, retry: false, staleTime: 60_000 })

const Loading = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
    <CircularProgress />
  </Box>
)

const IpadDetailContainer = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const id = String((params as Record<string, string>)?.id || '')

  // Deep-links (e.g. from the dashboard's single-species mode) land on a specific tab via ?tab=.
  const VALID_TABS: SpeciesDetailTab[] = [
    // 'overview' — tab HIDDEN for now (user call 2026-09-07); deep-links fall back to profile
    'profile',
    'ledger',
    'population',
    'pairing',
    'housing',
    'circle',
    'eggs',
    'livebirth',
    'assessments',
    'medical',
    'hospital',
    'lab',
    'mortality',
    'necropsy'
  ]
  const initialTab = ((): SpeciesDetailTab => {
    const q = searchParams?.get('tab') as SpeciesDetailTab | null

    return q && VALID_TABS.includes(q) ? q : 'profile'
  })()
  const [tab, setTabState] = useState<SpeciesDetailTab>(initialTab)
  // The open tab lives in the URL (?tab=) so a refresh lands on the same tab (user call
  // 2026-12-12). Switching main tab drops the old page's secondary tab (?sub=).
  const tabKey = `sm-mobile1-tab-${id}`
  const setTab = (t: SpeciesDetailTab) => {
    setTabState(t)
    if (typeof window === 'undefined') return
    try {
      window.sessionStorage.setItem(tabKey, t)
    } catch {
      /* storage off — the URL still carries it */
    }
    const u = new URL(window.location.href)
    u.searchParams.set('tab', t)
    u.searchParams.delete('sub')
    window.history.replaceState(window.history.state, '', u.toString())
  }
  // Restore after mount from the URL, else this browser tab's last pick for this species
  // (survives a refresh even if a redirect drops the query).
  useEffect(() => {
    let want: string | null = null
    try {
      want = new URLSearchParams(window.location.search).get('tab') || window.sessionStorage.getItem(tabKey)
    } catch {
      want = new URLSearchParams(window.location.search).get('tab')
    }
    if (want && VALID_TABS.includes(want as SpeciesDetailTab) && want !== tab) setTab(want as SpeciesDetailTab)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const header = useQuery({
    queryKey: ['sm-detail-header', id],
    queryFn: () => detailApi.getSpeciesDetailHeader(id),
    enabled: !!id,
    retry: false,
    staleTime: 60_000
  })
  // The ONE app header names the species: "← Bengal Tiger" (no second back row in the page).
  useShellTitle(header.data?.commonName)

  // Shell-level: assessment alerts feed the Notifications & Alerts band (one cached detail-file read).
  const alertsQ = useQuery({
    queryKey: ['sm-alerts', id],
    queryFn: () => detailApi.getSpeciesAssessments(id),
    enabled: !!id,
    retry: false,
    staleTime: 60_000
  })
  const alerts = useMemo(() => {
    const data = alertsQ.data as any
    const a = data?.alerts
    if (!a) return null
    const gained = a.weightIncreasing?.length || 0
    const lost = a.weightDecreasing?.length || 0
    const real = data?.summary?.realAnimals || 0
    const cov = data?.summary?.weightCoverage || 0
    const weighed = Math.round((real * cov) / 100)

    return {
      up: gained,
      down: lost,
      stable: Math.max(0, weighed - gained - lost),
      overdue: a.overdue?.length || 0,
      neverAssessed: a.neverWeighed?.length || 0,
      gained,
      lost,
      underMonitored: a.underMonitored?.length || 0,
      thresholdMonths: Math.round((a.config?.overdueDays || 180) / 30)
    }
  }, [alertsQ.data])

  const profile = useTabQuery(['sm-profile', id], () => detailApi.getSpeciesProfile(id), tab === 'profile')
  const housing = useTabQuery(['sm-housing', id], () => detailApi.getSpeciesHousing(id), tab === 'housing' || tab === 'pairing' || tab === 'overview')
  const animals = useTabQuery(
    ['sm-animals', id],
    () => detailApi.getSpeciesAnimals(id),
    tab === 'housing' || tab === 'pairing' || tab === 'population' || tab === 'ledger' || tab === 'livebirth'
  )
  const births = useTabQuery(['sm-births', id], () => detailApi.getSpeciesBirths(id), tab === 'circle' || tab === 'overview' || tab === 'eggs')
  const deaths = useTabQuery(['sm-deaths', id], () => detailApi.getSpeciesDeaths(id), tab === 'circle' || tab === 'overview')
  const lifecycle = useTabQuery(
    ['sm-lifecycle', id],
    () => detailApi.getSpeciesLifecycle(id),
    tab === 'circle' || tab === 'overview' || tab === 'mortality' || tab === 'necropsy'
  )
  const eggs = useTabQuery(['sm-eggs', id], () => getSpeciesEggs(id), tab === 'eggs')
  const breeding = useTabQuery(
    ['sm-breeding', id, header.data?.class, births.data?.total],
    () =>
      getSpeciesBreeding(id, {
        className: header.data?.class,
        commonName: header.data?.commonName,
        birthsRecorded: births.data?.total
      }),
    tab === 'eggs' && !!header.data
  )
  const liveBirths = useTabQuery(
    ['sm-livebirths', id, animals.data?.animals?.length],
    () => getSpeciesLiveBirths(id, animals.data?.animals ?? []),
    tab === 'livebirth' && !!animals.data
  )
  const assessments = useTabQuery(['sm-assessments', id], () => detailApi.getSpeciesAssessments(id), tab === 'assessments')
  const preventive = useTabQuery(['sm-preventive', id], () => detailApi.getSpeciesPreventive(id), tab === 'medical')
  const clinical = useTabQuery(['sm-clinical', id], () => detailApi.getSpeciesClinical(id), tab === 'medical' || tab === 'hospital' || tab === 'lab')

  const renderTab = () => {
    switch (tab) {
      case 'overview':
        return (
          <OverviewTab
            header={header.data}
            housing={housing.data}
            births={births.data}
            deaths={deaths.data}
            lifecycle={lifecycle.data}
            alerts={alerts}
            onTabChange={setTab}
          />
        )
      case 'profile':
        return profile.isLoading ? <Loading /> : <ProfileTab profile={profile.data} header={header.data} />
      case 'ledger':
        return animals.isLoading ? <Loading /> : <LedgerTab animals={animals.data?.animals} />
      case 'population':
        return animals.isLoading ? (
          <Loading />
        ) : (
          <PopulationTab animals={animals.data?.animals} totalAnimals={animals.data?.totalAnimals} />
        )
      case 'pairing':
        return housing.isLoading ? <Loading /> : <PairingTab housing={housing.data} animals={animals.data?.animals} />
      case 'housing':
        return housing.isLoading ? <Loading /> : <HousingTab housing={housing.data} animals={animals.data?.animals} />
      case 'circle':
        return births.isLoading || deaths.isLoading || lifecycle.isLoading ? (
          <Loading />
        ) : (
          <CircleOfLifeTab births={births.data} deaths={deaths.data} lifecycle={lifecycle.data} />
        )
      case 'eggs':
        return eggs.isLoading || breeding.isLoading ? <Loading /> : <EggsTab eggs={eggs.data} breeding={breeding.data} />
      case 'livebirth':
        return animals.isLoading || liveBirths.isLoading ? <Loading /> : <LiveBirthTab data={liveBirths.data} />
      case 'assessments':
        return assessments.isLoading ? <Loading /> : <AssessmentsTab assessments={assessments.data} />
      case 'medical':
        return preventive.isLoading || clinical.isLoading ? (
          <Loading />
        ) : (
          <MedicalTab preventive={preventive.data} clinical={clinical.data} speciesId={id} />
        )
      case 'hospital':
        return clinical.isLoading ? <Loading /> : <HospitalTab clinical={clinical.data} />
      case 'lab':
        return clinical.isLoading ? <Loading /> : <LabTab clinical={clinical.data} />
      case 'mortality':
        return lifecycle.isLoading ? <Loading /> : <MortalityTab lifecycle={lifecycle.data} />
      case 'necropsy':
        return lifecycle.isLoading ? <Loading /> : <NecropsyTab lifecycle={lifecycle.data} />
      default:
        return null
    }
  }

  // Eggs tab is only relevant for egg-laying classes (mapped by taxonomy for now;
  // backend will drive this later).
  const showEggs = ['Aves', 'Reptilia'].includes(String(header.data?.class))

  // Live Birth is the mammal counterpart of the Eggs tab (same taxonomy mapping rule).
  const showLiveBirth = String(header.data?.class) === 'Mammalia'

  return (
    <V2TypeScale>
      {/* One provider for every tab: AnimalIdCard/AnimalCardRow photo variants resolve here. */}
      <HeroPhotoContext.Provider value={HERO_PHOTOS[String(id)]}>
        <SpeciesDetailView
          header={header.data}
          speciesId={id}
          activeTab={tab}
          onTabChange={setTab}
          onBack={() => router.push('/species-management/mobile-v1/list/')}
          showEggs={showEggs}
          showLiveBirth={showLiveBirth}
          alerts={alerts}
          onAlertClick={() => setTab('assessments')}
        >
          {renderTab()}
        </SpeciesDetailView>
      </HeroPhotoContext.Provider>
    </V2TypeScale>
  )
}

export default IpadDetailContainer
