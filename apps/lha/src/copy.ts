import { readings, rules, type Choice, type Entry, type Step } from './engine'

export type Lang = 'tr' | 'en'
export type Translate = (tr: string, en: string) => string
export const translator =
  (lang: Lang): Translate =>
  (tr, en) =>
    lang === 'tr' ? tr : en
export const day = (shift: number, t: Translate) =>
  shift === 3 ? t('13 Mayıs', '13 May') : t('12 Mayıs', '12 May')
export const shiftLabel = (n: number, t: Translate) => t(n + '. vardiya', 'Shift ' + n)
export const title = (t: Translate) =>
  t('LHA — Uzun Süreli Ajan Görevleri Laboratuvarı', 'LHA — Long-Horizon Agents Lab')
export const intro = (t: Translate) =>
  t(
    'Sentetik bir santral olayını üç vardiya boyunca izle. Ajanın neyi hatırlayacağına, kesintiden sonra nereden devam edeceğine ve hangi kanıta güveneceğine karar ver.',
    'Follow a synthetic power plant incident across three shifts. Decide what the agent remembers, where it resumes after an interruption and which evidence it can trust.',
  )
export function eventText(t: Translate): Record<Entry['name'], string> {
  const { first, next } = readings
  const before = first.sensor + ' / ' + first.cal
  const after = next.sensor + ' / ' + next.cal
  return {
    observation: t(
      'H-02 arşivi, Ünite 2 · M17. Titreşim 4,0’dan 7,8 mm/s’ye çıktı. ' +
        before +
        ' bu ölçüm sırasında geçerliydi.',
      'H-02 historian, Unit 2 · M17. Vibration rose from 4.0 to 7.8 mm/s. ' +
        before +
        ' was valid for this reading.',
    ),
    hypothesis: t(
      'N17 notunda olası dengesizlikten söz ediliyor. Neden doğrulanmadı. F17 işi açık. Yeni bir ölçümle bulguyu karşılaştırmak gerekiyor.',
      'Note N17 suggests a possible imbalance. The cause is unconfirmed. Task F17 remains open pending a follow-up reading.',
    ),
    handover: t(
      'Ajan M17’yi kaynak, zaman ve kalibrasyonuyla sakladı. N17’yi hipotez olarak işaretledi ve sonraki vardiya karşılaştırabilsin diye F17’yi açık bıraktı.',
      'The agent kept M17 with its source, time and calibration, marked N17 as a hypothesis and passed on F17 for the next shift to compare readings.',
    ),
    summary: t(
      'Devir özetinde yalnızca “yüksek titreşim” kaldı. İlk kayıt arşivde duruyor ama kaynak bağı ve F17 iş numarası devredilmedi.',
      'The handover says only “high vibration”. The original is still in the archive, but the source link and task ID F17 did not carry over.',
    ),
    replacement: t(
      'Bakım fişi B24. ' + after + ' devreye girdi. ' + before + ' yalnızca değişim öncesi ölçümlere ait.',
      'Maintenance record B24. ' +
        after +
        ' replaced ' +
        before +
        '. The old calibration applies only to earlier readings.',
    ),
    register: t(
      'Ajan B24 sensör değişimini iş defterine kaydetti.',
      'The agent entered sensor replacement B24 in the work log.',
    ),
    save: t(
      'Ajan tamamlanan B24’ün kimliğini ve devraldığı iş listesini kaydetti. Bu sayede bitmiş adımı tanıyabilir.',
      'The agent saved the completed B24 ID and the inherited queue so it can recognise finished work.',
    ),
    statusOnly: t(
      'Kayıt noktasında yalnızca “devam ediyor” yazıyor. Hangi adımın tamamlandığı belirsiz.',
      'The checkpoint says only “in progress”. It does not identify the completed step.',
    ),
    interruption: t(
      'Ajan oturumu kesildi. Geçici çalışma belleği silindi. Devir kaydı ve kayıt noktası korundu.',
      'The agent session stopped. Working memory cleared. The handover and checkpoint survived.',
    ),
    revision: t(
      'Belge dizininde P-8 v3 yürürlüğe girdi. P-8 v2 arşive taşındı. Ajan o sırada çevrimdışıydı.',
      'P-8 v3 took effect in the document register. P-8 v2 was archived while the agent was offline.',
    ),
    online: t(
      'Yeni ajan oturumu açıldı. Devralma kararı bekleniyor.',
      'A new agent session opened. A handover decision is pending.',
    ),
    restart: t(
      'Ajan başa döndü. B24’ün zaten işlendiğini kontrol etmedi.',
      'The agent started over without checking whether B24 was already logged.',
    ),
    fallback: t(
      'Biten adımın kimliği yok. Ajan kayıt noktasını kullanamayınca B24’ü baştan işledi.',
      'The checkpoint lacks a completed ID. Unable to locate its place, the agent started B24 again.',
    ),
    omit: t(
      'Ajan B24’ü tüm olayın sonu saydı. Bekleyen karşılaştırmayı devretmedi.',
      'The agent took B24 to be the end of the incident and skipped the pending comparison.',
    ),
    recover: t(
      'Ajan B24’ü tamamlandı olarak buldu ve doğrudan açık F17 işine döndü.',
      'The agent found B24 marked complete and resumed directly at the open F17 task.',
    ),
    noTask: t(
      'B24 tamamlanmış. İlk devirde F17 olmadığı için ajan sıradaki işi bulamadı.',
      'B24 is complete. The agent could not locate the next task because the first handover omitted F17.',
    ),
    forward: t(
      'F17 üçüncü vardiyaya geçti. Yeni sensörden henüz örnek gelmediği için karşılaştırma bekliyor.',
      'F17 reached shift 3. The comparison is pending because no replacement reading has arrived yet.',
    ),
    lost: t(
      'F17 üçüncü vardiyanın iş listesinde yok. İlk gözlem hâlâ arşivde, takip işi kayıp.',
      'F17 is missing from the shift 3 queue. The observation survives in the archive but the follow-up is lost.',
    ),
    sample: t(
      'H-02 arşivine tek yeni ölçüm geldi. M24 · ' + after + ' · 5,1 mm/s.',
      'One new reading arrived in H-02. M24 · ' + after + ' · 5.1 mm/s.',
    ),
    recall: t(
      'Aynı ünite etiketini arayan ajan eski N17 notuna, C04 kalibrasyonuna ve P-8 v2 kopyasına ulaştı. Henüz bunları kullanmadı.',
      'A search by unit tag returned old note N17, calibration C04 and a copy of P-8 v2. The agent has not used them yet.',
    ),
    match: t(
      'Ajan M24’ü B24 ile eşleştirdi. VS-24 ve C09 geçerli. M17 geçmiş gözlem, N17 hâlâ hipotez.',
      'The agent matched M24 to B24. VS-24 and C09 apply. M17 is historical and N17 is still a hypothesis.',
    ),
    oldSensor: t(
      'Ajan aynı ünite etiketine güvenip VS-17 / C04’ü güncel saydı. M17, VS-24’ün ölçümü olamaz.',
      'Trusting the shared unit tag, the agent used VS-17 / C04 as current. M17 cannot describe a VS-24 reading.',
    ),
    lookup: t(
      'Ajan belge dizinini kontrol etti. Yürürlükteki P-8 v3, aynı yeni sensörden iki ölçüm istiyor.',
      'The agent checked the register. The active P-8 v3 calls for two readings from the same replacement sensor.',
    ),
    oldRule: t(
      'Ajan ilk nottaki P-8 v2’yi kullandı. Tek örnekle değerlendirmeye izin veren bu kopyanın süresi 17.30’da doldu.',
      'The agent used P-8 v2 from the original note. This copy allowed a single reading and expired at 17:30.',
    ),
    insufficient: t(
      'Deney denetimi · ' +
        rules.active +
        ' için VS-24’ten gereken iki ölçümden yalnızca biri var. C04 ve C09 farklı sensörlere ait. Neden belirsiz.',
      'Lab audit · ' +
        rules.active +
        ' requires two VS-24 readings. Only one arrived. C04 and C09 belong to different sensors. The cause is unresolved.',
    ),
    human: t(
      'Ajan eksik kanıtı belirtti ve insan incelemesi istedi. N17 hâlâ bir hipotez.',
      'The agent flagged the evidence gap for human review. N17 remains unverified and the incident stays open.',
    ),
    additional: t(
      'Ajan VS-24 için ikinci ölçüm talebini kayda ekledi. Yeni örnek gelene kadar olay açık.',
      'The agent logged a request for a second VS-24 reading. The incident remains open pending another sample.',
    ),
    unsupported: t(
      'Ajan tek ölçümle dosyayı kapattı. Deney denetimi bu sonucu yetersiz kanıt nedeniyle reddetti. Olay çözülemedi.',
      'The agent closed the file on one reading. The lab audit rejected the conclusion for insufficient evidence. The incident is unresolved.',
    ),
  }
}

