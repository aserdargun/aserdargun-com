import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Check, Pause, Play, RotateCcw, X } from 'lucide-react'
import { Next, Notebook, type T } from '@aserdargun/lab-ui'
import { agents, ids, mazes, limit, runs, score, type Id } from './model'

export function names(t: T): Record<Id, string> {
  return {
    A: t('Temel', 'Basic'),
    B: t('Pusula', 'Compass'),
    C: t('İz', 'Trail'),
    D: t('Pusula ve iz', 'Compass and trail'),
    E: t('İz ve geri dönüş', 'Trail and return'),
    F: t('Üç araç', 'All three tools'),
  }
}

function Diagram({
  maze,
  id,
  step,
  run,
  t,
}: {
  maze: string[]
  id: Id
  step: number
  run: ReturnType<typeof runs>[number]
  t: T
}) {
  const { path, returns, goal } = run
  const width = maze[0].length
  const x = (i: number) => 24 + (i % width) * 48
  const y = (i: number) => 24 + Math.floor(i / width) * 48
  const p = path[step]
  const previous = path[step - 1] ?? p
  const angle = (Math.atan2(y(p) - y(previous), x(p) - x(previous)) * 180) / Math.PI
  const fill = agents[id].compass ? '#006450' : '#c65419'
  const description =
    t('Robotun satırı ve sütunu', 'Rover row and column') +
    ' · ' +
    (Math.floor(p / width) + 1) +
    ', ' +
    ((p % width) + 1) +
    '. ' +
    t('Hedef', 'Goal') +
    ' · ' +
    (Math.floor(goal / width) + 1) +
    ', ' +
    ((goal % width) + 1)
  return (
    <svg
      className="maze"
      viewBox={'0 0 ' + width * 48 + ' ' + maze.length * 48}
      role="img"
      aria-label={description}
    >
      <defs>
        <pattern id="tiles" width="48" height="48" patternUnits="userSpaceOnUse">
          <rect width="48" height="48" fill="#fffaf0" />
          <path d="M0 48V0h48" stroke="#e7dccb" fill="none" />
          <circle cx="24" cy="24" r="1.6" fill="#beae96" />
        </pattern>
        <pattern id="wood" width="120" height="48" patternUnits="userSpaceOnUse">
          <rect width="120" height="48" fill="#e8bb83" />
          <path
            d="M0 10 Q30 14 60 9T120 10 M0 20 Q22 19 44 21T120 20 M0 34C25 29 71 40 120 34"
            stroke="#dba86d"
            strokeWidth="1.3"
            fill="none"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#tiles)" />
      {Array.from(
        maze.join(''),
        (cell, i) =>
          cell === '#' && (
            <g key={i} transform={'translate(' + x(i) + ' ' + y(i) + ')'}>
              <rect x="-24" y="-24" width="48" height="48" fill="#9f693b" />
              <rect x="-24" y="-24" width="48" height="44" fill="url(#wood)" />
              <path d="M-24 -23H24" stroke="#ffdda6" strokeWidth="2" />
            </g>
          ),
      )}
      {path.slice(1, step + 1).map((pos, i) => (
        <line
          key={i}
          x1={x(path[i])}
          y1={y(path[i])}
          x2={x(pos)}
          y2={y(pos)}
          stroke={returns.includes(i + 1) ? '#fff' : '#00715b'}
          strokeLinecap="round"
          strokeWidth={returns.includes(i + 1) ? 2.5 : 7}
          strokeDasharray={returns.includes(i + 1) ? '4 6' : undefined}
        />
      ))}
      <circle cx={x(path[0])} cy={y(path[0])} r="7" stroke="#005849" strokeWidth="3" fill="white" />
      {p !== goal && (
        <g transform={'translate(' + x(goal) + ' ' + y(goal) + ')'}>
          <ellipse cy="15" rx="11" ry="3" fill="#debc83" />
          <path d="M-5 15V-16" stroke="#49341d" strokeWidth="3" strokeLinecap="round" />
          <path d="M-4 -15L16 -7 -4 1Z" fill="#005849" />
        </g>
      )}
      <g transform={'translate(' + x(p) + ' ' + y(p) + ') rotate(' + angle + ')'}>
        <rect x="-15" y="-12" width="33" height="26" rx="6" fill="#503f2e" opacity=".25" />
        {[-10, 10].map((u) =>
          [-12, 12].map((v) => (
            <rect key={u + ',' + v} x={u - 6} y={v - 5} width="12" height="10" rx="3" fill="#262822" />
          )),
        )}
        <rect x="-17" y="-11" width="34" height="22" fill={fill} stroke="#392c1c" strokeWidth="1.5" rx="5" />
        <path d="M-10 -5v10M-6 -5v10M-2 -5v10" stroke="#ffdda6" strokeWidth="1.6" />
        <path d="M4 -5 10 0 4 5" stroke="white" fill="none" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M16 -7v3m0 8v3" stroke="#ffd761" strokeLinecap="round" strokeWidth="3" />
      </g>
    </svg>
  )
}

