import type { Localized, Reason } from './engine/types';
export type Language = 'tr' | 'en';
export const text = (language: Language, tr: string, en: string) => (language === 'tr' ? tr : en);
export const local = (language: Language, value: Localized) => value[language];
export const number = (value: number | null | undefined, digits = 1) =>
  value === null || value === undefined || !Number.isFinite(value) ? '—' : value.toFixed(digits);
export const reasonText: Record<Reason, Localized> = {
  range: { tr: 'Model aralığı dışında (%60–105)', en: 'Outside model range (60–105%)' },
  invalid: { tr: 'Geçersiz sayısal durum', en: 'Invalid numerical state' },
  stale: { tr: 'Eksik / eski ölçüm (>2 s)', en: 'Missing / stale measurement (>2 s)' },
  pressure: { tr: 'Basınç sınırı aşılıyor', en: 'Pressure limit exceeded' },
  target: { tr: 'Son debi hedefi dışında (±4 m³/h)', en: 'Final flow outside target (±4 m³/h)' },
};
export const actionText: Record<string, Localized> = {
  lower: { tr: 'Daha düşük', en: 'Lower speed' },
  hold: { tr: 'Mevcut ayarı koru', en: 'Hold current' },
  higher: { tr: 'Daha yüksek', en: 'Higher speed' },
};
export const qualityText = {
  fresh: { tr: 'Güncel ölçüm', en: 'Fresh measurement' },
  delayed: { tr: 'Gecikmiş ölçüm', en: 'Delayed measurement' },
  missing: { tr: 'Veri eksik', en: 'Missing data' },
};
export const eventText: Record<string, Localized> = {
  start: { tr: 'Koşu başladı', en: 'Run started' },
  step: { tr: 'Sayısal adım', en: 'Numerical step' },
  settings: { tr: 'Hedef / hipotez değişti', en: 'Goal / hypothesis changed' },
  model: { tr: 'Yeni model sürümü', en: 'New model version' },
  experiment: { tr: 'Üç alternatif hesaplandı', en: 'Three alternatives computed' },
  approve: { tr: 'İnsan onayı kaydedildi', en: 'Human approval recorded' },
  reject: { tr: 'Aday reddedildi', en: 'Candidate rejected' },
  apply: { tr: 'Simülasyona uygulandı', en: 'Applied to simulation' },
  outcome: { tr: 'Karşılaştırma penceresi tamamlandı', en: 'Comparison window completed' },
  invalidate: { tr: 'Eski onay geçersizleşti', en: 'Previous approval invalidated' },
};
