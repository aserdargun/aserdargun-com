import { useState } from 'react'
import { ArrowRight, Check, RotateCcw, TramFront, X } from 'lucide-react'
import { start, Choices, Slider, type LabProps, type T } from '@aserdargun/lab-ui'
import {
  actions,
  boundaries,
  clock,
  operators,
  ownership,
  service,
  transfer,
  wiring,
  type Operator,
} from './model'
import { Instructions, ProgramView } from './ProgramView'
import { lesson } from './lesson'
import '../../jpa/src/style.css'
import '@aserdargun/lab-ui/lab.css'
import './style.css'

type Translation = { t: T }

function OperatorChoice({ t, op, set }: Translation & { op: Operator; set: (op: Operator) => void }) {
  return (
    <Choices
      title={t('Karşılaştırma', 'Comparison')}
      items={['< 30', '<= 30']}
      index={operators.indexOf(op)}
      choose={(i) => set(operators[i])}
    />
  )
}

function Ticket({ t, minute, open }: Translation & { minute: number; open: boolean }) {
  return (
    <div className="ticket" data-open={open}>
      <TramFront aria-hidden="true" />
      <span>09:00</span>
      <ArrowRight aria-hidden="true" />
      <strong>{clock(minute)}</strong>
      <b>{open ? t('Geç', 'Admit') : t('Dur', 'Stop')}</b>
    </div>
  )
}

function Minutes({ t }: Translation) {
  const [minute, move] = useState(29)
  const [op, set] = useState<Operator>('<')
  const program = transfer([minute], op)
  const row = program.rows[0]
  return (
    <section className="lab-block">
      <div>
        <h2>{t('Turnike açılır mı?', 'Will the gate open?')}</h2>
        <p>
          {t(
            '09.00’da başlayan bilet 09.30’da geçersiz olur. Süreyi 30’a getir. Sonra < yerine <= seç ve kararı izle.',
            'The ticket starts at 09:00 and expires at 09:30. Set the time to 30 minutes, then switch from < to <= and watch the decision.',
          )}
        </p>
        <Ticket t={t} minute={minute} open={row.actual} />
        <Slider
          label={t('Geçen süre', 'Elapsed time')}
          value={minute}
          min={0}
          max={60}
          unit={t(' dk', ' min')}
          onChange={move}
        />
        <OperatorChoice t={t} op={op} set={set} />
        <div className="buttons">
          <button className="primary" onClick={() => move(30)}>
            {t('Sınırı dene', 'Try the limit')}
          </button>
          <button
            className="outline"
            onClick={() => {
              move(29)
              set('<')
            }}
          >
            <RotateCcw />
            {t('Sıfırla', 'Reset')}
          </button>
        </div>
      </div>
      <ProgramView t={t} program={program} focus={['minutes ' + op, 'assert']}>
        <p>
          <code>
            {minute} {op} 30 → {String(row.actual)}
          </code>
        </p>
        <p>
          {!row.matches
            ? t(
                'Turnike açıldı ama biletin süresi doldu. <= eşitliği de kabul ediyor. İşareti < yap ve testi yeniden incele.',
                'The gate opened on an expired ticket. The <= operator includes equality. Change it to < and check again.',
              )
            : minute === 30
              ? t(
                  '30, 30’dan küçük değil. İşlev false döndürdü. Turnike tam zamanında kapandı.',
                  '30 is not less than 30. The function returned false. The gate closed on time.',
                )
              : t(
                  'Bu dakikada iki işaret de aynı kararı verir. Kuralın eşitlik durumunu yalnızca 30. dakikada ayırt edebilirsin.',
                  'Both operators give the same decision here. Only minute 30 can tell you how they handle equality.',
                )}
        </p>
      </ProgramView>
    </section>
  )
}

