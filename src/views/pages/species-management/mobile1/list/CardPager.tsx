'use client'

// CardPager — the phone pager under a card list (Mobile V1, 2026-12-09). Replaces the
// DataGrid footer the table-to-cards pass dropped: same paginationModel in / out, so
// the page size and paging behaviour stay exactly what the table had.
//   "1–10 of 248"                                   ‹  ›

import React from 'react'
import { Box, Typography } from '@mui/material'
import Icon from 'src/@core/components/icon'
import * as skin from 'src/views/pages/species-management/mobile1/skin'

const CardPager: React.FC<{
  total: number
  paginationModel: { page: number; pageSize: number }
  onChange: (model: { page: number; pageSize: number }) => void
}> = ({ total, paginationModel, onChange }) => {
  const { page, pageSize } = paginationModel
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (total <= pageSize) return null
  const from = page * pageSize + 1
  const to = Math.min(total, (page + 1) * pageSize)

  const go = (p: number) => {
    onChange({ page: p, pageSize })
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const btn = (icon: string, label: string, disabled: boolean, onClick: () => void) => (
    <Box
      role='button'
      aria-label={label}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      sx={{
        width: skin.TAP,
        height: skin.TAP,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        borderRadius: '50%',
        bgcolor: '#ffffff',
        border: `1px solid ${skin.HAIR}`,
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        transition: skin.phoneTransition(['opacity', 'background-color']),
        ...(disabled ? {} : { ...skin.cardPressSx, '&:hover': { bgcolor: skin.ROW_HOVER } })
      }}
    >
      <Icon icon={icon} fontSize='1.25rem' color={skin.INK2} />
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
      <Typography sx={{ ...skin.bodySx, fontVariantNumeric: 'tabular-nums' }}>
        {from.toLocaleString()}–{to.toLocaleString()} of {total.toLocaleString()}
      </Typography>
      <Box sx={{ display: 'flex', gap: '8px' }}>
        {btn('mdi:chevron-left', 'Previous page', page <= 0, () => go(page - 1))}
        {btn('mdi:chevron-right', 'Next page', page >= pages - 1, () => go(page + 1))}
      </Box>
    </Box>
  )
}

export default CardPager
