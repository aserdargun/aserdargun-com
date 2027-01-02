import { Clock, Timer, CodeXml, Copy, Eye, Hand, ListChecks, Pencil, Plug, Ticket } from 'lucide-react'
import type { Lesson, T } from '@aserdargun/lab-ui'

export function lesson(t: T): Lesson {
  const lang = t('tr', 'en')
  const concepts = t('Dil', 'Language')
  const testing = t('Doğrulama', 'Verification')
  const release = t('Sürüm', 'Release')
  const guide = 'https://github.com/anomalyco/blood/blob/v0.0.30/docs/guide/'
  return {
    name: t('Blood Programlama Dili', 'Blood Programming Language'),
    subject: 'Blood',
    documentation: true,
    headline: [t('Bilet hâlâ', 'Is my ticket'), t('geçerli mi?', 'still valid?')],
    alt: t(
      'Kırmızı tramvay maketi ve üzerine 09.00 basılmış bir bilet.',
      'A red model tram and a ticket stamped 09:00.',
    ),
    questions: [
      {
        lead: t(
          'Biletini 09.00’da aldın. Tam 30 dakika sonra süresi doluyor. Turnikeyi Blood ile programlasan nasıl bir kural yazardın?',
          'Your ticket starts at 09:00 and expires exactly 30 minutes later. How would you program the gate in Blood?',
        ),
        prompt: t('Geçerli son tam dakika hangisi?', 'What’s the last valid minute?'),
        options: ['09:28', '09:29', '09:30'],
        icons: [Timer, Timer, Timer],
        correct: 1,
        why: t(
          '29 < 30 doğru, 30 < 30 yanlış. Tek bir eşittir işareti eklemek turnikeyi bir dakika daha açık tutar.',
          '29 < 30 is true. 30 < 30 is false. Adding an equals sign would keep the gate open for one more minute.',
        ),
      },
      {
        lead: t(
          'Kontrol görevlisi yalnızca bilete bakacak. Sonra aynı bileti tekrar göstereceksin. Görevliye en az hangi yetki yeter?',
          'The inspector only needs to look at the ticket. You’ll show the same ticket again. What is the least access the inspector needs?',
        ),
        prompt: t('Bilet nasıl aktarılmalı?', 'How should you pass it?'),
        options: [t('Okuma', 'Read'), t('Devir', 'Move'), t('Kopya', 'Copy')],
        icons: [Eye, Hand, Copy],
        correct: 0,
        why: t(
          'scan(pass) bileti okuma için ödünç alır. İşlem bitince pass hâlâ sende ve ikinci bir kopya üretilmedi.',
          'scan(pass) borrows the ticket for reading. You still own pass after the call, with no second copy to keep.',
        ),
      },
      {
        lead: t(
          'Bir arkadaşın turnikeyi yanlışlıkla 30. dakikada da açtı. Bir kez deneme hakkın var. Hangi saat hatayı ortaya çıkarır?',
          'A friend accidentally allowed travel at minute 30 too. You have just one test. Which time will expose the bug?',
        ),
        prompt: t('Turnikeyi ne zaman sınarsın?', 'When would you test the gate?'),
        options: ['09:29', '09:31', '09:30'],
        icons: [Timer, Timer, Timer],
        correct: 2,
        why: t(
          'İki kural da 29’u kabul eder, 31’i reddeder. Yalnızca 30’da < ile <= farklı sonuç verir.',
          'Both rules accept 29 and reject 31. Only at 30 do < and <= disagree.',
        ),
      },
    ],
    intro: [
      t(
        'Anomaly’nin geliştirdiği Blood ile bilgisayara hangi işlemi yapacağını ve hangi veriyi kullanabileceğini söylersin. Örneğin bir işleve geçen dakika sayısını verirsin. O da biletin geçerli olup olmadığını söyler.',
        'Blood is a programming language by Anomaly for describing what a computer should do and what data it can use. Give a function the age of your ticket in minutes and have it answer yes or no.',
      ),
      t(
        'Blood kodunu yerel makine koduna veya WebAssembly’ye derleyebilirsin. Bu derste önce dakikayı bir işleve verecek, sonra saati ayrı bir hizmete taşıyacaksın. Böylece testi çalıştırmak için yarım saat beklemen gerekmeyecek.',
        'Blood compiles to native code or WebAssembly. First pass the minute to a function. Then move timekeeping into a service so a test can check the deadline without waiting half an hour.',
      ),
      t(
        'Blood, bir değeri kimin kullanabileceğini sahiplikle, bir işlevin hangi hizmetlere erişeceğini tür sistemindeki etkilerle izler. İmza doğru olsa bile sınır koşulunu yanlış yazabilirsin. Bu yüzden örneklerde derleyici denetimini ve çalışan testin sonucunu ayrı inceleyeceğiz.',
        'Blood tracks access to values through ownership and service dependencies through typed effects. A well-typed function can still use the wrong boundary. We’ll separate the compiler’s checks from the outcome of running a test.',
      ),
    ],
    steps: [
      {
        name: t('İşlev', 'Function'),
        icon: CodeXml,
        title: t('Dakikayı ver, kararı al', 'Minutes in, decision out'),
        copy: [
          t(
            'valid bir soruya ad verir. Biletin üzerinden kaç dakika geçti? Sayı 30’dan küçükse yanıt true, yani geçebilirsin. Diğer durumda false, yani süre doldu.',
            'The name valid stands for a question. Is the ticket less than 30 minutes old? The answer true lets you pass. The answer false means time is up.',
          ),
          t(
            'fn bir işlev başlatır. minutes parametresi u64 türünde, yani negatif olmayan 64 bitlik bir tam sayı. Okun sağındaki bool, sonucun true veya false olacağını söyler. Gövdenin son ifadesi sonucu verir.',
            'fn starts a function. Its parameter minutes is a u64, an unsigned 64-bit integer. The bool after the arrow means the result is true or false. The last expression in the body supplies that result.',
          ),
          t(
            'valid yalnızca aldığı sayıyı kullanıyor. İmza, dakikayı saniyeden ayıramaz çünkü ikisi de u64 olabilir. Birimi adla açık et ve süreyi girişte dönüştür. Burada 09.00’dan itibaren geçen tam dakikaları sayıyoruz.',
            'valid depends only on its argument. The signature cannot distinguish seconds from minutes when both are u64. Make the unit explicit and convert at the boundary. Here we count whole minutes since 09:00.',
          ),
        ],
        example: 'fn valid(minutes: u64) -> bool { minutes < 30 }',
      },
      {
        name: t('Sahiplik', 'Ownership'),
        icon: Ticket,
        title: t('Bileti göstermek mi, vermek mi?', 'Show the ticket or hand it over?'),
        copy: [
          t(
            'Bir görevli biletine bakıp sana geri verebilir. Bir başkası bileti teslim alabilir. İlk durumda bilet sende kalır. İkincisinde aynı bileti yeniden gösteremezsin.',
            'An inspector can look at the ticket or collect it. If they only look, you keep it. If they collect it, you can’t present the same ticket again.',
          ),
          t(
            'ticket: str metni okumak için ödünç alır. mut ticket: str değişiklik için tek başına erişim ister. move ticket: str ise sahipliği alır. Çağrıdaki mut veya move işlemin niyetini gösterir.',
            'ticket: str borrows text for reading. mut ticket: str asks for exclusive access to change it. move ticket: str takes ownership. The call also marks mut or move explicitly.',
          ),
          t(
            'Bu örnekte str sahipli bir metindir. scan(move pass) sonrasında pass.len() çağrısı reddedilir. scan(pass.clone()) ayrı bir metin oluşturur ve onun sahipliğini devreder. Yalnızca okumak için kopya maliyetine gerek yok.',
            'Here str owns its text. After scan(move pass), the checker rejects pass.len(). With scan(pass.clone()), a new string is created and handed over. A read borrow avoids that extra copy.',
          ),
        ],
        example: t(
          'scan(pass) sonrasında pass okunabilir. scan(move pass) sonrasında tekrar okuyabilmek için pass’e yeni bir değer atamalısın.',
          'After scan(pass) you can read pass again. After scan(move pass) you must assign a new value before reading pass again.',
        ),
      },
      {
        name: t('Etkiler', 'Effects'),
        icon: Plug,
        title: t('Saati kim söylüyor?', 'Who supplies the time?'),
        copy: [
          t(
            'Her denemede saatin 09.30 olmasını beklemek zor olur. Testte, kaç dakika geçtiğini hep aynı sayıyla yanıtlayan küçük bir saat kullanabilirsin.',
            'Waiting for 09:30 every time would make this hard to test. Use a clock that always answers with the same number of elapsed minutes.',
          ),
          t(
            'Minutes hizmeti geçen dakikayı sorabileceğin bir arayüz. needs ile valid bu hizmeti istediğini söyler. Test, provide ile bu isteğe hangi uygulamanın yanıt vereceğini seçer.',
            'The Minutes service defines how to ask for elapsed time. valid declares that dependency with needs. The test uses provide to choose an implementation.',
          ),
          t(
            'İşlevin imzasında hizmet adı Minutes bulunur. Somut katman Fixed testte seçilir. Aynı işlev gövdesini koruyup farklı katmanlarla sınayabilirsin. Olası hata türleri ise ayrı bir fails bildirimiyle tanımlanır.',
            'Minutes is the service in the function signature. The test selects the concrete layer Fixed. Swap implementations without rewriting the function. A separate fails clause lists possible error types.',
          ),
        ],
        example: 'fn valid() -> bool needs { Minutes } { Minutes.elapsed() < 30 }',
      },
      {
        name: t('Test', 'Tests'),
        icon: ListChecks,
        title: t('Hangi test hatayı yakalar?', 'Which test catches the bug?'),
        copy: [
          t(
            'Önce beklediğin yanıtı yaz. Sonra programı dene. 09.30’da biletin süresi dolduğu için turnike açılırsa testi geçemez.',
            'Write down the answer you expect before testing the program. The ticket expires at 09:30, so a gate that opens then fails the test.',
          ),
          t(
            'test bloğunda assert bir koşulun doğru olmasını ister. 29, 30 ve 31’i ayrı ayrı düşün. Sınırdaki 30’u atladığında yanlış kural da seçtiğin iki örnekten geçebilir.',
            'Inside test, assert requires its condition to hold. Consider 29, 30 and 31 separately. Skip 30 and the wrong rule can still pass both of your examples.',
          ),
          t(
            'Beklenen değerleri şartnameden çıkar. İşlevin içindeki karşılaştırmayı teste kopyalarsan iki yerde aynı hatayı yapabilirsin. Bu örneklerdeki üç değer iki kuralı ayırt eder. Tüm olası girdi ve uygulamalar için doğruluk kanıtı sağlamaz.',
            'Derive expectations from the specification. Copy the comparison into the test and you risk repeating the bug. These three inputs distinguish the two candidate rules. They cannot prove every possible implementation correct.',
          ),
        ],
        example: 'test "transfer" { assert valid(30) == false }',
      },
    ],
    quiz: {
      lead: '',
      prompt: t(
        'Saati kontrol eden test, 29. dakikayı her seferinde nasıl görür?',
        'How can a test always observe minute 29?',
      ),
      options: [
        t('Bileti kopyalar', 'Copy the ticket'),
        t('Sabit saat sağlar', 'Provide a fixed clock'),
        t('Sınırı değiştirir', 'Change the limit'),
      ],
      icons: [Copy, Clock, Pencil],
      correct: 1,
      why: t(
        'provide ile 29 döndüren bir katman seçmek, geçiş kuralını değiştirmeden zamanı sabitler.',
        'Choosing a layer that returns 29 with provide fixes the time while keeping the rule intact.',
      ),
    },
    experiments: [
      ['minutes', t('Süre', 'Time limit')],
      ['ownership', t('Sahiplik', 'Ownership')],
      ['effects', t('Etkiler', 'Effects')],
      ['tests', t('Sınır testi', 'Boundary test')],
    ],
    papers: [
      {
        year: 2027,
        authors: 'Anomaly',
        title: 'Blood 0.0.30',
        link: 'https://github.com/anomalyco/blood/releases/tag/v0.0.30',
        focus: release,
        finding: t(
          'Dersin örneklerini çalıştırdığımız derleyicinin sürüm notlarını, platform dosyalarını ve doğrulama özetlerini burada bulabilirsin.',
          'Find the release notes, platform downloads and checksums for the compiler used to check these examples.',
        ),
        boundary: t(
          'Blood henüz erken geliştirme aşamasında. 1.0 öncesinde geriye dönük uyumluluk garantisi yok.',
          'Blood is in early pre-alpha. Backward compatibility is not guaranteed before 1.0.',
        ),
      },
      {
        year: 2027,
        authors: 'Anomaly · v0.0.30',
        title: 'Language',
        link: guide + 'language.md',
        focus: concepts,
        finding: t(
          'İşlev imzasını, temel türleri ve ifadeleri oku. valid örneğinde parametre ve dönüş türünü bul.',
          'Read about signatures, primitive types and expressions. Identify the input and return types of valid.',
        ),
        boundary: t(
          'Biletin 30 dakikalık süresi bu derse özgü bir kural.',
          'The 30-minute limit belongs to this example.',
        ),
      },
      {
        year: 2027,
        authors: 'Anomaly · v0.0.30',
        title: 'Ownership and Memory',
        link: guide + 'ownership.md',
        focus: concepts,
        finding: t(
          'Ödünç almayı, değiştirilebilir erişimi ve devri çağrı tarafında karşılaştır. use_after_move tanısını incele.',
          'Compare read access, exclusive borrowing and ownership transfer at the call site. Look up use_after_move.',
        ),
        boundary: t(
          'Burada yalnızca sahipli metni izliyoruz. Görünümlerin ve doğrusal türlerin ek kuralları var.',
          'We follow an owned string. Views and linear types have additional rules.',
        ),
      },
      {
        year: 2027,
        authors: 'Anomaly · v0.0.30',
        title: 'Effects, Errors and Diagnostics',
        link: guide + 'effects.md',
        focus: concepts,
        finding: t(
          'Bir işlevin hizmet bağımlılığını bildiren needs ile testte katmanı seçen provide arasındaki bağı incele.',
          'Trace the connection between a needs declaration and the layer supplied with provide.',
        ),
        boundary: t(
          'Minutes ve Fixed bu dersin tanımları. Sistemin saatine erişmezler.',
          'Minutes and Fixed are defined in the lesson. They never read the system clock.',
        ),
      },
      {
        year: 2027,
        authors: 'Anomaly · v0.0.30',
        title: 'Testing and Verification',
        link: guide + 'testing.md',
        focus: testing,
        finding: t(
          'assert denetimlerinden başlayıp üretilen girdilerle özellik sınamaya geç. Komut seçenekleri aynı deneyi yinelemene yardım eder.',
          'Start with assertions, then explore property tests over generated inputs. CLI options help reproduce test runs.',
        ),
        boundary: t(
          'Laboratuvar seçili dakikaları tek tek sınar. Rastgele girdi üretmez.',
          'The lab checks selected minutes individually. It does not generate random inputs.',
        ),
      },
      {
        year: 2027,
        authors: 'Anomaly',
        title: 'Blood · blood-lang.org',
        link: 'https://blood-lang.org/',
        focus: release,
        finding: t(
          'Dilin kendi örnekleriyle hizmet değiştirmeyi, özellik testlerini ve model denetimini keşfet.',
          'Explore the project’s demonstrations of service substitution, property testing and model checking.',
        ),
        boundary: t(
          'Proje sayfası güncellenebilir. Buradaki alıştırmalar 0.0.30 sürümüne bağlı.',
          'The project page can change. The exercises here target 0.0.30.',
        ),
      },
    ],
    glossary: [
      [
        t('İşlev · fn', 'Function · fn'),
        t(
          'Bir işlemi adlandırır. valid(29) işlevi 29 değeriyle çağırır.',
          'A named computation. valid(29) calls it with the value 29.',
        ),
      ],
      [
        t('İmza', 'Signature'),
        t(
          'İşlevin adını, parametrelerini, sonuç türünü ve varsa hizmet veya hata bildirimlerini gösteren bölüm.',
          'The part that names a function and describes inputs, output and any required services or possible errors.',
        ),
      ],
      [
        'u64',
        t(
          'Sıfır ve üzerindeki tam sayıları 64 bitle tutan tür. Burada geçen dakikalar için kullanılır.',
          'An unsigned 64-bit integer. We use it for whole minutes since purchase.',
        ),
      ],
      ['bool', t('Yalnızca true veya false olabilen tür.', 'A type with just two values, true and false.')],
      [
        'str',
        t(
          'Sahipli metin türü. "09:00" bu örnekte beş bayt tutar.',
          'An owned string. "09:00" takes five bytes in our example.',
        ),
      ],
      [
        'let',
        t(
          'Bir değere yerel ad verir. let pass = "09:00" ile biletin metnine pass adını veririz.',
          'Names a local value. let pass = "09:00" names our ticket text pass.',
        ),
      ],
      [
        t('Ödünç alma', 'Borrowing'),
        t(
          'Bir değeri sahipliğini almadan kullanmak. scan(pass) metni okur.',
          'Using a value without taking ownership. scan(pass) reads the string.',
        ),
      ],
      [
        'mut',
        t(
          'Buradaki işlev parametresine değişiklik için özel erişim verir.',
          'On our function parameter, grants exclusive access for changes.',
        ),
      ],
      [
        'move',
        t(
          'Sahipliği devreder. Eski ada yeni değer vermeden onu tekrar okumaya çalışmak use_after_move hatasına yol açar.',
          'Transfers ownership. Reading the old name without reassigning it leads to use_after_move.',
        ),
      ],
      [
        '.clone()',
        t(
          'Bu örnekte özgün metinden bağımsız bir kopya oluşturur.',
          'Here it makes a separate copy of the string.',
        ),
      ],
      [
        t('Hizmet · service', 'Service'),
        t(
          'İstenebilecek işlemleri tanımlar. Minutes geçen süreyi sunar.',
          'Defines available operations. Minutes supplies elapsed time.',
        ),
      ],
      [
        t('Katman · layer', 'Layer'),
        t(
          'Bir hizmetin nasıl çalışacağını belirler. Fixed daima aynı dakikayı döndürür.',
          'Implements a service. Fixed always returns the same minute.',
        ),
      ],
      [
        'needs',
        t('İşlevin gerektirdiği hizmetleri bildirir.', 'Declares which services a function requires.'),
      ],
      [
        'provide',
        t(
          'Testin bir hizmet için hangi katmanı kullanacağını belirler.',
          'Selects a layer for a service in a test.',
        ),
      ],
      [
        'fails',
        t(
          'İşlevin dışarı iletebileceği hata türlerini bildirir.',
          'Declares the error types a function can propagate.',
        ),
      ],
      [
        'assert',
        t(
          'Koşul yanlışsa çalışan testi başarısız kılan denetim.',
          'A check that fails the running test if the condition is false.',
        ),
      ],
      [
        t('Sınır değeri', 'Boundary value'),
        t(
          'Kararın değiştiği eşik. Bu kurala göre 29 geçerli, 30 geçersiz.',
          'The threshold where a decision changes. Here 29 is valid and 30 is expired.',
        ),
      ],
    ],
    related: [
      ['/pol/?lang=' + lang, t('POL · Programlama Dilleri', 'POL · Programming Languages')],
      ['/cpu/?lang=' + lang, t('CPU · İşlemci mimarisi', 'CPU · Processor architecture')],
      ['/gpu/' + t('?lang=tr', 'en/'), t('GPU · Çekirdekler', 'GPU · Kernels')],
    ],
    limit: t(
      'Bu kurgusal bilet örneğinde tarayıcı sonuçları bir modelle hesaplar. Gösterilen programlar ayrıca Blood 0.0.30 ile sınandı. Tarayıcıda derleyici çalışmaz.',
      'The browser models a fictional ticket rule. The programs shown were separately checked with Blood 0.0.30. No compiler runs in the browser.',
    ),
  }
}