function Ownership({ t }: Translation) {
  const [index, select] = useState(0)
  const action = actions[index]
  const program = ownership(action)
  const explanations = [
    t(
      'scan metni yalnızca okur. Okuma bitince pass hâlâ “09:00” değerini tutar. Beş baytın tamamını tekrar okuyabilirsin.',
      'scan only reads the text. After the borrow ends, pass still holds “09:00”. You can read all five bytes again.',
    ),
    t(
      'scan bileti değiştirir. Artık pass “used” yazısını tutuyor. Sahiplik sende kaldı, uzunluk beş bayttan dörde indi.',
      'scan changes the ticket. Now pass holds “used”. You still own the value, but the length fell from five bytes to four.',
    ),
    t(
      'scan metnin sahipliğini aldı. Sonraki satırda pass.len() artık geçerli değil. Yalnızca bakmak için okumayı, bağımsız bir değer vermek için kopyayı dene.',
      'scan took ownership of the string. The following pass.len() is invalid. Try a read borrow for inspection or a clone to hand over an independent value.',
    ),
    t(
      'scan yeni kopyanın sahipliğini alır. Özgün pass hâlâ beş bayt. Kopyalama ek iş yapar. Burada yalnızca uzunluk gerektiğinden okumak yeterli.',
      'scan takes ownership of the copy. The original pass still has five bytes. Cloning adds work. A read borrow suffices when all we want is the length.',
    ),
  ]
  return (
    <section className="lab-block">
      <div>
        <h2>{t('Bilet kimde kaldı?', 'Who kept the ticket?')}</h2>
        <p>
          {t(
            'Önce devretmeyi seç. Kontrolden sonra pass metnini yeniden okumak mümkün mü? Şimdi dört çağrıyı karşılaştır.',
            'Start with Move. Can you read the string pass again after inspection? Compare the four calls.',
          )}
        </p>
        <div className="access">
          <Choices
            title={t('Erişim biçimi', 'Access mode')}
            items={[t('Oku', 'Read'), t('Değiştir', 'Mutate'), t('Devret', 'Move'), t('Kopyala', 'Clone')]}
            index={index}
            choose={select}
          />
        </div>
        <dl className="trace">
          <div>
            <dt>{t('Önce', 'Before')}</dt>
            <dd>
              <code>pass = "09:00"</code>
            </dd>
          </div>
          <div>
            <dt>{t('Çağrı', 'Call')}</dt>
            <dd>
              <code>{program.call}</code>
            </dd>
          </div>
          <div>
            <dt>{t('Sonra', 'After')}</dt>
            <dd>
              {action === 'move' ? (
                t('pass okunamaz', 'pass unavailable')
              ) : (
                <code>pass = "{action === 'mut' ? 'used' : '09:00'}"</code>
              )}
            </dd>
          </div>
        </dl>
      </div>
      <ProgramView
        t={t}
        program={program}
        focus={['fn scan', 'let size', action === 'move' ? 'pass.len' : 'ticket =']}
      >
        <p>{explanations[index]}</p>
      </ProgramView>
    </section>
  )
}

function Effects({ t }: Translation) {
  const [time, change] = useState(0)
  const [index, select] = useState(0)
  const minute = time === 0 ? 29 : 30
  const missing = wiring[index]
  const program = service(minute, missing)
  return (
    <section className="lab-block">
      <div>
        <h2>{t('Beklemeden dene', 'Test without waiting')}</h2>
        <p>
          {t(
            'Fixed, geçen süreyi sabit bir sayı olarak verir. Saati değiştir, ardından needs veya provide bağlantılarından birini kaldır.',
            'Fixed supplies a constant number of elapsed minutes. Change the clock, then remove either needs or provide.',
          )}
        </p>
        <h3>{t('Sabit saat', 'Fixed clock')}</h3>
        <Choices
          title={t('Sabit saat', 'Fixed clock')}
          items={['09:29', '09:30']}
          index={time}
          choose={change}
        />
        <h3>{t('Hizmet bağlantısı', 'Service wiring')}</h3>
        <Choices
          title={t('Hizmet bağlantısı', 'Service wiring')}
          items={[t('Tam', 'Both'), t('needs yok', 'No needs'), t('provide yok', 'No provide')]}
          index={index}
          choose={select}
        />
        <p className="note">
          {t(
            'Minutes geçen dakikayı sorar. Fixed bu soruya yanıt verir. Test, bilgisayarının saatini okumaz.',
            'Minutes asks how many minutes have passed. Fixed answers. The test never reads your computer clock.',
          )}
        </p>
      </div>
      <ProgramView
        t={t}
        program={program}
        focus={['fn valid', 'Minutes.elapsed', 'provide', 'assert valid', 'u64 { ']}
      >
        <p>
          {missing === 'needs'
            ? t(
                'valid, Minutes.elapsed() çağırıyor ama hizmeti imzasında istemedi. needs { Minutes } ekleyerek bağımlılığı bildir.',
                'valid calls Minutes.elapsed() without declaring the service. Restore needs { Minutes } in its signature.',
              )
            : missing === 'provide'
              ? t(
                  'valid, Minutes istedi ama test bir katman seçmedi. provide { Fixed } ile saati bağla.',
                  'valid requests Minutes, but the test supplied no layer. Connect the clock with provide { Fixed }.',
                )
              : t(
                  `Fixed, ${minute} dakika döndürür. valid() sonucu ${minute < 30}. Aynı işlevi bir dakika beklemeden iki farklı anda sınayabilirsin.`,
                  `Fixed returns ${minute} minutes. valid() returns ${minute < 30}. The same function can be tested at two times without a minute’s wait.`,
                )}
        </p>
      </ProgramView>
    </section>
  )
}

