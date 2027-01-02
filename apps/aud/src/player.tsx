import { useState, useRef, useEffect, useLayoutEffect, memo, type ReactNode } from 'react'
import { Play, Pause, Square, RotateCcw } from 'lucide-react'
import type { Clip } from './pump'
import { seconds, wave, readWave } from './audio'
import { spectrogram } from './spectrum'
import { useLanguage } from './locale'

type Phase = 'idle' | 'playing' | 'paused' | 'ended' | 'failed'
type Position = { clip?: Clip; phase: Phase; time: number }

export function useTransport() {
  const [state, set] = useState<Position>({ phase: 'idle', time: 0 })
  const ref = useRef<HTMLAudioElement>(null)
  const current = useRef('')
  const frame = useRef(0)
  function clear() {
    cancelAnimationFrame(frame.current)
    const el = ref.current
    if (el) {
      el.onended = null
      el.onerror = null
      el.onpause = null
      el.pause()
      el.removeAttribute('src')
    }
    if (current.current) URL.revokeObjectURL(current.current)
    current.current = ''
  }
  useLayoutEffect(
    () => () => {
      clear()
    },
    [],
  )
  function stop() {
    clear()
    set({ phase: 'idle', time: 0 })
  }
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) ref.current?.pause()
    }
    document.addEventListener('visibilitychange', hidden)
    return () => document.removeEventListener('visibilitychange', hidden)
  }, [])
  function play(clip: Clip, from = 0, delay = 0) {
    clear()
    const el = ref.current!
    const url = URL.createObjectURL(new Blob([wave(clip, delay)], { type: 'audio/wav' }))
    current.current = url
    el.src = url
    el.volume = 0.78
    const fail = () => {
      if (current.current !== url) return
      clear()
      set({ clip, phase: 'failed', time: 0 })
    }
    let last = -1
    const update = () => {
      if (current.current !== url || el.paused) return
      if (Math.abs(el.currentTime - last) >= 1 / 30) {
        last = el.currentTime
        set({ clip, phase: 'playing', time: last })
      }
      frame.current = requestAnimationFrame(update)
    }
    el.onerror = fail
    el.onended = () => set({ clip, phase: 'ended', time: seconds(clip) + delay })
    el.onpause = () => {
      cancelAnimationFrame(frame.current)
      if (el.paused && !el.ended) set({ clip, phase: 'paused', time: el.currentTime })
    }
    set({ clip, phase: 'playing', time: from })
    if (from > 0) el.currentTime = from
    el.play().then(update, fail)
  }
  function seek(clip: Clip, time: number) {
    if (state.clip === clip && state.phase === 'playing') ref.current!.currentTime = time
    else {
      clear()
      set({ clip, phase: 'paused', time })
    }
  }
  return {
    ...state,
    play,
    stop,
    seek,
    pause: () => ref.current?.pause(),
    element: <audio ref={ref} preload="none" aria-hidden="true" />,
  }
}

export type Deck = ReturnType<typeof useTransport>
export function useRecording(name: string) {
  const [attempt, retry] = useState(0)
  const [saved, save] = useState<{ name: string; clip?: Clip }>()
  useEffect(() => {
    const control = new AbortController()
    const url = import.meta.env.BASE_URL + 'audio/' + name + '.wav'
    fetch(url, { signal: control.signal })
      .then(async (res) => {
        if (!res.ok) throw Error('audio')
        return readWave(await res.arrayBuffer())
      })
      .then((clip) => {
        if (!control.signal.aborted) save({ name, clip })
      })
      .catch(() => {
        if (!control.signal.aborted) save({ name })
      })
    return () => control.abort()
  }, [name, attempt])
  const { t } = useLanguage()
  const recording = saved?.name === name ? saved.clip : undefined
  const loading = saved?.name !== name
  const pending = loading ? (
    <p role="status">{t('Ses yükleniyor…', 'Loading audio…')}</p>
  ) : (
    <div role="alert">
      {t('Ses yüklenemedi. Metinle devam edebilirsin.', 'Audio unavailable. You can continue with the text.')}{' '}
      <button
        onClick={() => {
          save(undefined)
          retry((x) => x + 1)
        }}
      >
        {t('Tekrar dene', 'Retry')}
      </button>
    </div>
  )
  return { recording, pending }
}

