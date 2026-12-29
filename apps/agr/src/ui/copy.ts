import type { Locale, Position } from '../core/types'

type Text = { en: string; tr: string }

export const copy = {
  lesson: {
    invitation: { tr: 'Anahtarsız dene', en: 'Try without a key' },
    question: { tr: 'Kütüphane cumartesi de açılsın mı?', en: 'Should the library open on Saturdays?' },
    disclosure: { tr: 'Kurgusal ders · Metinler önceden yazıldı. Model çağrısı yapılmaz ve arşive kayıt eklenmez.', en: 'Scripted lesson · All statements are prewritten. No model calls or archive entries.' },
    vote: { tr: 'Önce kendi oyunu ver. Diğerleri seni görmeden oy kullandı.', en: 'Vote first. The three seats already voted independently.' },
    yes: { tr: 'Açılsın', en: 'Open' },
    no: { tr: 'Kapalı kalsın', en: 'Stay closed' },
    observer: { tr: 'Tahminin sayımı etkilemez. Üç koltuğun ikisi aynı görüşte.', en: 'Your prediction stays outside the count. Two of three seats agree.' },
    a: { tr: 'Hafta içi çalışanlar kitap alabilir.', en: 'People who work on weekdays could borrow books.' },
    b: { tr: 'Öğrenciler sessiz bir çalışma alanı bulur.', en: 'Students would have a quiet place to study.' },
    c: { tr: 'Hafta sonu görev alacak kimse yok.', en: 'There is no one to cover a weekend shift.' },
    reply: { tr: 'A, C’nin itirazına hangi yanıtı versin?', en: 'How should A respond to C’s objection?' },
    evidence: { tr: 'İki görevli vardiyayı kabul etti.', en: 'Two staff members agreed to cover the shift.' },
    majority: { tr: 'Çoğunluk açılmasını istiyor.', en: 'The majority wants to open.' },
    moved: { tr: 'C fikrini değiştirdi. Vardiya itirazı yanıtlandı.', en: 'C changed position. The staffing concern was addressed.' },
    held: { tr: 'C görüşünü korudu. Çoğunluk, vardiyayı kimin üstleneceğini açıklamadı.', en: 'C held its position. A majority leaves the shift uncovered.' },
    before: { tr: 'İlk tur', en: 'First vote' },
    after: { tr: 'Yanıt sonrası', en: 'After reply' },
    insight: { tr: 'İki yanıtı da dene. Uzlaşı oranı, aynı yönde oy verenlerin payını gösterir. Cumartesi kaç kişinin geleceğini öğrenmek için ayrıca ziyaretleri saymak gerekir.', en: 'Try both replies. Agreement measures the share voting together. To learn how many people actually visit on Saturdays, count visits separately.' },
    advanced: { tr: 'İleri · Eşik nasıl işler?', en: 'Advanced · How does the threshold work?' },
    rule: { tr: 'Üç geçerli oyun ikisi ilk turda aynı yönde. Agora’nın üçte iki eşiğine zaten ulaşıldı. Bu derste iki yanıtı karşılaştırabilmen için ek turu sen açıyorsun. Canlı oturum bu noktada durabilir.', en: 'Two of three valid votes already reach Agora’s two-thirds threshold. You open an extra round here to compare replies. A live session could stop at this point.' },
    again: { tr: 'Yeniden başla', en: 'Start over' },
    live: { tr: 'Canlı paneli aç', en: 'Open live panel' },
    steps: { tr: 'Tahmin · İtiraz · Sonuç', en: 'Predict · Challenge · Compare' },
    align: { tr: 'Oyun çoğunlukla aynı yönde.', en: 'You voted with the majority.' },
    dissent: { tr: 'Oyun C ile aynı yönde.', en: 'You voted with C.' },
  },
  title: { en: 'Agora', tr: 'Agora' },
  familyMark: { en: 'aserdargun.com · Agora', tr: 'aserdargun.com · Agora' },
  skipToPanel: { en: 'Skip to the panel', tr: 'Panele geç' },

  /* The five sections. The tab bar is the whole navigation, so these names have to say
     what a section contains rather than where it sits. */
  tablistLabel: { en: 'Sections', tr: 'Bölümler' },
  tabPanel: { en: 'Panel', tr: 'Panel' },
  tabOutcome: { en: 'Outcome', tr: 'Sonuç' },
  tabTranscript: { en: 'Transcript', tr: 'Tartışma' },
  tabArchive: { en: 'Archive', tr: 'Arşiv' },
  tabRoster: { en: 'Roster', tr: 'Kadro' },
  tabOutcomeHint: {
    en: 'No session yet — the count lands here once the panel has answered.',
    tr: 'Henüz oturum yok — panel yanıtladığında sayım buraya düşer.',
  },
  tabTranscriptHint: {
    en: 'The full argument appears here: every seat, every round, and who answered whom.',
    tr: 'Tüm tartışma burada: her koltuk, her tur ve kimin kime cevap verdiği.',
  },
  themeLight: { en: 'Light', tr: 'Açık' },
  themeDark: { en: 'Dark', tr: 'Koyu' },
  themeToLight: { en: 'Use the light theme', tr: 'Açık temayı kullan' },
  themeToDark: { en: 'Use the dark theme', tr: 'Koyu temayı kullan' },
  tagline: {
    en: 'Follow how a panel reaches a decision. Try the scripted example or convene free models with your own OpenRouter key.',
    tr: 'Bir grubun nasıl karar aldığını izle. Hazır örneği dene veya kendi OpenRouter anahtarınla ücretsiz modelleri tartıştır.',
  },

  keyHeading: { en: 'Your OpenRouter key', tr: 'OpenRouter anahtarın' },
  keyWhy: {
    en: 'Agora has no server. The key is stored in this browser and sent to openrouter.ai, nowhere else. Free models cost nothing, and every request is charged against your own daily free quota.',
    tr: 'Agora’nın sunucusu yok. Anahtar bu tarayıcıda saklanır ve yalnızca openrouter.ai’ye gider. Ücretsiz modeller hiçbir şeye mal olmaz ve her istek kendi günlük kotandan düşülür.',
  },
  keyPlaceholder: { en: 'sk-or-v1-…', tr: 'sk-or-v1-…' },
  keySave: { en: 'Save and check quota', tr: 'Kaydet ve kotayı denetle' },
  keyForget: { en: 'Forget the key', tr: 'Anahtarı unut' },
  keyInvalid: { en: 'That key was rejected. Check that it starts with sk-or- and is still active.', tr: 'Anahtar kabul edilmedi. sk-or- ile başladığını ve etkin olduğunu denetle.' },

  quotaHeading: { en: 'Today’s free quota', tr: 'Bugünün ücretsiz kotası' },
  quotaChipUnknown: { en: 'quota unknown', tr: 'kota bilinmiyor' },
  // The unit is spelled out rather than left to the eyebrow: a bare number with a bar
  // above it reads as a percentage somewhere else in the family.
  quotaLeftToday: { en: 'requests left', tr: 'istek kaldı' },

  keySaved: { en: 'Your key is saved in this browser.', tr: 'Anahtarın bu tarayıcıda saklanıyor.' },
  keyChange: { en: 'Change the key', tr: 'Anahtarı değiştir' },

  rosterHeading: { en: 'This week’s roster', tr: 'Bu haftanın kadrosu' },
  rosterNote: {
    en: 'The free catalogue rotates without notice. What follows was read from the public catalogue just now.',
    tr: 'Ücretsiz katalog haber verilmeden değişir. Aşağıdaki liste az önce herkese açık katalogdan okundu.',
  },
  rosterExcluded: { en: 'Left off the panel', tr: 'Panelin dışında' },
  rosterEmpty: { en: 'No free model could be read.', tr: 'Hiçbir ücretsiz model okunamadı.' },
  capability: { en: 'Reports logprobs', tr: 'logprobs verir' },
  structuredOnly: {
    en: 'Only this many models can return a JSON object as asked. The rest answer in prose; Agora says so instead of hiding it.',
    tr: 'Yalnızca bu kadar model istendiği gibi bir JSON nesnesi döndürebilir. Diğerleri düz metinle yanıt verir; Agora bunu gizlemek yerine söyler.',
  },

  topicHeading: { en: 'What should the panel argue about?', tr: 'Panel ne hakkında tartışsın?' },
  topicGiven: { en: 'I give the topic', tr: 'Konuyu ben veririm' },
  topicPanel: { en: 'The panel chooses', tr: 'Panel kendi konusunu seçer' },
  topicPanelNote: {
    en: 'Every seat proposes one claim it thinks the panel is well placed to argue about, and you pick which one to deliberate. Agora also names the largest group of similar proposals.',
    tr: 'Her üye, panelin tartışmaya uygun olduğunu düşündüğü bir iddia ileri sürer ve hangisi üzerinde tartışılacağına sen karar verirsin. Agora ayrıca benzer önerilerin en büyük grubunu da gösterir.',
  },
  propositionLabel: { en: 'Proposition', tr: 'Öneri' },
  propositionPlaceholder: {
    en: 'The free tier is a research instrument, not a free tier.',
    tr: 'Ücretsiz katman bir araştırma enstrümanıdır, bedava bir katman değil.',
  },
  contextLabel: { en: 'Context (optional)', tr: 'Bağlam (isteğe bağlı)' },
  seatsQuestion: { en: 'How many models sit on the panel?', tr: 'Panelde kaç model otursun?' },
  seatsPerChoice: { en: 'seats · requests', tr: 'koltuk · istek' },
  seatedFor: {
    en: 'These seats will be called, in this order. Model names appear here and never in a prompt.',
    tr: 'Bu koltuklar bu sırayla çağrılacak. Model adları burada görünür, hiçbir istemde görünmez.',
  },
  willCost: { en: 'This run costs', tr: 'Bu koşu harcar' },
  requests: { en: 'requests', tr: 'istek' },
  run: { en: 'Convene the panel', tr: 'Paneli topla' },
  running: { en: 'In session…', tr: 'Oturum sürüyor…' },

  progressHeading: { en: 'The panel is answering', tr: 'Panel yanıtlıyor' },
  answeredCount: { en: 'answered', tr: 'cevapladı' },
  pending: { en: 'waiting', tr: 'bekliyor' },
  progressFailed: { en: 'could not be read', tr: 'okunamadı' },
  backAgain: { en: 'only the seats that disagreed are called back', tr: 'yalnızca karşı çıkan koltuklar geri çağrılır' },
  backToLatest: { en: 'Back to the latest session', tr: 'Son oturuma dön' },
  readAsWritten: { en: 'Read it as it is written', tr: 'Yazıldıkça oku' },
  showingPast: { en: 'Showing a session from', tr: 'Şu oturum gösteriliyor:' },
  runCostNote: {
    en: 'A session spends one request per seat per round, and the last round is only spent on the seats that held out. That is why the cost is a range and not a number.',
    tr: 'Bir oturum her turda koltuk başına bir istek harcar, son tur yalnızca direnen koltuklara harcanır. Maliyet bu yüzden sayı değil, aralıktır.',
  },

  lastSession: { en: 'Last session', tr: 'Son oturum' },
  openOutcome: { en: 'Read the outcome', tr: 'Sonucu oku' },
  readTranscript: { en: 'Read the argument', tr: 'Tartışmayı oku' },
  outcomeEyebrow: { en: 'What the panel decided', tr: 'Panel neye karar verdi' },
  outcomeModels: { en: 'The models that sat on it', tr: 'Oturumda oturan modeller' },
  summaryHeading: { en: 'The outcome, in one paragraph', tr: 'Sonuç, tek paragrafta' },
  roundsNavLabel: { en: 'Rounds in this session', tr: 'Bu oturumdaki turlar' },

  agendaHeading: { en: 'The panel proposes', tr: 'Panel öneriyor' },
  agendaNote: {
    en: 'Each seat proposed one claim. Proposals that overlap in wording are grouped; the largest group is Agora’s pick, but you choose what is debated.',
    tr: 'Her üye bir iddia ileri sürdü. İfadeleri örtüşen öneriler gruplanır; en büyük grup Agora’nın seçimidir, ama ne üzerinde tartışılacağına sen karar verirsin.',
  },
  agendaCluster: { en: 'similar proposals', tr: 'benzer öneri' },
  agendaChosenBy: { en: 'Agora’s pick', tr: 'Agora’nın seçimi' },
  agendaEmpty: {
    en: 'No seat returned a usable proposition, so the panel has no topic to debate.',
    tr: 'Hiçbir koltuk kullanılabilir bir öneri vermedi, panelin tartışacak bir konusu yok.',
  },
  debateThis: { en: 'Debate this', tr: 'Bunu tartış' },

  roundAgenda: { en: 'Agenda round · the panel chooses the topic', tr: 'Gündem turu · panel konuyu seçiyor' },
  roundBlind: { en: 'First round · every seat answers alone', tr: 'Birinci tur · her üye tek başına cevaplıyor' },
  roundFloor: { en: 'Second round · seats answer each other', tr: 'İkinci tur · üyeler birbirlerine cevap veriyor' },
  roundConvergence: { en: 'Final round · the dissenters answer once more', tr: 'Son tur · karşı çıkanlar bir kez daha cevaplıyor' },
  seat: { en: 'Seat', tr: 'Koltuk' },
  changed: { en: 'moved', tr: 'değiştirdi' },
  stayed: { en: 'held', tr: 'korudu' },
  answersTo: { en: 'answers', tr: 'cevap veriyor' },
  answeredNobody: { en: 'named nobody', tr: 'kimseye cevap vermedi' },
  nonCompliant: { en: 'answered in prose', tr: 'düz metinle yanıtladı' },
  measured: { en: 'measured from logprobs', tr: 'logprobs’tan ölçüldü' },
  selfReported: { en: 'self-reported', tr: 'kendi beyanı' },
  noConfidence: { en: 'no confidence given', tr: 'güven vermedi' },
  unreadable: { en: 'could not be read', tr: 'okunamadı' },

  convergenceHeading: { en: 'Did they agree?', tr: 'Uzlaştılar mı?' },
  convergenceReached: { en: 'The panel reached agreement at or above the stated bar.', tr: 'Panel, belirtilen eşiğin üzerinde uzlaştı.' },
  convergenceNotReached: { en: 'The panel did not reach the stated bar.', tr: 'Panel belirtilen eşiğe ulaşmadı.' },
  convergenceBar: { en: 'Bar for agreement', tr: 'Uzlaşı eşiği' },
  convergenceMoved: { en: 'Moved in the final round', tr: 'Son turda konum değiştiren' },
  convergenceHeld: { en: 'Held their position', tr: 'Konumunu koruyan' },
  convergenceNone: { en: 'Nobody disagreed, so no final round was needed.', tr: 'Kimse karşı çıkmadı, son tur gerekmedi.' },
  convergenceUndecided: { en: 'The panel reached no position to agree on.', tr: 'Panelin üzerinde anlaşacağı bir konum oluşmadı.' },

  verdictHeading: { en: 'The count', tr: 'Sayım' },
  agreement: { en: 'Agreement among deciding seats', tr: 'Karar veren koltuklar arasında uzlaşı' },
  dissentShare: { en: 'Dissenting share', tr: 'Karşı görüş payı' },
  dissentHeading: { en: 'Dissent, kept visible', tr: 'Karşı görüş, görünür tutuldu' },
  noDissent: { en: 'Every readable seat took the same position.', tr: 'Okunabilen her koltuk aynı konumda.' },
  tallyNote: {
    en: 'Agora counts the rounds itself. No panel member writes the verdict, so nobody judges their own vote.',
    tr: 'Sayımı Agora kendisi yapar. Hiçbir panel üyesi kararı yazmaz; yani kimse kendi oyunu yargılamaz.',
  },

  exportHeading: { en: 'Archive this session', tr: 'Bu oturumu arşivle' },
  exportButton: { en: 'Download the record', tr: 'Kaydı indir' },
  exportNote: {
    en: 'The record is re-checked against the archive contract before it is offered, and the shared timeline only accepts a record whose own free-request count proves its cost.',
    tr: 'Kayıt arşiv sözleşmesine göre yeniden denetlenir ve paylaşımlı zaman çizelgesi yalnızca kendi ücretsiz istek sayacı maliyetini kanıtlayan kaydı kabul eder.',
  },
  exportRefused: { en: 'This session cannot be archived:', tr: 'Bu oturum arşivlenemez:' },
  exportNoQuota: {
    en: 'The session has no quota snapshot, so it cannot prove what it cost.',
    tr: 'Oturumun kota anlık görüntüsü yok, bu yüzden maliyetini kanıtlayamıyor.',
  },
  storeNote: {
    en: 'Filing sends the record to Agora’s own /api route, where the same archive contract is applied before anything is written. The browser never holds a storage key.',
    tr: 'Kaydetme kaydı Agora’nın kendi /api rotasına gönderir; orada hiçbir şey yazılmadan önce aynı arşiv sözleşmesi uygulanır. Tarayıcı hiçbir zaman depo anahtarı tutmaz.',
  },
  storeButton: { en: 'File it in the shared archive', tr: 'Paylaşılan arşive kaydet' },
  storing: { en: 'Filing…', tr: 'Kaydediliyor…' },
  stored: { en: 'Filed in the shared archive.', tr: 'Paylaşılan arşive kaydedildi.' },
  storeRefused: { en: 'The archive refused this record:', tr: 'Arşiv bu kaydı reddetti:' },
  storeUnreachable: {
    en: 'The archive could not be reached, so the record stays in this browser only. Nothing is lost from this screen, and the download above still works.',
    tr: 'Arşive ulaşılamadı; kayıt yalnızca bu tarayıcıda kalıyor. Bu ekrandan hiçbir şey kaybolmadı ve yukarıdaki indirme hâlâ çalışır.',
  },

  timelineHeading: { en: 'The shared record', tr: 'Paylaşımlı kayıt' },
  timelineNote: {
    en: 'Every verdict the archive holds, read as it stands now. When a proposition is answered more than once, the count from each roster sits next to the others.',
    tr: 'Arşivin tuttuğu her karar, şu anki hâliyle okunmuş olarak. Bir öneri birden çok kez yanıtlandığında her kadronun sayımı yan yana durur.',
  },
  timelineLive: { en: 'Read from the archive just now.', tr: 'Az önce arşivden okundu.' },
  timelineUnreadable: {
    en: 'The shared archive could not be read, so only the records this browser already holds are shown.',
    tr: 'Paylaşımlı arşiv okunamadı; bu yüzden yalnızca bu tarayıcının tuttuğu kayıtlar gösteriliyor.',
  },
  timelineEmpty: { en: 'No verdict has been filed yet.', tr: 'Henüz kaydedilmiş bir karar yok.' },
  mySessions: { en: 'Your sessions in this browser', tr: 'Bu tarayıcıdaki oturumlarınız' },
  mySessionsEmpty: {
    en: 'No session has been run in this browser yet.',
    tr: 'Bu tarayıcıda henüz bir oturum koşulmadı.',
  },

  clearArchive: { en: 'Clear', tr: 'Temizle' },
  reask: { en: 'Debate this again', tr: 'Bunu tekrar tartış' },

  positionLabel: {
    support: { en: 'For', tr: 'Destek' },
    oppose: { en: 'Against', tr: 'Karşı' },
    abstain: { en: 'Abstain', tr: 'Çekimser' },
    unclear: { en: 'Unreadable', tr: 'Okunamadı' },
  } satisfies Record<Position, Text>,

  footer: {
    en: 'Agreement is not correctness. These are small free models, and their roster changes every week.',
    tr: 'Uzlaşı doğruluk değildir. Bunlar küçük ücretsiz modellerdir ve kadrosu her hafta değişir.',
  },
  backToPortfolio: {
    en: 'aserdargun.com · Learning system',
    tr: 'aserdargun.com · Öğrenme sistemi',
  },
  backToApplications: {
    en: 'Applications',
    tr: 'Uygulamalar',
  },
  portfolioNav: {
    en: 'Part of the aserdargun.com portfolio',
    tr: 'aserdargun.com portföyünün parçası',
  },
} as const

export const text = (value: Text, locale: Locale): string => value[locale]
