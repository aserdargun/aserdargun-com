'use client'

import { useEffect } from 'react'
import { readPreferredLocale } from '@/i18n/locale-preference'

export function RootLocaleRedirect() {
  useEffect(() => {
    const locale = readPreferredLocale()
    window.location.replace(`${process.env.NEXT_PUBLIC_PORTFOLIO_BASE || ""}/${locale}/${window.location.search}${window.location.hash}`)
  }, [])

  return null
}
