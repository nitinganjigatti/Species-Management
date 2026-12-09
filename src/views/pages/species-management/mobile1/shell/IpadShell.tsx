'use client'

// IpadShell — the app chrome for the iPad build of Species Management.
// Slim top bar with a hamburger nav drawer in both orientations (per review —
// no persistent sidebar). Pages under /species-management/mobile-v1/ render inside
// this shell instead of the web UserLayout.

import React, { ReactNode, createContext, useContext, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import Box from '@mui/material/Box'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'

export type IpadNavKey = 'dashboard' | 'species'

// Page-set header title (same slot pattern as HeaderSubTabsProvider): a page inside the
// shell names itself in the ONE app header (e.g. the species detail → "← Bengal Tiger"),
// so no page ever draws a second back row of its own.
const ShellTitleContext = createContext<((t: string | null) => void) | null>(null)
export const useShellTitle = (title: string | null | undefined) => {
  const set = useContext(ShellTitleContext)
  useEffect(() => {
    if (!set) return
    set(title || null)

    return () => set(null)
  }, [set, title])
}


interface NavItem {
  key: IpadNavKey
  label: string
  icon: string
  path: string
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: 'mdi:view-dashboard-outline', path: '/species-management/mobile-v1/dashboard' },
  { key: 'species', label: 'Species', icon: 'mdi:paw', path: '/species-management/mobile-v1/list' }
]

const SidebarContent: React.FC<{ active: IpadNavKey; onNavigate: (path: string) => void }> = ({ active, onNavigate }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', pt: 'env(safe-area-inset-top)' }}>
      {/* Identity */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, px: '20px', pt: '22px', pb: '18px' }}>
        <Box component='img' src='/images/branding/Antz_logomark_h_color.svg' alt='Antz' sx={{ height: 34, width: 34 }} />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant='subtitle1' sx={{ fontWeight: 700, lineHeight: 1.2, color: cc.OnSurfaceVariant }} noWrap>
            Species
          </Typography>
          <Typography variant='caption' sx={{ color: cc.neutralSecondary, display: 'block', lineHeight: 1.2 }} noWrap>
            Management
          </Typography>
        </Box>
      </Box>

      {/* Nav */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, px: '12px', mt: 2 }}>
        {NAV_ITEMS.map(item => {
          const isActive = item.key === active

          return (
            <Box
              key={item.key}
              onClick={() => onNavigate(item.path)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                minHeight: 48,
                px: '14px',
                borderRadius: '10px',
                cursor: 'pointer',
                bgcolor: isActive ? 'customColors.Surface' : 'transparent',
                '&:active': { bgcolor: 'customColors.OnBackground' }
              }}
            >
              <Icon icon={item.icon} fontSize='1.4rem' color={isActive ? theme.palette.primary.dark : cc.Outline} />
              <Typography
                variant='body1'
                sx={{ fontWeight: isActive ? 700 : 500, color: isActive ? 'primary.dark' : cc.OnSurfaceVariant }}
              >
                {item.label}
              </Typography>
            </Box>
          )
        })}
      </Box>

      <Box sx={{ flex: 1 }} />

      {/* Escape hatch back to the web dashboard */}
      <Box sx={{ px: '12px', pb: 'calc(env(safe-area-inset-bottom) + 14px)', pt: 3, borderTop: `1px solid ${cc.SurfaceVariant}` }}>
        <Box
          onClick={() => onNavigate('/species-management/dashboard-2')}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            minHeight: 44,
            px: '14px',
            borderRadius: '10px',
            cursor: 'pointer',
            '&:active': { bgcolor: 'customColors.Surface' }
          }}
        >
          <Icon icon='mdi:arrow-left' fontSize='1.25rem' color={cc.Outline} />
          <Typography variant='body2' sx={{ color: cc.neutralSecondary, fontWeight: 500 }}>
            Back to V2 (web)
          </Typography>
        </Box>
      </Box>
    </Box>
  )
}

const IpadShell: React.FC<{
  active: IpadNavKey
  /** When set, the top bar is the app's standard header: ← back to this path + the title. */
  backHref?: string
  backLabel?: string
  /** Header title (falls back to backLabel). */
  title?: string
  children: ReactNode
}> = ({ active, backHref, backLabel, title, children }) => {
  const theme = useTheme() as any
  const cc = theme.palette.customColors
  const router = useRouter()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [pageTitle, setPageTitle] = useState<string | null>(null)

  const navigate = (path: string) => {
    setDrawerOpen(false)
    router.push(path)
  }

  return (
    // CC ground: the whole window stands on the sage.
    <Box sx={{ minHeight: '100vh', bgcolor: skin.GROUND }}>
      {/* Top bar — both orientations; nav lives in the drawer */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0,
          position: 'sticky',
          top: 0,
          zIndex: theme.zIndex.appBar,
          minHeight: skin.SHELL_BAR_H,
          pt: 'env(safe-area-inset-top)',
          // App header: 16 at the screen edge.
          px: `${skin.BAR_PAD}px`,
          bgcolor: '#ffffff',
          borderBottom: `1px solid ${skin.HAIR}`
        }}
      >
        {backHref ? (
          // The antz mobile app's standard header (components/Header.tsx, Tasks look): ← arrow 24 in
          // OnSecondaryContainer on a 36-wide × 48 tap target (12 to the title), title Antz_Medium_Medium
          // 20/500 one line. Replaces the menu on any page that has somewhere to go back to.
          <>
            <Box
              component='button'
              type='button'
              onClick={() => navigate(backHref)}
              aria-label='Go back'
              sx={{
                width: 36,
                height: 48,
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                p: 0,
                border: 0,
                bgcolor: 'transparent',
                cursor: 'pointer',
                color: cc.OnSecondaryContainer
              }}
            >
              <Icon icon='mdi:arrow-left' fontSize={24} />
            </Box>
            <Typography
              component='h1'
              sx={{ flex: 1, fontSize: `${skin.FS_HEADER}px`, fontWeight: 500, color: cc.OnSecondaryContainer, ...skin.ellipsisSx }}
            >
              {pageTitle || title || backLabel || 'Back'}
            </Typography>
          </>
        ) : (
          <>
            <IconButton onClick={() => setDrawerOpen(true)} sx={{ width: 48, height: 48, ml: '-12px', color: cc.OnSurfaceVariant }}>
              <Icon icon='mdi:menu' fontSize='1.5rem' />
            </IconButton>
            <Box component='img' src='/images/branding/Antz_logomark_h_color.svg' alt='Antz' sx={{ height: 28, width: 28, mr: '8px' }} />
            <Typography variant='subtitle1' sx={{ fontWeight: 700, color: cc.OnSurfaceVariant }}>
              {title || 'Species Management'}
            </Typography>
          </>
        )}
      </Box>

      {/* Nav drawer */}
      <Drawer
        anchor='left'
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        slotProps={{ paper: { sx: { width: 300 } } }}
      >
        <SidebarContent active={active} onNavigate={navigate} />
      </Drawer>

      {/* Content */}
      <Box
        component='main'
        sx={{
          minWidth: 0,
          // Phone gutter: 16 at the screen edge (skin.GUTTER), all orientations.
          px: `${skin.GUTTER}px`,
          pt: `${skin.GUTTER}px`,
          pb: `calc(env(safe-area-inset-bottom) + ${skin.GUTTER + 8}px)`
        }}
      >
        <ShellTitleContext.Provider value={setPageTitle}>{children}</ShellTitleContext.Provider>
      </Box>
    </Box>
  )
}

export default IpadShell
