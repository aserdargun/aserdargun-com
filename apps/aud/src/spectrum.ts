// 256 samples at 8 kHz = 32 ms. Adjacent frames advance 8 ms. A Hann
// window reduces leakage. Return one-sided magnitudes relative to full scale.
export const size = 256
const hann = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size))
const real = Float64Array.from({ length: size / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / size))
const imag = Float64Array.from({ length: size / 2 }, (_, i) => -Math.sin((2 * Math.PI * i) / size))
const reversed = Uint8Array.from({ length: size }, (_, i) => {
  let j = 0
  for (let b = 0; b < 8; b++) {
    j = (j << 1) | (i & 1)
    i >>= 1
  }
  return j
})

export function spectrum(samples: Float32Array, center: number) {
  const x = new Float64Array(size),
    y = new Float64Array(size)
  for (let i = 0; i < size; i++) x[reversed[i]] = (samples[center + i - size / 2] ?? 0) * hann[i]
  for (let half = 1; half < size; half *= 2) {
    for (let start = 0; start < size; start += 2 * half) {
      for (let k = 0; k < half; k++) {
        const a = start + k,
          b = a + half,
          w = (k * size) / (2 * half)
        const re = real[w] * x[b] - imag[w] * y[b]
        const im = real[w] * y[b] + imag[w] * x[b]
        x[b] = x[a] - re
        y[b] = y[a] - im
        x[a] += re
        y[a] += im
      }
    }
  }
  return Float32Array.from(
    { length: size / 2 + 1 },
    (_, i) => (Math.hypot(x[i], y[i]) * (i === 0 || i === size / 2 ? 2 : 4)) / size,
  )
}

const palette = [
  [10, 8, 31],
  [31, 12, 94],
  [84, 26, 156],
  [179, 50, 151],
  [248, 113, 53],
  [255, 231, 97],
  [255, 255, 190],
]
export function spectrogram(samples: Float32Array) {
  const width = Math.ceil(samples.length / 64)
  const img = new ImageData(width, 65) // 0 to 2 kHz, 31.25 Hz/bin
  for (let column = 0; column < width; column++) {
    const bins = spectrum(samples, 64 * column)
    for (let k = 0; k <= 64; k++) {
      const db = 20 * Math.log10(Math.max(1e-6, bins[k]))
      const f = Math.min(5.999, Math.max(0, (db + 64) / 8))
      const low = Math.floor(f)
      const pos = ((64 - k) * width + column) * 4
      for (let c = 0; c < 3; c++)
        img.data[pos + c] = palette[low][c] + (f - low) * (palette[low + 1][c] - palette[low][c])
      img.data[pos + 3] = 255
    }
  }
  return img
}
