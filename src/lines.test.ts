import { describe, expect, it } from 'vitest'
import { ALL_LINES, clipsFor, count, LINE, plus, SECTIONS, thisIs, where } from './lines.ts'

const recorded = new Set(ALL_LINES.map((l) => l.say))
const has = (t: string) => recorded.has(t)

describe('the recording sheet', () => {
  it('covers every line the game can say', () => {
    const said = [...Object.values(LINE)]
    for (let n = 1; n <= 10; n++) said.push(count(n), where(n), thisIs(n))
    for (let a = 1; a < 10; a++) for (let b = 1; a + b <= 10; b++) said.push(plus(a, b))
    for (const t of said) expect(clipsFor(t, has), t).not.toBeNull()
  })
  it('plays a join from its two pieces', () => {
    expect(clipsFor(plus(2, 3), has)).toEqual(['שתיים ועוד', 'שלוש'])
  })
  it('falls back to the device voice when a piece is missing', () => {
    expect(clipsFor(plus(2, 3), (t) => has(t) && t !== 'שלוש')).toBeNull()
  })
  it('has unique ids', () => {
    const ids = SECTIONS.flatMap((s) => s.lines.map((l) => l.id))
    expect(new Set(ids).size).toBe(ids.length)
  })
})
