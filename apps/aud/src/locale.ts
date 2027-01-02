import { createContext, useContext } from 'react'
export type Lang = 'tr' | 'en'
export const Language = createContext<Lang>('en')
export function useLanguage() {
  const lang = useContext(Language)
  const t = (tr: string, en: string) => (lang === 'tr' ? tr : en)
  const number = (x: number, digits = 2) => x.toFixed(digits).replace('.', t(',', '.'))
  return { lang, t, number }
}