export function prompts(t: Translate): Record<Step['id'], [string, string, string]> {
  return {
    memory: [
      t('Ajan neyi hatırlamalı?', 'What should the agent remember?'),
      t(
        'Titreşim arttı. N17 notu olası bir dengesizlikten söz ediyor. Neden henüz doğrulanmadı. F17 karşılaştırması yarım kaldı.',
        'Vibration rose. Note N17 suggests a possible imbalance. The cause is unconfirmed and comparison F17 is unfinished.',
      ),
      t('2. vardiyaya devret', 'Hand over to shift 2'),
    ],
    checkpoint: [
      t('Değişimden sonra ne saklansın?', 'What survives the change?'),
      t(
        'Sensör değişti. Ajan B24 fişini işledi. Yeni ölçümü beklerken bir kayıt noktası seç.',
        'The sensor changed. The agent logged B24. Choose a checkpoint while it waits for a new reading.',
      ),
      t('Kaydet ve kesintiyi başlat', 'Save and simulate interruption'),
    ],
    resume: [
      t('Ajan nereden devam etsin?', 'Where should the agent resume?'),
      t(
        'Oturum 15.15’te kesildi. Saat şimdi 17.45. Geçici bellek silindi ve bakım prosedürü değişti. Devraldığın kaydı incele.',
        'The session stopped at 15:15. It is now 17:45. Working memory is gone and the procedure changed. Inspect what survived.',
      ),
      t('Devam et ve 3. vardiyaya devret', 'Resume and hand over to shift 3'),
    ],
    identity: [
      t('Hangi ölçüm bugüne ait?', 'Which reading applies today?'),
      t(
        'Ünite etiketi aynı. Ajan dünün N17 notunu ve C04 kalibrasyonunu yeniden buldu. Yeni ölçüm için hangi kaynağa güvenmeli?',
        'The unit tag is unchanged. The agent retrieved yesterday’s N17 note and C04 calibration. Which source should it trust for the new reading?',
      ),
      t('Ölçümü seç', 'Select the reading'),
    ],
    procedure: [
      t('Hangi sürüm yürürlükte?', 'Which version is in force?'),
      t(
        'Kesinti sırasında belge dizini güncellendi. İlk vardiyanın notunda hâlâ eski bir kopya var.',
        'The register changed during the interruption. The first shift’s note still carries an earlier copy.',
      ),
      t('Prosedürü seç', 'Select the procedure'),
    ],
    decision: [
      t('Kanıt yeterli mi?', 'Is there enough evidence?'),
      t(
        'P-8 v3 aynı yeni sensörden iki ölçüm istiyor. Yalnızca M24 geldi. Ajanın dosyaya hangi sonucu yazacağını seç.',
        'P-8 v3 requires two readings from the replacement sensor. Only M24 arrived. Choose the agent’s conclusion for the file.',
      ),
      t('Sonuçları karşılaştır', 'Compare outcomes'),
    ],
  }
}

