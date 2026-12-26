/**
 * Records one line from the microphone and makes it a clean clip: the quiet before and after is cut, the loudness
 * evened out, mono WAV at 24 kHz (plays everywhere, about 50 KB a second). The microphone is closed after each line,
 * so the iPad goes back to playing through its speaker.
 */

export const canRecord = () =>
  typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && isSecureContext

export type Recording = { stop: () => Promise<Blob | null> }

/** Starts recording; `stop()` gives the cleaned clip, or null when nothing was heard. Stops by itself after `max` ms. */
export async function record(max = 10000): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  const rec = new MediaRecorder(stream)
  const parts: Blob[] = []
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data)
  const ended = new Promise<Blob>((done) => {
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      done(new Blob(parts, { type: rec.mimeType }))
    }
  })
  rec.start()
  const timer = setTimeout(() => rec.state === 'recording' && rec.stop(), max)
  return {
    stop: async () => {
      clearTimeout(timer)
      if (rec.state === 'recording') rec.stop()
      return clean(await ended)
    },
  }
}

const RATE = 24000

async function clean(raw: Blob): Promise<Blob | null> {
  if (!raw.size) return null
  const ctx = new AudioContext()
  let decoded: AudioBuffer
  try {
    decoded = await ctx.decodeAudioData(await raw.arrayBuffer())
  } finally {
    void ctx.close()
  }
  // Mono at 24 kHz.
  const length = Math.ceil(decoded.duration * RATE)
  if (!length) return null
  const off = new OfflineAudioContext(1, length, RATE)
  const src = off.createBufferSource()
  src.buffer = decoded
  src.connect(off.destination)
  src.start()
  const samples = (await off.startRendering()).getChannelData(0)
  const cut = trim(samples)
  return cut ? wav(cut) : null
}

/** Cuts the quiet at both ends (10 ms frames), keeping a little air; null when there is no speech at all. */
export function trim(s: Float32Array, rate = RATE): Float32Array | null {
  const frame = Math.round(rate / 100)
  const levels: number[] = []
  for (let i = 0; i < s.length; i += frame) {
    let sum = 0
    const end = Math.min(s.length, i + frame)
    for (let j = i; j < end; j++) sum += s[j] * s[j]
    levels.push(Math.sqrt(sum / (end - i)))
  }
  const loudest = Math.max(0, ...levels)
  if (loudest < 0.01) return null
  const gate = Math.max(0.006, loudest * 0.08)
  const first = levels.findIndex((l) => l > gate)
  const last = levels.length - 1 - [...levels].reverse().findIndex((l) => l > gate)
  const from = Math.max(0, (first - 8) * frame)
  const to = Math.min(s.length, (last + 18) * frame)
  const out = s.slice(from, to)
  // Even loudness: peak at 0.9, short fades so no click.
  let peak = 0
  for (const v of out) peak = Math.max(peak, Math.abs(v))
  const gain = peak > 0 ? 0.9 / peak : 1
  const fade = Math.min(out.length / 2, Math.round(rate * 0.02))
  for (let i = 0; i < out.length; i++) {
    const edge = Math.min(1, i / fade, (out.length - 1 - i) / fade)
    out[i] *= gain * edge
  }
  return out
}

export function wav(s: Float32Array, rate = RATE): Blob {
  const buf = new ArrayBuffer(44 + s.length * 2)
  const v = new DataView(buf)
  const text = (at: number, t: string) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  v.setUint32(4, 36 + s.length * 2, true)
  text(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true) // plain samples
  v.setUint16(22, 1, true) // one channel
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  text(36, 'data')
  v.setUint32(40, s.length * 2, true)
  s.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true))
  return new Blob([buf], { type: 'audio/wav' })
}
