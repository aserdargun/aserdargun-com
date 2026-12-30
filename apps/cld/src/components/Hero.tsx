import { DateStrip } from './PricingDates'
import type { PricingDates } from '../data/pricingDates'
import { t, tf } from '../i18n'
import { LanguageSwitch } from './LanguageSwitch'
import { Menu } from 'lucide-react'
import { useRef } from 'react'
import type { CatalogStats } from '../domain/presentation'
import { ThemeToggle } from './ThemeToggle'

interface HeroProps {
  stats: CatalogStats
  dates: PricingDates
}

const navigationItems = [
  { href: '#senaryolar', label: t('Hesapla') },
  { href: '#sonuclar', label: t('Sonuçlar') },
  { href: '#karsilastirma', label: t('Teklifler') },
  { href: '#ogren', label: t('Öğren') },
  { href: '#ucretsiz-katmanlar', label: t('Ücretsiz kullanım') },
  { href: '#metodoloji', label: t('Metodoloji') },
] as const

function NavigationLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      {navigationItems.map((item) => (
        <a key={item.href} href={item.href} onClick={onNavigate}>
          {item.label}
        </a>
      ))}
    </>
  )
}

export function Hero({ stats, dates }: HeroProps) {
  const mobileMenuRef = useRef<HTMLDetailsElement>(null)
  const closeMobileMenu = () => mobileMenuRef.current?.removeAttribute('open')

  return (
    <div className="hero-shell">
      <header className="site-header">
        <a className="site-header__brand" href="#genel-bakis" aria-label={t('CLD ana sayfa')}>
          CLD
        </a>
        <nav className="site-header__navigation" aria-label={t('Ana navigasyon')}>
          <NavigationLinks />
        </nav>
        <div className="site-header__actions">
          <a className="site-header__sources" href="#metodoloji">
            {t('Kaynakları incele')}
          </a>
          <LanguageSwitch />
          <ThemeToggle />
        </div>

        <details className="site-header__mobile-menu" ref={mobileMenuRef}>
          <summary aria-label={t('Menüyü aç')}>
            <Menu aria-hidden="true" size={28} strokeWidth={2} />
          </summary>
          <nav aria-label={t('Mobil navigasyon')}>
            <NavigationLinks onNavigate={closeMobileMenu} />
            <a href="#metodoloji" onClick={closeMobileMenu}>
              {t('Kaynakları incele')}
            </a>
          </nav>
        </details>
      </header>

      <section className="hero" id="genel-bakis" aria-labelledby="hero-heading">
        <p className="hero__eyebrow">{t('Kaynaklı bulut maliyet karşılaştırması')}</p>
        <h1 id="hero-heading">{t('Bulut maliyetini senaryona göre karşılaştır')}</h1>
        <p className="hero__lede">
          {t(
            'Türkiye’den erişilebilen servisler için kaynaklı, vergiler hariç liste fiyatı analizi.',
          )}
        </p>
        <p className="hero__status">
          {dates.total > 0 && dates.stale === dates.total
            ? tf('{0} teklif arşivde. Güncel fiyat sıralaması kapalı.', [dates.total])
            : tf('{0} / {1} teklif tarih kontrolünü geçti', [dates.eligible, dates.total])}
        </p>
        <div className="hero__actions">
          <a className="button button--primary" href="#kur-deneyi">
            {t('Örneği dene')}
          </a>
          <a className="button button--ghost" href="#senaryolar">
            {t('Hesaplamaya başla')}
          </a>
          <a className="hero__method" href="#metodoloji">
            {t('Yöntemi ve kaynakları incele')}
          </a>
        </div>
        <DateStrip dates={dates} />
        <div className="hero__basis">
          <span>
            {stats.providerCount}
            {t(' sağlayıcı')}
          </span>{' '}
          ·{' '}
          <span>
            {stats.offerCount}
            {t(' teklif')}
          </span>{' '}
          ·{' '}
          <span>
            {stats.sourceCount}
            {t(' resmî kaynak')}
          </span>{' '}
          · <span>{t('Genel liste fiyatı · Vergiler hariç · USD')}</span>
        </div>
      </section>
    </div>
  )
}