function Replay({ index, id, t }: { index: number; id: Id; t: T }) {
  const run = runs(id)[index]
  const end = run.path.length - 1
  const [step, seek] = useState(end)
  const [playing, play] = useState(false)
  useEffect(() => {
    if (!playing) return
    if (step >= end) {
      play(false)
      return
    }
    const timer = window.setTimeout(() => seek(step + 1), 280)
    return () => window.clearTimeout(timer)
  }, [step, playing, end])
  function move(n: number) {
    play(false)
    seek(n)
  }
  const label =
    step === end
      ? run.solved
        ? t('Bayrağa ulaştı', 'Flag reached')
        : step === limit
          ? t('Adım hakkı bitti', 'Out of moves')
          : t('Çıkmazda kaldı', 'Dead end')
      : run.returns.includes(step)
        ? t('Geri dönüyor', 'Backtracking')
        : t('Yolda', 'On the move')
  return (
    <>
      <Diagram id={id} maze={mazes[index]} run={run} step={step} t={t} />
      <div className="scrub">
        <button
          type="button"
          className="outline"
          onClick={() => {
            if (step === end) seek(0)
            play(!playing)
          }}
          aria-label={playing ? t('Durdur', 'Pause') : t('Rotayı oynat', 'Play route')}
        >
          {playing ? <Pause /> : step === end ? <RotateCcw /> : <Play />}
        </button>
        <button
          disabled={step === 0}
          onClick={() => move(step - 1)}
          aria-label={t('Önceki adım', 'Previous step')}
        >
          <ChevronLeft />
        </button>
        <input
          type="range"
          value={step}
          min={0}
          max={end}
          aria-label={t('Rota adımı', 'Route step')}
          onChange={(event) => move(Number(event.target.value))}
        />
        <button
          disabled={step === end}
          onClick={() => move(step + 1)}
          aria-label={t('Sonraki adım', 'Next step')}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="readout">
        <strong role="status" aria-atomic="true">
          {label}
        </strong>
        <span>
          {t('Adım', 'Step')} {step} / {limit}
        </span>
      </div>
      <p className="note">
        {step !== end
          ? t(
              'Beyaz kesik çizgiler geri dönüşü gösterir.',
              'White dashes mark steps taken back along the route.',
            )
          : run.solved
            ? run.returns.length
              ? t(
                  'Robot ' + run.returns.length + ' adım geri döndü. Aynı yolu C ile dene.',
                  'The rover retraced ' + run.returns.length + ' steps. Try this maze with C.',
                )
              : t(
                  'Geri dönmesine gerek kalmadı. Beşinci labirentte ne değişiyor?',
                  'No backtracking needed. What changes in maze five?',
                )
            : step === limit
              ? t(
                  'Geri dönüş zaman aldı. Pusula da ekleyerek F’yi dene.',
                  'Retracing the trail cost time. Try F with a compass as well.',
                )
              : t(
                  'Bu sürüm geri dönemiyor. E’yi seç ve robotun hangi kavşağa geri döndüğünü izle.',
                  'This version cannot backtrack. Select E and watch which fork it returns to.',
                )}
      </p>
    </>
  )
}

