import type { LearnDataset, Concept } from "@/data/learn/schema";

export const levels = { intro: "Başlangıç", core: "Orta", advanced: "İleri" };
export const grades = { 0: "Hatırlamadım", 1: "Çok zor", 2: "Kısmen", 3: "Zor", 4: "İyi", 5: "Kolay" };
const topics: Record<string, [string,string]> = {
  foundations: ["Temeller", "Metin parçaları, sayısal temsiller ve dil modelinin görevi."],
  architecture: ["Mimari","Dikkat, katmanlar ve uzman seçimi."],
  training: ["Eğitim","Veri, ince ayar ve insan tercihleri."],
  retrieval: ["Arama ve bellek","Belgeden ilgili parçayı seçme ve yanıta bağlama."],
  agents: ["Ajanlar ve araçlar","Görev tarifinden araç çağrısına giden adımlar."],
  operations: ["Üretim ve kalite","Örnekleme kararları ve yanıtları doğrulama."],
};

// Companion lessons use the original concept identities, references and review schedule.
type Lesson = [title: string, summary: string, explanation: string, advanced: string, example: string, body: string, question: string, a: string, b: string, feedback: string, correct: number];
const lessons: Record<string,Lesson> = {
  "llm": [
    "Büyük dil modeli",
    "Bir dil modeli, önceki parçalardan sıradaki metin parçasına olasılık verir.",
    "“Limonun tadı” ifadesiyle başla. Olası devamları kendi aklından geçir ve birini seç. Her seçim bağlamı değiştirir. Model de bir sonraki adımda yeni diziyi kullanır.",
    "Eğitim sırasında gözlenen devamların olasılığını artırmak için ağırlıklar ayarlanır. Yüksek olasılıklı bir devamın olgusal doğruluğu ayrıca sınanmalıdır.",
    "Cümleyi tamamla",
    "“Limonun tadı ekşi” ve “Limonun tadı hakkında” dizileri farklı devamlar doğurur. İkinci ifade bir açıklamanın başlangıcı olabilir.",
    "Akıcı bir cümleyi okurken neyi ayrıca denetlersin?",
    "Söylediği şeyin kaynağını",
    "Yalnızca uzunluğunu",
    "Sözcüklerin birbirine uyması, anlatılan olayın yaşandığını göstermez.",
    0
  ],
  "tokenization": [
    "Metni parçalara ayırma",
    "Modelin girdi birimi bir sözcük, sözcük parçası ya da işaret olabilir.",
    "Bir metni önce sözcüklere, sonra daha küçük parçalara ayır. Aynı metin iki farklı sayıda parçayla gösterilebilir. Hangi bölmenin kullanıldığı modelin belirteçleştiricisine bağlıdır.",
    "Her parçanın sözlükte bir kimliği vardır. Bağlam bütçesini hesaplarken kullanılan modelin sözlüğüyle sayım yapmak gerekir.",
    "Aynı metin, iki bölme",
    "“Kitaplık” tek bir birim ya da “kitap” ve “lık” şeklinde iki birim olsun. Bu iki olası bölme, belirli bir ürünün gerçek sayımı değildir.",
    "İki model aynı cümleyi işlerken parça sayıları nasıl olur?",
    "Kesinlikle aynı olur",
    "Sözlüğe göre değişebilir",
    "Sözcük sayısı sabitken alt birimlerin sınırları değişebilir.",
    1
  ],
  "embeddings": [
    "Vektör temsilleri",
    "Bir metin parçasını sayılardan oluşan bir konumla temsil edebiliriz.",
    "“Kedi”, “yavru kedi” ve “uçak” için noktalar düşün. Bir model benzer kullanım bağlamlarını yakaladıysa ilk iki nokta yakın olabilir. Yakınlık, öğrenilen göreve ve ölçüye bağlıdır.",
    "Kosinüs benzerliği iki vektörün yönlerini karşılaştırır. Aynı uzayda yakın olmak, iki önermenin aynı doğruluk değerine sahip olmasını gerektirmez.",
    "Yakın komşuyu seç",
    "“Köprü açık” ve “Köprü kapalı” benzer sözcüklerle tam ters durumları anlatır. Aramada bulduğun parçayı yanıt vermeden önce oku.",
    "Yakın bir vektör ne sağlar?",
    "İncelenecek bir aday",
    "Doğruluğu kesin bir yanıt",
    "Benzerlik aday sıralar. Cümlenin ne anlattığı ayrıca değerlendirilir.",
    0
  ],
  "transformer": [
    "Transformer mimarisi",
    "Katmanlar, metindeki her parçanın temsilini bağlamıyla birlikte günceller.",
    "Bir cümleyi kartlara ayır. Her kart önce ilgili kartlardan bilgi toplasın, sonra topladığı bilgiyi kendi içinde işlesin. Birden çok katman bu iki işlemi tekrarlar.",
    "Dikkat katmanı konumlar arasında bilgi taşır. İleri beslemeli ağ her konuma ayrı uygulanır. Artık bağlantılar önceki temsile bir güncelleme ekler.",
    "Bir zamiri izle",
    "“Ece bardağı aldı ve onu yıkadı.” Örnekte “onu” sözcüğünün temsilini yorumlarken “bardağı” sözcüğünden gelen bilgi yararlı olabilir.",
    "Farklı konumlardan bilgi hangi işlemle birleşir?",
    "Yalnızca sonucun yuvarlanmasıyla",
    "Dikkat mekanizmasıyla",
    "Dikkat, başka konumların değerlerini ağırlıklandırarak birleştirir.",
    1
  ],
  "self-attention": [
    "Öz dikkat",
    "Bir parça, aynı dizideki diğer parçalardan hangi bilgiyi alacağını hesaplar.",
    "Sorgu, aradığın bilgiyi tarif eder. Anahtarlar, hangi konumun buna uyduğunu belirler. Değerler, o konumlardan taşınacak bilgiyi içerir.",
    "Ölçekli iç çarpım puanlarına maske uygulanır. Nedensel dikkat, gelecekteki konumları softmax öncesinde dışarıda tutar.",
    "Gizli devam",
    "“Bugün hava çok” dizisinde “çok” konumunda dur. Sıradaki sözcüğü tahmin ederken henüz gelmeyen “sıcak” parçasına bakamazsın.",
    "Nedensel maske neyi engeller?",
    "Geçmişe erişimi",
    "Gelecekteki parçaları görmeyi",
    "Tahmin yapılırken doğru devam henüz girdi olarak sunulmamıştır.",
    1
  ],
  "mixture-of-experts": [
    "Uzmanlar karışımı",
    "Bir yönlendirici, her parça için kullanılacak uzman ağları seçer.",
    "Bütün soruları bütün masalara gönderen bir danışma merkezi düşün. Yönlendiriciyle her soru yalnızca seçilen masalara gider. Böylece tek bir parçada etkin olan ağırlıklar toplamın bir kısmı olabilir.",
    "Uzman sayısı artarken hesap maliyeti ve bellek gereksinimi farklı değişebilir. Dengesiz yönlendirme bazı uzmanlarda kuyruk oluşturur.",
    "Sekiz masalı örnek",
    "Her soru sekiz masadan ikisine iletilsin. Bir soru için iki masa çalışır, ancak sonraki soruda başka masalar seçilebilir.",
    "Bu örnekte tek soru kaç masaya gider?",
    "İki",
    "Sekiz",
    "Toplam kapasite ile o adımda etkin kapasiteyi ayrı saymak gerekir.",
    0
  ],
  "fine-tuning-vs-rag": [
    "İnce ayar ve belge getirme",
    "Bir davranış örneklerle öğretilebilir. Güncel bilgi ise yanıt sırasında belge olarak getirilebilir.",
    "Önce sorunu tanımla. Yanıtın biçimi sürekli bozuluyorsa tutarlı eğitim örneklerini incele. Bugünkü değer gerekiyorsa düzenli güncellenen bir kaynağa ulaşmayı dene.",
    "İnce ayar model parametrelerini değiştirir. Getirme işlemi, seçilen metni bağlama ekler. Aynı sistemde iki yöntemin etkisi ayrı ayrı ölçülebilir.",
    "Değişen seferler",
    "Her gün değişen tren saatleri için son tarifeyi getir. Yanıt şablonunu ayrı bir örnek kümesiyle değerlendir.",
    "Bugünkü saati hangi girdiyle kontrol edersin?",
    "Geçen yılki yanıt biçimiyle",
    "Güncel tarife kaydıyla",
    "Biçimi öğrenmek, değişen bir değerin güncelliğini güvenceye almaz.",
    1
  ],
  "rlhf": [
    "İnsan geri bildirimiyle öğrenme",
    "İnsanların örnek yanıtlar arasındaki tercihleri bir eğitim sinyaline dönüştürülebilir.",
    "Aynı soruya iki yanıt gösterilir. Değerlendirici daha yararlı olanı seçer. Klasik yaklaşımda bu karşılaştırmalar bir ödül modelini eğitir.",
    "Yanıt politikası ödüle göre güncellenirken başlangıç politikasından uzaklaşması sınırlandırılabilir. Öğrenilen ödülün kusurları bağımsız testlerle araştırılır.",
    "Tercihin kapsamı",
    "İki doğru açıklamadan kısa olan seçilsin. Bu seçim açıklık hakkında bilgi verebilir, ancak başka bir sorunun yanıtını doğrulamaz.",
    "Bu örnekte doğrudan gözlenen nedir?",
    "Değerlendiricinin tercihi",
    "Bütün kullanıcıların görüşü",
    "Bir kişinin seçimi bütün kullanım durumlarını temsil etmeyebilir.",
    0
  ],
  "rag": [
    "Belge getirerek yanıt üretme",
    "Sistem ilgili belge parçalarını bulur ve soruyla birlikte modele sunar.",
    "Bir kitaplığa soru sorduğunu düşün. Önce katalogdan aday sayfaları seç. Sonra yanıtı bu sayfalarla karşılaştır. Hata iki aşamadan birinde ortaya çıkabilir.",
    "Getirme başarısını doğru bölümün adaylarda bulunmasıyla, yanıt desteğini ise iddiaların metinle uyuşmasıyla ayrı ayrı ölç.",
    "Doğru sayfa geldi mi?",
    "Kapanış saati sorulduğunda yalnızca adres sayfası geldiyse önce aramayı incele. Doğru saat sayfada bulunuyor ama yanıtta değişiyorsa üretimi incele.",
    "Kaynaklarda ilgili bölüm hiç yoksa önce nereye bakarsın?",
    "Getirme adımına",
    "Yanıtın yazı tipine",
    "Doğru bölümü bulmadan kaynağa dayalı yanıtı denetlemek güçleşir.",
    0
  ],
  "vector-database": [
    "Vektör veri tabanı",
    "Bir sorguya benzer kayıtları vektörleri üzerinden bulabilirsin.",
    "Belge parçalarını vektörlere dönüştür, aynı yöntemle soruyu kodla ve yakın kayıtları sırala. Belge tarihi gibi alanlarla kapsamı daralt.",
    "Yaklaşık komşu araması hız kazanmak için bazı yakın adayları kaçırabilir. Bir deneme kümesinde tam aramayla karşılaştırarak kaybı ölç.",
    "Aynı konuyu bul",
    "“Ücret iadesi” sorgusu “geri ödeme” bölümüne yakın olabilir. Belgenin doğru ürüne ve tarihe ait olduğunu da doğrula.",
    "Yaklaşık aramayı neyle karşılaştırırsın?",
    "Yalnızca dosya büyüklüğüyle",
    "Aynı veride tam komşu aramasıyla",
    "Aynı sorguları kullanarak ilk sonuçlardaki ortak adayları sayabilirsin.",
    1
  ],
  "prompt-engineering": [
    "İstem tasarımı",
    "İyi tanımlanmış bir görev, girdiyi ve beklenen çıktıyı açıklar.",
    "Önce küçük bir örnek seç. Soruyu, sunulan metni ve çıktı biçimini ayrı yaz. Her denemede yalnızca bir koşulu değiştir.",
    "Bir istemi değerlendirirken aynı sınama örneklerini ve aynı puanlama kuralını kullan. Geliştirme örneklerinden ayrı bir kümede tekrar dene.",
    "Belgeden tarih bul",
    "“Metinden teslim tarihini çıkar. Tarih yoksa bilinmiyor yaz.” Tarih içeren bir belgeyle tarihsiz bir belgeyi ayrı ayrı dene.",
    "Eksik bilgi davranışını nasıl denersin?",
    "Tarihsiz belge de vererek",
    "Yalnızca tarih içeren belgelerle",
    "İstemin eksik bilgi kuralını sınamak için bilgi gerçekten eksik olmalı.",
    0
  ],
  "agent-architecture": [
    "Ajanlar ve araç kullanımı",
    "Bir ajan bir eylem önerir, uygulama eylemi değerlendirir ve sonucu modele iletir.",
    "Bir takvim sorusunda model uygun aracı seçer. Uygulama çağrı koşullarını kontrol eder. Araçtan gelen sonuç sonraki adımda kullanılabilir.",
    "Öneri, yürütme ve gözlem farklı durumlardır. Bir görevin tamamlandığını gösteren kaydı ve döngüyü durdurma koşulunu belirle.",
    "Bir toplantı taslağı",
    "Takvime bakmak ile toplantı daveti göndermek iki ayrı işlemdir. Taslak metni oluştuğunda henüz kimseye davet gitmemiş olabilir.",
    "Davetin gönderildiğine hangi kayıt işaret eder?",
    "Modelin hazırladığı taslak",
    "Takvim hizmetinin başarılı işlem kaydı",
    "Eylem önerisi ve yürütme sonucu ayrı ayrı izlenmelidir.",
    1
  ],
  "mcp": [
    "Model Bağlam Protokolü",
    "MCP, bir uygulamanın dışarıdan sunulan araçlarla ve kaynaklarla ortak bir biçimde konuşmasını sağlar.",
    "Bir ana uygulama, istemcisi aracılığıyla sunucuda hangi araçların bulunduğunu öğrenebilir. Seçilen aracın beklediği alanlar tanımında belirtilir.",
    "Aracın keşfedilebilir olması çalıştırılmasına otomatik izin vermez. Ana uygulama hangi isteğin ne zaman yürütülebileceğini belirler.",
    "Kitaplık örneği",
    "Sunucu bir kitap arama aracı sunuyor. İstemci arama terimini beklenen alana koyar. Kayıt oluşturma ayrı bir işlem olur.",
    "Bir aracı listede görmek neyi gösterir?",
    "Aracın tanımının sunulduğunu",
    "Aracın çalıştığını",
    "Keşif ve gerçek çağrı protokolde ayrı işlemlerdir.",
    0
  ],
  "temperature-sampling": [
    "Sıcaklık ve örnekleme",
    "Üretim sırasında sonraki parçanın adaylar arasından nasıl seçileceği ayarlanabilir.",
    "Düşük sıcaklık yüksek puanlı adayları öne çıkarır. Daha yüksek sıcaklık olasılıkları birbirine yaklaştırır. Top-p, toplam olasılığı belirli bir eşiğe ulaşan adaylardan seçim yapılmasını sağlar.",
    "Aynı istemi farklı ayarlarda birden çok kez dene. Çeşitlilik ve doğruluğu ayrı ölç. Sıcaklık tek başına olgusal doğruluğu belirlemez.",
    "İki olası devam",
    "“Kapı yavaşça” ifadesini “açıldı” veya “kapandı” izleyebilir. Seçim kuralı değiştikçe hangi devamın ne sıklıkta seçildiği değişebilir.",
    "Düşük sıcaklık neyi öne çıkarır?",
    "Daha yüksek puanlı adayları",
    "Daha uzun cümleleri",
    "Sıcaklık sonraki parça dağılımını etkiler, hedef metin uzunluğunu belirlemez.",
    0
  ],
  "hallucination": [
    "Yanıtı kaynağa dayandırma",
    "Akıcı bir yanıt, belgede bulunmayan ayrıntılar içerebilir.",
    "Yanıtı tek tek denetlenebilir iddialara ayır. Her iddianın dayandığı satırı işaretle. Belgede bulamadığın bilgileri ayrıca belirt.",
    "Bir kaynağın varlığını ve belirli bir iddiayı gerçekten destekleyip desteklemediğini ayrı değerlendir. Soru yanıtsız kaldığında bunu bildirme davranışını da ölç.",
    "Fotoğraftaki saat",
    "Bir afişte “Pazar 14.00” yazıyor. Yanıt “Pazar 14.00, giriş ücretsiz” diyorsa saat desteklenir. Ücret için ek bir kayıt gerekir.",
    "Afişten kesin olarak hangi bilgi okunur?",
    "Girişin ücretsiz olduğu",
    "Pazar günü saat 14.00",
    "Ücret bilgisi örnek afişte bulunmuyor. Bu nedenle yanıtın o kısmını doğrulayamazsın.",
    1
  ]
};

function localConcept(c: Concept): Concept {
  const lesson = lessons[c.id];
  if (!lesson) return c;
  const [title, summary, explanation, advanced, example, body, question, a, b, feedback, correct] = lesson;
  return {
    ...c, title, summary, explanation, example: { title: example, body },
    keyTakeaways: [advanced], estimatedMinutes: 2,
    tags: [c.title, ...c.tags],
    quiz: [{
      id: c.id + "-tr", prompt: question, correctCount: 1,
      options: [a,b].map((text,i) => ({ id: i ? "b" : "a", text, correct: i === correct, explanation: i === correct ? feedback : "Örnekteki ayrımı bir kez daha incele." })),
    }],
  };
}

export function inTurkish(data: LearnDataset): LearnDataset {
  return {
    ...data, concepts: data.concepts.map(localConcept),
    categories: data.categories.map(c => {
      const [name,description] = topics[c.id];
      return { ...c, name, shortName: name, description };
    }),
  };
}
