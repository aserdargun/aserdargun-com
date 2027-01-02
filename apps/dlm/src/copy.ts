import type { Field, Frame, Pair } from './experiment'
import { measure } from './experiment'

export type Language = 'tr' | 'en'
export type T = (tr: string, en: string) => string
export const translate =
  (language: Language): T =>
  (tr, en) =>
    language === 'tr' ? tr : en
export const title = (t: T) => t('Difüzyon Dil Modelleri Laboratuvarı', 'Diffusion Language Models Lab')
export const question = (t: T) =>
  t(
    'Bir dil modeli cümleyi aynı anda birçok noktadan oluştursaydı ne değişirdi?',
    'What if a language model could build a sentence in several places at once?',
  )
export const fieldName = (t: T, f: Field) => (f === 'code' ? t('Kod', 'Code') : t('Birim', 'Unit'))
export const method = (t: T, masked: boolean) =>
  masked ? t('Maskeli difüzyon', 'Masked diffusion') : t('Otoregresif', 'Autoregressive')
export const percent = (t: T, n: number) => t('%' + Math.round(n * 100), Math.round(n * 100) + '%')
export const pairText = (pair: Pair) => [pair.code ?? '…', pair.unit ?? '…'].join(' · ')
export const stepName = (t: T, n: number) => t('üretim adımı', n === 1 ? 'generation step' : 'generation steps')
export const conflictName = (t: T, n: number) =>
  t('çelişkili alan', n === 1 ? 'conflicting field' : 'conflicting fields')
export type Result = ReturnType<typeof measure>

export function explanation(t: T, r: Result, masked: boolean) {
  if (r.current.cleared) {
    return r.current.cleared === 'code'
      ? t('Kod yeniden maskelendi. Şimdi birim ipucu verecek.', 'Code remasked. The unit now provides a clue.')
      : t('Birim yeniden maskelendi. Şimdi kod ipucu verecek.', 'Unit remasked. The code now provides a clue.')
  }
  switch (r.status) {
    case 'mixed':
      return t('Kod ve birim farklı kayıtlardan geldi.', 'The code and unit came from different records.')
    case 'ambiguous':
      return t('Çift tutarlı. Saat yok, iki kayıt da olası.', 'Consistent pair. Without a time, either row fits.')
    case 'other':
      return (
        t('Tutarlı çift, yanlış saat. Kayıt ', 'Consistent pair, wrong time. Record at ') + r.source!.time + '.'
      )
    case 'supported':
      return r.source!.time + t(' kaydı iki alanı da doğruluyor.', ' confirms both fields.')
    case 'partial':
      if (!r.steps)
        return masked
          ? t('İki boşluğu aynı bağlamla puanla.', 'Score both masks from the same context.')
          : t('Önce kodu üret. Birim henüz görünmüyor.', 'Generate the code first. The unit is still unseen.')
      if (r.conflicts)
        return t('İlk kod seçilen saatin kaydıyla çelişiyor.', 'The first code conflicts with the selected time.')
      if (!masked) return t('Sıradaki token artık kodu görebilir.', 'The next token can now use the code.')
      return r.current.pair.code
        ? t('Kodun puanı daha yüksek. Birim bekliyor.', 'Code scored higher. The unit waits.')
        : t('Birimin puanı daha yüksek. Kod bekliyor.', 'Unit scored higher. The code waits.')
  }
}

export function action(t: T, frame: Frame, before: Pair) {
  if (frame.cleared)
    return fieldName(t, frame.cleared) + ' · ' + before[frame.cleared] + ' → ' + t('[maske]', '[mask]')
  return frame.selected.map((f) => frame.pair[f]).join(' + ')
}
