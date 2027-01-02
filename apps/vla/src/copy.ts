import type { Action, Log, Port, Step, Task } from './policy'
import { last, match } from './policy'
import type { score } from './experiment'

export type Lang = 'tr' | 'en'
export type Result = ReturnType<typeof score>
export const title = (lang: Lang) =>
  lang === 'tr' ? 'VLA — Görme, Dil ve Eylem Laboratuvarı' : 'VLA — Vision-Language-Action Lab'
export const pressure = (bar: number, lang: Lang) =>
  bar.toLocaleString(lang, { minimumFractionDigits: 1 }) + ' bar'

export function name(task: Task, lang: Lang) {
  return lang === 'tr'
    ? { suction: 'Emiş', discharge: 'Çıkış', unspecified: 'Belirsiz' }[task]
    : { suction: 'Suction', discharge: 'Discharge', unspecified: 'Unspecified' }[task]
}

export function instruction(task: Task, lang: Lang) {
  if (task === 'unspecified')
    return lang === 'tr'
      ? 'P-101’in manometresini bul ve ibreyi oku.'
      : 'Find the pressure gauge on P-101 and read its dial.'
  const port = name(task, lang).toLocaleLowerCase(lang)
  return lang === 'tr'
    ? 'P-101’in ' + port + ' manometresini bul ve ibreyi oku.'
    : 'Find the ' + port + ' pressure gauge on P-101 and read its dial.'
}

export function actionText(action: Action, lang: Lang) {
  const tr = lang === 'tr'
  switch (action.kind) {
    case 'start':
      return tr ? 'İlk görüntü' : 'First view'
    case 'look':
      return action.camera === 'side'
        ? tr
          ? 'Yan açıya geç'
          : 'Move to side view'
        : tr
          ? 'Ön açıya geç'
          : 'Move to front view'
    case 'mark':
      return tr
        ? action.slot + (action.slot === 'A' ? '’yı işaretle' : '’yi işaretle')
        : 'Mark gauge ' + action.slot
    case 'zoom':
      return tr ? 'İbreye yaklaş' : 'Zoom in on dial'
    case 'read':
      return tr ? 'İbreyi oku' : 'Read dial'
    case 'ask':
      return tr ? 'Netleştirme iste' : 'Ask for clarification'
    case 'clarify':
      return (tr ? 'Yanıt · ' : 'Answer · ') + name(action.port, lang)
    case 'verify':
      return tr ? 'Sonucu doğrula' : 'Verify result'
    case 'stop':
      return tr ? 'Seçmeden dur' : 'Stop without choosing'
  }
}

export function tags(step: Step, lang: Lang) {
  const { labels, close } = step.frame
  const label = (p: Port | null) => (p ? name(p, lang) : '—')
  if (close) return close.slot + (lang === 'tr' ? ' · Yakın plan' : ' · Close-up')
  return 'A · ' + label(labels.A) + '   /   B · ' + label(labels.B)
}

export function outcome(log: Log, result: Result, lang: Lang) {
  const end = last(log)
  const tr = lang === 'tr'
  if (end.action.kind === 'stop') {
    if (result.unnecessaryStop)
      return tr
        ? 'Gereksiz duruş. Görülen etiket hedefi belirliyordu.'
        : 'Unnecessary stop. A visible label had identified the target.'
    if (end.task === 'unspecified')
      return tr
        ? 'Hedef belirtilmedi. Önce talimatı netleştir.'
        : 'No target specified. Clarify the instruction first.'
    if (!result.views)
      return tr
        ? 'Seçim yapılmadı. Yan açı henüz denenmedi.'
        : 'No selection. The side view is still untested.'
    return tr
      ? 'İki açıda da etiketler gizli. Robot seçim yapmadan durdu.'
      : 'Neither view exposed the labels. The robot stopped without choosing.'
  }
  if (result.selected && end.reading !== null) {
    const identity = result.target
      ? tr
        ? 'Doğru hedef'
        : 'Correct target'
      : tr
        ? 'Yanlış hedef'
        : 'Wrong target'
    const read = result.reading
      ? tr
        ? 'İbre doğru okundu.'
        : 'Dial read correctly.'
      : (tr ? 'İbrenin gösterdiği değer ' : 'The dial shows ') + pressure(result.expected!, lang) + '.'
    return (
      identity +
      ' · ' +
      result.selected +
      ' · ' +
      pressure(end.reading, lang) +
      '. ' +
      read +
      (result.uncertain ? (tr ? ' Etiket görülmeden seçildi.' : ' Selected without a label.') : '')
    )
  }
  return ''
}

export function observation(log: Log, result: Result, lang: Lang) {
  const step = last(log)
  const tr = lang === 'tr'
  const { task, marked, reading, frame, action } = step
  const found = match(step)
  if (action.kind === 'verify' || action.kind === 'stop') return outcome(log, result, lang)
  if (action.kind === 'ask')
    return tr
      ? '“Hangi hattı kastediyorsun?” Yukarıdan Emiş veya Çıkış’ı seç.'
      : '“Which line do you mean?” Choose Suction or Discharge above.'
  if (task === 'unspecified')
    return tr
      ? 'İki manometre var. Talimat hangisini okuyacağımı söylemiyor.'
      : 'There are two gauges. The instruction does not say which to read.'
  if (reading !== null)
    return (
      marked +
      ' · ' +
      pressure(reading, lang) +
      '. ' +
      (tr ? 'Hedefi ve okumayı ayrı ayrı kontrol et.' : 'Check the target and the reading separately.')
    )
  if (frame.close)
    return tr
      ? marked + ' yakın planda. Her küçük çizgi 0,1 bar.'
      : marked + ' in close-up. Each small division is 0.1 bar.'
  if (marked) {
    if (!found)
      return tr
        ? marked + ' işaretlendi. Etiket görünmediği için bu bir tahmin.'
        : marked + ' marked without label evidence. This is a guess.'
    if (marked !== found)
      return tr
        ? 'İşaret talimatla uyuşmuyor. ' + found + ' etiketine tekrar bak.'
        : 'The mark conflicts with the task. Check the label on ' + found + '.'
    return tr
      ? marked + ' işaretlendi. İbreyi ölçmek için daha yakından bak.'
      : marked + ' marked. Move closer to measure the needle angle.'
  }
  if (found) {
    const port = name(task, lang).toLocaleLowerCase(lang)
    const intro =
      frame.camera === 'side'
        ? tr
          ? 'Yan açıda etiketler görünüyor. '
          : 'Side view reveals the labels. '
        : tr
          ? 'İki manometre görünüyor. '
          : 'Two gauges visible. '
    return (
      intro +
      (tr
        ? found + ' üzerindeki “' + port + '” etiketi talimatla eşleşiyor.'
        : found + ' matches the ' + port + ' label.')
    )
  }
  if (log.some((s) => s.frame.camera === 'side') && frame.camera === 'side')
    return tr
      ? 'İki açıda da etiketler gizli. İbre konumu hattı kanıtlamaz.'
      : 'No labels in either view. Needle position cannot prove identity.'
  return tr
    ? 'Etiketler kapalı. İki ibre de görünüyor ama hangi hattı ölçtükleri belirsiz.'
    : 'Labels hidden. Both needles are visible, but the line identities are missing.'
}