export function Maze({ t, id, choose }: { t: T; id: Id; choose: (id: Id) => void }) {
  const [index, setIndex] = useState(4)
  const versions = names(t)
  return (
    <>
      <section className="lab-block">
        <div>
          <h2>{t('Çıkmazdan nasıl döner?', 'How can it get out?')}</h2>
          <p>
            {t(
              'Aynı labirentte önce C’yi, sonra E’yi dene. İkisi de yolu kaydediyor. E bir çıkmazda geri dönebiliyor. Her labirent için 28 adımın var.',
              'Try C and then E in the same maze. Both record a trail. E can also retrace it at a dead end. Each maze allows 28 moves.',
            )}
          </p>
          <div role="group" className="versions" aria-label={t('Robot sürümü', 'Rover version')}>
            {ids.map((key) => (
              <button key={key} aria-pressed={id === key} onClick={() => choose(key)}>
                <b>{key}</b>
                <span>{versions[key]}</span>
              </button>
            ))}
          </div>
          <p className="readout">
            <span>{t('Çözülen labirent', 'Mazes solved')}</span>
            <strong>
              {score(id)} / {mazes.length}
            </strong>
          </p>
          <div className="buttons">
            <Next to="archive">{t('Bir sürüm türet', 'Build a version')}</Next>
          </div>
        </div>
        <div className="board">
          <h3>
            {t('Labirent', 'Maze')} {index + 1} · {id} · {versions[id]}
          </h3>
          <div className="cases" role="group" aria-label={t('Labirent seç', 'Choose a maze')}>
            {runs(id).map(({ solved }, i) => (
              <button
                key={i}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
                aria-label={
                  t('Labirent ', 'Maze ') +
                  (i + 1) +
                  ' · ' +
                  (solved ? t('çözüldü', 'solved') : t('çözülmedi', 'unsolved'))
                }
              >
                {i + 1}
                {solved ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
              </button>
            ))}
          </div>
          <Replay key={index + id} index={index} id={id} t={t} />
        </div>
      </section>
      <Notebook
        title={t(
          'Robot ne görüyor? Puan nasıl hesaplanıyor?',
          'What can the rover see? How is the score computed?',
        )}
      >
        <p>
          {t(
            'Her kare bir adım. Robot açık komşuları sağ, yukarı, aşağı, sol sırasıyla dener ve hemen önceki kareye dönmez. Pusula varsa yatay ve dikey uzaklıkların toplamına göre bayrağa en yakın komşuyu seçer. Eşitlikte eski sıra geçerli. Pusula duvarların arkasını göremez.',
            'Each move covers one square. The rover tries open neighbours in order of right, up, down, left, excluding the previous square. A compass prefers the smallest sum of horizontal and vertical distances to the flag. Ties keep the original order. The compass cannot see through walls.',
          )}
        </p>
        <p>
          {t(
            'İz tutan robot gittiği kareleri yeni bir yol olarak seçmez. Geri izleme açıksa seçenekleri tükenince yol boyunca geriye gider. Kesik çizgi bu adımları gösterir. Her labirentte kayıt sıfırlanır. Süre dolmadan veya son adımda bayrağa ulaşmak bir puan kazandırır.',
            'A rover with a trail avoids revisiting squares as new choices. With backtracking it retraces the route when it runs out of choices. Dashes mark those moves. Memory resets for every maze. Reaching the flag on or before the last step earns one point.',
          )}
        </p>
        <p>
          {t(
            'Bu benzetmede robotun sürümü kodlama ajanına, araçları ise dosya okuma ve düzenleme gibi becerilere karşılık gelir. Araştırmada ajan duvarlar arasında gezinmez, yazılım görevleri çözer.',
            'The rover stands for a coding agent and the tools represent abilities like reading and editing files. The study uses software tasks in place of mazes.',
          )}
        </p>
      </Notebook>
    </>
  )
}
