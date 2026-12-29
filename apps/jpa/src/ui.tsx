import { ArrowRight, ArrowUpRight, ChevronRight, Search } from 'lucide-react'
import type { ReactNode } from 'react'

export type Translate = (tr: string, en: string) => string
export type TextProps = { t: Translate }
export const media = ['train', 'sail', 'balloon'].map((name) => `/jpa/media/${name}.webp`)

export function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="external" target="_blank" rel="noopener noreferrer" href={href}>
      {children}
      <ArrowUpRight />
    </a>
  )
}

export function Next({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="primary" href={href}>
      {children}
      <ArrowRight />
    </a>
  )
}

export function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="search">
      <Search />
      <input
        type="search"
        aria-label={label}
        value={value}
        placeholder={label}
        onChange={(e) => onChange(e.currentTarget.value)}
      />
    </label>
  )
}

export function Pager({
  active,
  labels,
  onChange,
  title,
}: {
  active: number
  labels: string[]
  onChange: (index: number) => void
  title: string
}) {
  return (
    <div className="segments" role="group" aria-label={title}>
      {labels.map((label, i) => (
        <button key={i} aria-pressed={i === active} onClick={() => onChange(i)}>
          {label}
        </button>
      ))}
    </div>
  )
}

export function More({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="more">
      <summary>
        <ChevronRight />
        {title}
      </summary>
      <div className="reading">{children}</div>
    </details>
  )
}

export function Flow({ t, scene = 0, active = -1 }: TextProps & { scene?: number; active?: number }) {
  return (
    <div className="flow" aria-label={t('Tahmin akışı', 'Prediction flow')} role="group">
      <figure className={active === 0 ? 'lit' : ''}>
        <div className="picture mini">
          <img alt="" src={media[scene]} />
          <span className={`patch scene-${scene}`} />
        </div>
        <figcaption>{t('Bağlam', 'Context')}</figcaption>
      </figure>
      <ArrowRight />
      <figure className={active === 1 ? 'lit' : ''}>
        <div className="vector" aria-hidden="true">
          {[76, 100, 68, 96, 81].map((h) => (
            <i key={h} style={{ height: h + '%' }} />
          ))}
        </div>
        <figcaption>{t('Temsil', 'Embedding')}</figcaption>
      </figure>
      <ArrowRight />
      <figure className={active >= 2 ? 'lit' : ''}>
        <div className="cells" aria-hidden="true">
          {[1, 0.9, 0.4, 0.7, 1, 0.89, 1, 0.45, 0.71].map((o, i) => (
            <i style={{ opacity: o }} key={i} />
          ))}
        </div>
        <figcaption>{t('Tahmin', 'Prediction')}</figcaption>
      </figure>
    </div>
  )
}
