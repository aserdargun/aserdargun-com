import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ChevronDown, Globe } from 'lucide-react'
import { External, type Translate } from './ui'
import { Explore, Guide } from './Lesson'
import { Experiments } from './Experiments'
import { Research, Glossary } from './Research'
import './style.css'

const sections = [
  ['explore', 'Keşfet', 'Explore'],
  ['guide', 'Nasıl çalışır?', 'How it works'],
  ['image', 'Deneyler', 'Experiments'],
  ['research', 'Araştırmalar', 'Research'],
  ['glossary', 'Sözlük', 'Glossary'],
]
function route() {
  const slug = location.hash.slice(1)
  if (['motion', 'action', 'papers', 'people'].includes(slug) || sections.some(([key]) => key === slug))
    return slug
  return 'explore'
}
function App() {
  const [page, setPage] = useState(route)
  const [lang, setLang] = useState(() =>
    new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'tr',
  )
  const [level, setLevel] = useState(0)
  const t: Translate = (tr, en) => (lang === 'tr' ? tr : en)
  const section = ['motion', 'action'].includes(page)
    ? 'image'
    : ['papers', 'people'].includes(page)
      ? 'research'
      : page
  const label = sections.find(([key]) => key === section)!
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    const changed = () => {
      setPage(route())
      window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    document.title =
      'JEPA Lab · ' +
      (page === 'explore' ? t('Görünmeyeni tahmin et', 'Predict the hidden part') : t(label[1], label[2]))
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        t(
          'JEPA nedir? Görüntü, hareket ve eylem deneyleriyle tahmini öğren. I-JEPA ve V-JEPA makalelerini ve öncüleri keşfet.',
          'Learn JEPA through interactive image, motion and planning experiments and explore original research, authors and code.',
        ),
      )
    document
      .querySelector('link[rel="canonical"]')
      ?.setAttribute('href', 'https://aserdargun.com/jpa/' + t('', '?lang=en'))
  }, [lang, page])
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          main.current?.focus()
        }}
      >
        {t('İçeriğe geç', 'Skip to content')}
      </a>
      <header>
        <div className="wrap mast">
          <a className="brand" href="#explore">
            <img alt="" src="/jpa/mark.svg" />
            JEPA Lab
          </a>
          <nav aria-label={t('Ana menü', 'Main menu')}>
            {sections.map(([key, tr, en]) => (
              <a href={'#' + key} key={key} aria-current={section === key ? 'page' : undefined}>
                {t(tr, en)}
              </a>
            ))}
          </nav>
          <div className="tools">
            <label className="lang">
              <Globe />
              <span>{lang.toUpperCase()}</span>
              <ChevronDown />
              <select
                aria-label={t('Dil', 'Language')}
                value={lang}
                onChange={(e) => {
                  const next = e.target.value
                  const url = new URL(location.href)
                  url.searchParams.set('lang', next)
                  history.replaceState(null, '', url)
                  setLang(next)
                }}
              >
                <option value="tr">Türkçe</option>
                <option value="en">English</option>
              </select>
            </label>
            <External href={t('https://aserdargun.com/tr/', 'https://aserdargun.com/')}>
              aserdargun.com
            </External>
          </div>
        </div>
      </header>
      <main className="wrap" id="content" tabIndex={-1} ref={main}>
        {section === 'explore' && <Explore t={t} level={level} setLevel={setLevel} />}
        {section === 'guide' && <Guide t={t} level={level} setLevel={setLevel} />}
        {section === 'image' && <Experiments t={t} page={page} />}
        {section === 'research' && <Research t={t} page={page} />}
        {section === 'glossary' && <Glossary t={t} />}
      </main>
      <footer className="wrap">
        <span>JEPA Lab · Serdar Gündoğdu</span>
        <External href={t('https://aserdargun.com/tr/applications/', 'https://aserdargun.com/applications/')}>
          {t('Uygulamalar', 'Applications')}
        </External>
        <External href="https://github.com/aserdargun/aserdargun-com/tree/main/apps/jpa">GitHub</External>
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
