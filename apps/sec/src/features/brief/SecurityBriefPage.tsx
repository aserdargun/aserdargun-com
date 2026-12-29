import { Link } from 'react-router-dom'
import type { Locale } from '../../content/schema'
import { catalog, latestSnapshot } from '../../content/catalog'
import { localize } from '../../content/selectors'
import { routePath } from '../../i18n/locale'
import { shellCopy } from '../../i18n/copy'
import { SignalRail } from './SignalRail'
import { SourceLink } from '../../components/SourceLink'
import { PortfolioContext } from '../../components/PortfolioContext'

export function SecurityBriefPage({ locale }: { locale: Locale }) {
  const snapshot = latestSnapshot
  const copy = shellCopy[locale]
  const featuredIds = [snapshot.mostImportantClaimId, ...snapshot.watchSignalClaimIds, 'trust-is-evidence-chain']
  const featured = featuredIds.map((id) => catalog.claimsById.get(id)!).filter(Boolean)
  return (
    <section className="brief-page">
      <header className="brief-hero">
        <div>
          <p className="eyebrow">{copy.sectionEyebrows.brief}</p>
          <h1>{locale === 'en' ? 'What can an AI agent do?' : 'Bir yapay zekâ ajanı ne yapabilir?'}</h1>
          <p className="hero-summary">{locale === 'en'
            ? 'You ask an agent to draft a message. Can it also send it? Follow the request to see where permission is checked and what gets recorded.'
            : 'Bir ajandan mesaj taslağı istedin. Mesajı göndermeye de yetkisi var mı? İsteği adım adım izle, iznin nerede denetlendiğini ve hangi kaydın tutulduğunu gör.'}</p>
          <div className="hero-actions">
            <Link className="primary-action" to={routePath(locale, 'trust-path')}>{locale === 'en' ? 'Inspect the trust path' : 'Güven zincirini incele'}</Link>
            <Link to={`${routePath(locale, 'scenarios')}?scenario=remote-mcp`}>{locale === 'en' ? 'Explore a scenario trace' : 'Senaryo izini incele'}</Link>
          </div>
        </div>
        <aside className="loop-rail" aria-label={locale === 'en' ? 'SEC operating loop' : 'SEC çalışma döngüsü'}>
          {(locale === 'en'
            ? ['Map', 'Constrain', 'Enforce', 'Observe', 'Prove', 'Recover']
            : ['Haritala', 'Sınırla', 'Uygula', 'Gözle', 'Kanıtla', 'Kurtar']
          ).map((label) => <span key={label}>{label}</span>)}
        </aside>
      </header>
      <div className="brief-meta">
        <span>{locale === 'en' ? 'Research cutoff' : 'Araştırma kesimi'}: {snapshot.cutoffDate}</span>
        <span>{catalog.sources.length} {locale === 'en' ? 'authoritative sources' : 'yetkili kaynak'}</span>
        <span>{catalog.claims.length} {locale === 'en' ? 'recorded claims' : 'kayıtlı iddia'}</span>
        <span>{catalog.controls.length} {locale === 'en' ? 'controls' : 'kontrol'}</span>
        <span>{catalog.threats.length} {locale === 'en' ? 'threat families' : 'tehdit ailesi'}</span>
      </div>
      <details className="brief-update">
        <summary>{locale === 'en' ? 'Read the research update' : 'Araştırma günlüğünü aç'} · <time dateTime={snapshot.cutoffDate}>{snapshot.cutoffDate}</time></summary>
        <p>{localize(snapshot.headline, locale)}</p>
        <p>{localize(snapshot.summary, locale)}</p>
      </details>
      <section className="brief-signals" aria-labelledby="current-signals">
        <header><p className="eyebrow">{locale === 'en' ? '01A / CURRENT SIGNALS' : '01A / GÜNCEL SİNYALLER'}</p><h2 id="current-signals">{locale === 'en' ? 'What changed, what holds, what remains open' : 'Ne değişti, ne geçerli, ne açık kaldı'}</h2></header>
        <SignalRail claims={featured} locale={locale} />
      </section>
      <section className="brief-sources" aria-labelledby="correction-notes"><h2 id="correction-notes">{locale === 'en' ? 'Snapshot notes' : 'Araştırma notları'}</h2><ul>{snapshot.correctionNotes.map((note, index) => <li key={index}>{localize(note, locale)}</li>)}</ul></section>
      <PortfolioContext locale={locale} />
      <section className="brief-sources" aria-labelledby="brief-sources">
        <h2 id="brief-sources">{locale === 'en' ? 'Primary sources in this cut' : 'Bu kesitteki birincil kaynaklar'}</h2>
        <ul>{catalog.sources.map((source) => <li key={source.id}><SourceLink source={source} locale={locale} /></li>)}</ul>
      </section>
    </section>
  )
}
