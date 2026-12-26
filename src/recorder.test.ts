import { describe, expect, it } from 'vitest'
import { trim, wav } from './recorder'

const RATE = 24000
/** Quiet, then a 440 Hz tone, then quiet (seconds). */
function take(before: number, tone: number, after: number) {
  const s = new Float32Array(Math.round((before + tone + after) * RATE))
  for (let i = Math.round(before * RATE); i < Math.round((before + tone) * RATE); i++) s[i] = 0.3 * Math.sin((2 * Math.PI * 440 * i) / RATE)
  return s
}

describe('cleaning a recording', () => {
  it('cuts the quiet at both ends, keeping a little air', () => {
    const out = trim(take(1, 0.5, 1))!
    const seconds = out.length / RATE
    expect(seconds).toBeGreaterThan(0.5)
    expect(seconds).toBeLessThan(0.8)
  })
  it('evens the loudness to a 0.9 peak', () => {
    const out = trim(take(0.2, 0.5, 0.2))!
    expect(Math.max(...out.map(Math.abs))).toBeCloseTo(0.9, 1)
  })
  it('gives nothing for silence', () => {
    expect(trim(new Float32Array(RATE))).toBeNull()
  })
  it('writes a mono 16-bit WAV', async () => {
    const b = wav(new Float32Array(100))
    expect(b.size).toBe(244)
    const head = new Uint8Array(await b.arrayBuffer())
    expect(String.fromCharCode(...head.slice(0, 4))).toBe('RIFF')
  })
})
