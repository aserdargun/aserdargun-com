import type { Clip } from './pump'

// The lesson ships a fixed format. Read it without a device-specific decoder
// or an audio context, so the waveform and transcript also work before play.
export function readWave(file: ArrayBuffer): Clip {
  const v = new DataView(file)
  const tag = (start: number) => String.fromCharCode(...new Uint8Array(file, start, 4))
  if (
    file.byteLength <= 44 ||
    tag(0) !== 'RIFF' ||
    tag(8) !== 'WAVE' ||
    tag(12) !== 'fmt ' ||
    v.getUint16(20, true) !== 1 ||
    v.getUint16(22, true) !== 1 ||
    v.getUint16(34, true) !== 16 ||
    tag(36) !== 'data' ||
    v.getUint32(40, true) !== file.byteLength - 44 ||
    file.byteLength % 2 ||
    v.getUint32(24, true) !== 16000
  )
    throw Error('PCM')
  const audio = Float32Array.from(
    { length: (file.byteLength - 44) / 2 },
    (_, i) => v.getInt16(44 + 2 * i, true) / 32768,
  )
  return { audio, rate: 16000 }
}

// Mobile browsers require play() to follow the tap. Render simulated latency
// into the buffer rather than firing play() later from a timer.
export function wave({ rate, audio }: Clip, delay = 0) {
  const pad = Math.round(rate * delay)
  const size = (pad + audio.length) * 2
  const file = new ArrayBuffer(44 + size)
  const v = new DataView(file)
  function tag(start: number, value: string) {
    for (let i = 0; i < value.length; i++) v.setUint8(start + i, value.charCodeAt(i))
  }
  tag(0, 'RIFF')
  v.setUint32(4, 36 + size, true)
  tag(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  tag(36, 'data')
  v.setUint32(40, size, true)
  for (let i = 0; i < audio.length; i++) {
    const x = Math.max(-32768, Math.min(32767, Math.round(audio[i] * 32768)))
    v.setInt16(44 + (pad + i) * 2, x, true)
  }
  return file
}

export const seconds = (clip: Clip) => clip.audio.length / clip.rate

export function sequence(first: Clip, second: Clip): Clip {
  if (first.rate !== second.rate) throw Error('rate')
  const pause = Math.round(first.rate * 0.24)
  const audio = new Float32Array(first.audio.length + pause + second.audio.length)
  audio.set(first.audio)
  audio.set(second.audio, first.audio.length + pause)
  return { audio, rate: first.rate }
}