function Tests({ t }: Translation) {
  const [selected, choose] = useState([true, false, true])
  const [op, set] = useState<Operator>('<=')
  const program = transfer(
    boundaries.filter((_, i) => selected[i]),
    op,
  )
  const complete = selected[1] && op === '<'
  return (
    <section className="lab-block">
      <div>
        <h2>{t('İki deneme yeter mi?', 'Are two checks enough?')}</h2>
        <p>
          {t(
            'Hatalı kural ilk iki denetimden geçiyor. Önce eksik dakikayı ekle, ardından kuralı düzelt. En az bir dakika seçili kalmalı.',
            'A faulty rule passes both initial checks. Add the missing minute, then fix the rule. Keep at least one minute selected.',
          )}
        </p>
        <fieldset className="minutes">
          <legend>{t('Sınanacak dakikalar', 'Minutes to check')}</legend>
          {boundaries.map((minute, i) => (
            <label key={minute}>
              <input
                type="checkbox"
                checked={selected[i]}
                disabled={selected[i] && program.rows.length === 1}
                onChange={() => choose(selected.map((v, j) => (i === j ? !v : v)))}
              />
              {minute}
            </label>
          ))}
        </fieldset>
        <OperatorChoice t={t} op={op} set={set} />
        <button
          className="outline"
          onClick={() => {
            choose([true, false, true])
            set('<=')
          }}
        >
          <RotateCcw />
          {t('Sıfırla', 'Reset')}
        </button>
      </div>
      <ProgramView t={t} program={program} focus={['minutes ' + op, 'valid(30)']}>
        <p>
          {program.verdict === 'failed'
            ? t(
                '30’da beklenen false, elde edilen true. Sınır hatasını buldun. Şimdi < seç.',
                'At 30 we expected false and got true. You found the bug. Now choose <.',
              )
            : complete
              ? t(
                  'Sınır kuralı doğru ve 30. dakika artık testte. <= işaretine dönersen bu denetim hatayı yakalayacak.',
                  'The rule is correct and the test includes minute 30. Switching back to <= will trigger this check.',
                )
              : t(
                  'Seçili örnekler geçti. Yine de < ve <= ayrımını göremiyoruz. Teste 30’u da ekle.',
                  'The selected examples pass, but they cannot distinguish < from <=. Add 30 to the test.',
                )}
        </p>
        <table>
          <caption>{t('Her dakika için karşılaştırma', 'Comparison for each selected minute')}</caption>
          <thead>
            <tr>
              <th>{t('Saat', 'Time')}</th>
              <th>{t('Beklenen', 'Expected')}</th>
              <th>{t('İşlev', 'Actual')}</th>
              <th>{t('Eşleşti', 'Match')}</th>
            </tr>
          </thead>
          <tbody>
            {program.rows.map((row) => (
              <tr key={row.minute}>
                <th scope="row">{clock(row.minute)}</th>
                <td>{String(row.expected)}</td>
                <td>{String(row.actual)}</td>
                <td>
                  {row.matches ? (
                    <Check aria-label={t('Evet', 'Yes')} role="img" />
                  ) : (
                    <X aria-label={t('Hayır', 'No')} role="img" />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ProgramView>
    </section>
  )
}

const experiments: Record<string, React.ComponentType<Translation>> = {
  minutes: Minutes,
  ownership: Ownership,
  effects: Effects,
  tests: Tests,
}
function Experiment({ page, t }: LabProps) {
  const Current = experiments[page]
  return (
    <>
      <Current t={t} />
      <Instructions t={t} />
    </>
  )
}

start('bld', lesson, Experiment)