const Trace = memo(function Trace({
  samples,
  kind,
}: {
  samples: Float32Array
  kind: 'wave' | 'vibration' | 'fft'
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { t } = useLanguage()
  useLayoutEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    if (kind === 'fft') {
      const pixels = spectrogram(samples)
      canvas.width = pixels.width
      canvas.height = pixels.height
      ctx.putImageData(pixels, 0, 0)
      return
    }
    const draw = () => {
      const ratio = Math.min(devicePixelRatio, 2)
      const w = (canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio)))
      const h = (canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio)))
      const step = samples.length / w
      ctx.fillStyle = kind === 'wave' ? '#cbff39' : '#4cecd8'
      for (let x = 0; x < w; x++) {
        let min = 1,
          max = -1
        for (let i = Math.floor(x * step); i < Math.floor((x + 1) * step); i++) {
          min = Math.min(min, samples[i])
          max = Math.max(max, samples[i])
        }
        ctx.fillRect(x, ((1 - max) * h) / 2, 1, Math.max(1, ((max - min) * h) / 2))
      }
    }
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    draw()
    return () => observer.disconnect()
  }, [samples, kind])
  const labels = kind === 'fft' ? ['2000', '1000', '0'] : ['1', '0', '−1']
  return (
    <div className={'trace ' + kind}>
      <span className="ticks" aria-hidden="true">
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </span>
      <canvas
        ref={ref}
        role="img"
        aria-label={
          kind === 'fft'
            ? t('Ses spektrogramı, 0–2000 Hz', 'Sound spectrogram, 0–2,000 Hz')
            : kind === 'wave'
              ? t('Ses dalga biçimi', 'Audio waveform')
              : t('Bağıl titreşim', 'Relative vibration')
        }
      />
    </div>
  )
})

function clock(value: number) {
  const n = Math.floor(value * 100)
  return '00:' + String(Math.floor(n / 100)).padStart(2, '0') + '.' + String(n % 100).padStart(2, '0')
}

export function Scope({
  clip,
  deck,
  detail = false,
  extra,
  position,
  resumePair,
}: {
  clip: Clip
  deck: Deck
  detail?: boolean
  extra?: ReactNode
  position?: number
  resumePair?: () => void
}) {
  const { t, number } = useLanguage()
  const end = seconds(clip)
  const time = position ?? (deck.clip === clip ? deck.time : 0)
  const playing = (position !== undefined || deck.clip === clip) && deck.phase === 'playing'
  function move(x: number) {
    if (position !== undefined && playing) deck.play(clip, x)
    else deck.seek(clip, x)
  }
  return (
    <>
      <div className={'plot' + (detail ? ' detail' : '')}>
        <Trace samples={clip.audio} kind="wave" />
        {detail && clip.vibration && (
          <>
            <Trace samples={clip.audio} kind="fft" />
            <Trace samples={clip.vibration} kind="vibration" />
          </>
        )}
        <div
          aria-hidden="true"
          className="cursor"
          style={{ left: Math.min(100, (100 * time) / end) + '%' }}
        />
        <input
          className="scrub"
          aria-label={t('Kayıtta konum', 'Recording position')}
          aria-valuetext={number(time) + ' s'}
          type="range"
          min={0}
          max={end}
          value={Math.min(time, end)}
          step="0.01"
          onChange={(e) => move(+e.target.value)}
        />
        <div className="axis" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i}>
              {number((end * i) / 8, 1)}
              {i === 8 ? ' s' : ''}
            </span>
          ))}
        </div>
      </div>
      <div className="transport">
        <button
          className="primary play"
          onClick={() =>
            playing
              ? deck.pause()
              : resumePair && deck.phase === 'paused'
                ? resumePair()
                : deck.play(clip, time >= end ? 0 : time)
          }
        >
          {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          {playing ? t('Duraklat', 'Pause') : t('Dinle', 'Play')}
        </button>
        <button className="square" aria-label={t('Durdur', 'Stop')} onClick={deck.stop}>
          <Square fill="currentColor" size={16} />
        </button>
        <button className="square" aria-label={t('Baştan dinle', 'Replay')} onClick={() => deck.play(clip)}>
          <RotateCcw />
        </button>
        <span className="timer">
          {clock(time)} / {clock(end)}
        </span>
        {extra}
      </div>
      {deck.phase === 'failed' && (
        <p role="alert">
          {t(
            'Ses çalınamadı. Tarayıcının ses ayarlarını kontrol edip yeniden dene.',
            'Playback failed. Check the browser’s audio settings and try again.',
          )}
        </p>
      )}
    </>
  )
}

export function Toggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly (readonly [T, string])[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div className="toggle" role="group" aria-label={label}>
      {options.map(([id, title]) => (
        <button key={id} aria-pressed={value === id} onClick={() => onChange(id)}>
          {title}
        </button>
      ))}
    </div>
  )
}
