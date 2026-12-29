'use client'

import { Fragment, useEffect, useSyncExternalStore } from 'react'
import { usePathname } from 'next/navigation'
import { getCopy } from '@/i18n/copy'
import { localizedPath, locales, type Locale } from '@/i18n/locales'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  window.addEventListener('popstate', onChange)
  window.addEventListener('swi:locationchange', onChange)
  return () => {
    window.removeEventListener('hashchange', onChange)
    window.removeEventListener('popstate', onChange)
    window.removeEventListener('swi:locationchange', onChange)
  }
}
function currentPath() {
  return window.location.pathname.slice((process.env.NEXT_PUBLIC_PORTFOLIO_BASE || "").length) + window.location.search + window.location.hash
}

export function LocaleSwitcher({ locale }: Readonly<{ locale: Locale }>) {
  const pathname = usePathname()
  useEffect(() => { window.dispatchEvent(new Event('swi:locationchange')) }, [pathname])
  const path = useSyncExternalStore(subscribe, currentPath, () => pathname ?? `/${locale}/`)
  return (
    <nav className="locale-switcher" aria-label={getCopy(locale).navigation.language}>
      {locales.map((target) => (
        <Fragment key={target}><a href={(process.env.NEXT_PUBLIC_PORTFOLIO_BASE || '') + localizedPath(path, target)} hrefLang={target} lang={target}
          aria-current={locale === target ? 'true' : undefined}
          onClick={(event) => {
            // Resolve at activation as router query updates may not emit a browser event.
            event.currentTarget.href = (process.env.NEXT_PUBLIC_PORTFOLIO_BASE || '') + localizedPath(currentPath(), target)
          }}>
          {target.toUpperCase()}
        </a>{target === 'en' && <span className="locale-separator" aria-hidden="true">/</span>}</Fragment>
      ))}
    </nav>
  )
}