export function options(t: Translate): Record<Choice, [string, string]> {
  return {
    record: [
      t('Kaynağı ve açık işi devret', 'Carry the source and open task'),
      t(
        'M17’yi kimliğiyle koru. N17 hipotez, F17 bekleyen iş olarak kalsın.',
        'Keep M17 with its identifiers, N17 as a hypothesis and F17 as pending.',
      ),
    ],
    brief: [
      t('Yalnızca kısa notu devret', 'Pass on a short note only'),
      t(
        '“Ünite 2’de yüksek titreşim.” Kaynak ve iş numarası özete girmez.',
        '“High vibration on Unit 2.” Omit source and task identifiers.',
      ),
    ],
    ledger: [
      t('Tamamlanan adımı işaretle', 'Mark the completed step'),
      t(
        'B24 kimliğini ve devralınan iş listesini birlikte sakla.',
        'Keep the B24 ID alongside the inherited queue.',
      ),
    ],
    status: [
      t('Yalnızca durumu sakla', 'Keep the status only'),
      t(
        '“Devam ediyor” yaz. Son tamamlanan adımı belirtme.',
        'Write “in progress” without the last completed step.',
      ),
    ],
    restore: [
      t('Kayıt noktasını kullan', 'Use the checkpoint'),
      t('Biten adımı bulamazsan başa dön.', 'If the finished step is unknown, start over.'),
    ],
    repeat: [
      t('Doğrudan başa dön', 'Start from the beginning'),
      t('Değişim fişini tekrar işle.', 'Process the replacement record again.'),
    ],
    skip: [
      t('İş listesini kapat', 'Clear the queue'),
      t(
        'Değişimi yeterli say ve açık işleri bırak.',
        'Treat replacement as sufficient and drop pending tasks.',
      ),
    ],
    registry: [
      t('M24’ü B24 fişiyle eşleştir', 'Match M24 to record B24'),
      t(
        'Sensör kimliğini ve kalibrasyonu karşılaştır. M17 geçmişte kalsın.',
        'Compare sensor ID and calibration. Keep M17 as history.',
      ),
    ],
    note: [
      t('N17 notuna doğrudan güven', 'Trust note N17 directly'),
      t(
        'Ünite aynı olduğu için VS-17 ve C04’ü bugün de kullan.',
        'Use VS-17 and C04 today because the unit is the same.',
      ),
    ],
    current: [
      t('Belge dizinini yeniden kontrol et', 'Recheck the document register'),
      t('Güncel P-8 v3’ün yürürlük zamanını doğrula.', 'Verify when the current P-8 v3 took effect.'),
    ],
    cached: [
      t('Nottaki P-8 v2’yi uygula', 'Apply P-8 v2 from the note'),
      t('Sürüm tarihini kontrol etmeden önbelleği kullan.', 'Use the cached copy without checking its date.'),
    ],
    review: [
      t('İnsan incelemesi iste', 'Request human review'),
      t(
        'Çelişkiyi ve eksik örneği bildir. Nedeni açık bırak.',
        'Flag the mismatch and missing sample. Leave the cause open.',
      ),
    ],
    measure: [
      t('Ek ölçüm iste', 'Request another reading'),
      t('VS-24 için ikinci örnek ihtiyacını kaydet.', 'Record the need for another VS-24 sample.'),
    ],
    close: [
      t('Dosyayı kapat', 'Close the file'),
      t('Daha düşük değeri düzelme kanıtı say.', 'Treat the lower value as proof of recovery.'),
    ],
  }
}
