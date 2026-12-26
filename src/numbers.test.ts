import { describe, expect, it } from 'vitest'
import { advance, after, COLOURS, countRound, drop, FIRST, freeSpot, MAX, NAMES, nearChoices, nextRound, random, readProgress, round, SPOKEN, START, type Progress, type Stack } from './numbers'

describe('names and colours', () => {
  it('has one of each for 1–10', () => {
    for (const list of [NAMES, SPOKEN, COLOURS]) {
      expect(list).toHaveLength(11)
      expect(list.slice(1).every(Boolean)).toBe(true)
    }
    expect(new Set(COLOURS.slice(1)).size).toBe(10)
  })
})

describe('drop', () => {
  const stacks: Stack[] = [
    { id: 1, n: 1, x: 100 },
    { id: 2, n: 2, x: 300 },
    { id: 3, n: 9, x: 500 },
  ]
  it('joins onto the stack it covers', () => {
    expect(drop(stacks, 1, 290, 800, 50, false)).toEqual({ kind: 'join', into: 2, n: 3 })
  })
  it('stops at ten', () => {
    expect(drop(stacks, 2, 510, 800, 50, false)).toEqual({ kind: 'too-many', into: 3 })
    expect(drop(stacks, 1, 510, 800, 50, false)).toEqual({ kind: 'join', into: 3, n: 10 })
  })
  it('moves to empty floor, kept inside the play area', () => {
    expect(drop(stacks, 1, 700, 800, 50, false)).toEqual({ kind: 'move', x: 700 })
    expect(drop(stacks, 1, 790, 800, 50, false)).toEqual({ kind: 'move', x: 750 })
  })
  it('goes back into the basket', () => {
    expect(drop(stacks, 1, 300, 800, 50, true)).toEqual({ kind: 'away' })
  })
})

describe('freeSpot', () => {
  it('finds room, and says when the floor is full', () => {
    expect(freeSpot([], 400, 50, 'start')).toBe(50)
    const full: Stack[] = [50, 130, 210, 290].map((x, i) => ({ id: i, n: 1, x }))
    expect(freeSpot(full, 400, 50, 'start')).toBeNull()
  })
})

describe('levels', () => {
  it('adds a number after two right first time, never past ten', () => {
    let l = after(START, true, true)
    expect(l.top).toBe(3)
    l = after(l, true, true)
    expect(l.top).toBe(4)
    l = { top: 10, streak: 2, misses: 0 }
    expect(after(l, true, true).top).toBe(10)
  })
  it('takes one away after two misses, never below three', () => {
    let l = { top: 5, streak: 1, misses: 0 }
    l = after(l, false, true)
    l = after(l, false, true)
    expect(l.top).toBe(4)
    expect(after(after(START, false, true), false, true).top).toBe(3)
  })
  it('a right answer after a miss resets the streak', () => {
    expect(after({ top: 4, streak: 2, misses: 1 }, true, false)).toEqual({ top: 4, streak: 0, misses: 0 })
  })
})

describe('round', () => {
  it('asks within the level, with three different choices including the answer, and never repeats', () => {
    const rnd = random(7)
    let last = 0
    for (let i = 0; i < 200; i++) {
      const r = round({ top: 6, streak: 0, misses: 0 }, last, rnd)
      expect(r.target).toBeGreaterThanOrEqual(1)
      expect(r.target).toBeLessThanOrEqual(6)
      expect(r.target).not.toBe(last)
      expect(new Set(r.choices).size).toBe(3)
      expect(r.choices).toContain(r.target)
      last = r.target
    }
  })
  it('is the same for the same seed', () => {
    const a = random(3), b = random(3)
    expect(round(START, 0, a)).toEqual(round(START, 0, b))
  })
})

describe('how many?', () => {
  it('opens counting after two more right with all ten numbers in play', () => {
    let p: Progress = { find: { top: MAX, streak: 0, misses: 0 }, count: null }
    p = advance(p, 'where', true, true)
    expect(p.count).toBeNull()
    p = advance(p, 'where', true, true)
    expect(p.count).toEqual(START)
  })
  it('climbs the counting ladder on count rounds only', () => {
    let p: Progress = { find: { top: MAX, streak: 0, misses: 0 }, count: START }
    p = advance(advance(p, 'count', true, true), 'count', true, true)
    expect(p.count!.top).toBe(4)
    expect(p.find.top).toBe(MAX)
  })
  it('reads the older saved shape, and junk as a first visit', () => {
    expect(readProgress({ top: 7, streak: 1, misses: 0 })).toEqual({ find: { top: 7, streak: 1, misses: 0 }, count: null })
    expect(readProgress('x')).toEqual(FIRST)
    expect(readProgress({ find: { top: 10, streak: 0, misses: 0 }, count: { top: 5, streak: 0, misses: 0 } }).count!.top).toBe(5)
  })
  it('asks within the counting level, with near numbers as the other choices', () => {
    const rnd = random(7)
    for (let i = 0; i < 200; i++) {
      const r = countRound({ top: 6, streak: 0, misses: 0 }, 0, rnd)
      expect(r.kind).toBe('count')
      expect(r.target).toBeLessThanOrEqual(6)
      expect(new Set(r.choices).size).toBe(3)
      expect(r.choices).toContain(r.target)
      for (const c of r.choices) expect(Math.abs(c - r.target)).toBeLessThanOrEqual(3)
    }
  })
  it('mixes both kinds once counting is open, and only "where" before', () => {
    const rnd = random(3)
    const kinds = new Set(Array.from({ length: 50 }, () => nextRound({ find: { top: 10, streak: 0, misses: 0 }, count: START }, 0, rnd).kind))
    expect(kinds).toEqual(new Set(['where', 'count']))
    expect(nextRound(FIRST, 0, rnd).kind).toBe('where')
  })
  it('gives Build three digits around the answer', () => {
    const rnd = random(5)
    for (const n of [1, 2, 5, 10]) {
      const c = nearChoices(n, rnd)
      expect(c).toContain(n)
      expect(new Set(c).size).toBe(3)
      for (const k of c) expect(k >= 1 && k <= 10 && Math.abs(k - n) <= 2).toBe(true)
    }
  })
})
