import { useState, type ReactNode } from 'react'
import { Check, CircleX, Copy, Download, FileCode2, OctagonAlert } from 'lucide-react'
import { Notebook, type T } from '@aserdargun/lab-ui'
import { filename, type Program } from './model'

function highlight(source: string) {
  return source
    .split(
      /("[^"\n]*"|\b(?:namespace|fn|test|let|assert|move|mut|needs|provide|service|layer|u64|str|bool|true|false|\d+)\b)/g,
    )
    .map((token, i) => {
      if (i % 2 === 0) return token
      const cls = /^(?:u64|str|bool)$/.test(token)
        ? 'type'
        : /^("|true|false|\d)/.test(token)
          ? 'value'
          : 'keyword'
      return (
        <span key={i} className={cls}>
          {token}
        </span>
      )
    })
}

function Export({ t, source }: { t: T; source: string }) {
  const [state, set] = useState<'ready' | 'copied' | 'manual'>('ready')
  async function copy() {
    try {
      await navigator.clipboard.writeText(source)
      set('copied')
    } catch {
      set('manual')
    }
  }
  return (
    <>
      <div className="code-tools">
        <span>
          <FileCode2 aria-hidden="true" />
          {filename}
        </span>
        <button type="button" onClick={copy}>
          <Copy aria-hidden="true" />
          {state === 'copied' ? t('Kopyalandı', 'Copied') : t('Kodu kopyala', 'Copy')}
        </button>
        <a href={'data:text/plain;charset=utf-8,' + encodeURIComponent(source)} download={filename}>
          <Download aria-hidden="true" />
          {t('İndir', 'Download')}
        </a>
      </div>
      {state === 'manual' && (
        <p role="status">
          {t(
            'Pano erişimi kapalı. Kodu seçerek kopyalayabilir veya dosyayı indirebilirsin.',
            'Clipboard access is unavailable. Select the code to copy it, or download the file.',
          )}
        </p>
      )}
    </>
  )
}

export function ProgramView({
  t,
  program,
  children,
  focus,
}: {
  t: T
  program: Program
  children: ReactNode
  focus: string[]
}) {
  const { source, verdict } = program
  const passed = verdict === 'passed'
  const failed = verdict === 'failed'
  const Icon = passed ? Check : failed ? CircleX : OctagonAlert
  const status = passed
    ? t('Test geçti', 'Test passed')
    : failed
      ? t('Test başarısız', 'Test failed')
      : t('Derleyici reddetti', 'Compiler rejected')
  return (
    <div className="board">
      <div role="status" aria-atomic="true" className="explanation" data-verdict={verdict}>
        <strong>
          <Icon aria-hidden="true" />
          {status}
          {!passed && !failed && <code>{verdict}</code>}
        </strong>
        {children}
      </div>
      <div className="source">
        <Export t={t} source={source} key={source} />
        <pre aria-label={t('Blood kaynak kodu', 'Blood source code')}>
          <code>
            {source
              .trimEnd()
              .split('\n')
              .map((line, i) => (
                <span
                  key={i}
                  className={'line' + (focus.some((token) => line.includes(token)) ? ' active' : '')}
                >
                  {highlight(line)}
                  {'\n'}
                </span>
              ))}
          </code>
        </pre>
      </div>
    </div>
  )
}

export function Instructions({ t }: { t: T }) {
  return (
    <Notebook title={t('Bu kodu bilgisayarımda nasıl sınarım?', 'How do I run this test locally?')}>
      <p>
        {t(
          'Blood 0.0.30 kuruluysa boş bir dizinde aşağıdaki komutlarla tram paketini oluştur. İlk iki komutu yalnızca bir kez çalıştır.',
          'With Blood 0.0.30 installed, create the tram package in an empty directory. Run the first two commands only once.',
        )}
      </p>
      <pre>
        <code>blood new tram{'\n'}cd tram</code>
      </pre>
      <p>
        {t(
          'İndir düğmesiyle aldığın ticket_tests.blood dosyasını main.blood ile aynı dizine koy. Her denemede bu tek dosyayı yeni örnekle değiştir.',
          'Download ticket_tests.blood and place it next to main.blood. Replace that one file whenever you try another example.',
        )}
      </p>
      <pre>
        <code>blood test ticket_tests.blood</code>
      </pre>
      <p>
        {t(
          'passed testi geçtiğini, failed bir beklentinin tutmadığını, refused ise denetimin testi çalıştırmadan durdurduğunu gösterir. Dosyadaki namespace tram, örneği oluşturduğun pakete bağlar.',
          'Look for passed when the test succeeds, failed when an assertion fails, or refused when a check stops the test before it runs. The line namespace tram connects the file to your package.',
        )}
      </p>
      <a href="https://github.com/anomalyco/blood/releases/tag/v0.0.30" target="_blank" rel="noreferrer">
        {t('Blood 0.0.30 sürüm sayfasını aç', 'Open the Blood 0.0.30 release')}
      </a>
    </Notebook>
  )
}
