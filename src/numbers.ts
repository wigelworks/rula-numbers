/**
 * The numbers 1–10: how they are written, said and coloured, and the rules of both games. No React here, so the
 * rules are tested on their own (numbers.test.ts).
 */

export const MAX = 10

/** Hebrew counting form (feminine, as children count), with niqqud for the screen. */
export const NAMES = ['', 'אַחַת', 'שְׁתַּיִם', 'שָׁלוֹשׁ', 'אַרְבַּע', 'חָמֵשׁ', 'שֵׁשׁ', 'שֶׁבַע', 'שְׁמוֹנֶה', 'תֵּשַׁע', 'עֶשֶׂר']

/** The same words spelled for the speech voice, which reads full spelling better than niqqud. */
export const SPOKEN = ['', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר']

/**
 * One colour per number, so a number can also be known by its colour. Kids edition colours and two-colour mixes
 * only (editions/kids-v1/kids.json in the design suite, mixing rule in brand/ui.md); each mix is written beside it.
 */
export const COLOURS = [
  '',
  '#FF7A1A', // 1 tangerine
  '#00C2B8', // 2 turquoise
  '#FFD31A', // 3 sunshine
  '#8BDB2E', // 4 lime
  '#FF5FA2', // 5 bubblegum
  '#3DB8FF', // 6 sky
  '#BA553B', // 7 tangerine + 35% grape
  '#177B9E', // 8 turquoise + 40% grape
  '#6B8A4C', // 9 lime + 40% grape
  '#3A1078', // 10 grape
]

// ---------- Build: blocks that join ----------

export interface Stack {
  id: number
  n: number
  /** Centre of the stack along the floor, in px from the play area's left edge. */
  x: number
}

export type Drop =
  | { kind: 'join'; into: number; n: number }
  | { kind: 'too-many'; into: number }
  | { kind: 'move'; x: number }
  | { kind: 'away' }

/**
 * Where a stack dropped at `x` goes: onto another stack it overlaps (they join, up to 10), into the basket, or to
 * a free place on the floor.
 */
export function drop(stacks: Stack[], id: number, x: number, width: number, cube: number, overBasket: boolean): Drop {
  if (overBasket) return { kind: 'away' }
  const self = stacks.find((s) => s.id === id)
  if (!self) return { kind: 'away' }
  const target = stacks
    .filter((s) => s.id !== id && Math.abs(s.x - x) < cube * 1.1)
    .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]
  if (target) return self.n + target.n > MAX ? { kind: 'too-many', into: target.id } : { kind: 'join', into: target.id, n: self.n + target.n }
  return { kind: 'move', x: clamp(x, cube, width - cube) }
}

/** A free place on the floor for a new block, or null when the floor is full. */
export function freeSpot(stacks: Stack[], width: number, cube: number, from: 'start' | 'end'): number | null {
  const gap = cube * 1.6
  const places: number[] = []
  for (let x = cube; x <= width - cube; x += gap) places.push(x)
  if (from === 'end') places.reverse()
  return places.find((p) => stacks.every((s) => Math.abs(s.x - p) >= gap * 0.95)) ?? null
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

// ---------- Find: which digit is it? ----------

export interface Level {
  /** The biggest number asked for (3–10). */
  top: number
  streak: number
  misses: number
}

export const START: Level = { top: 3, streak: 0, misses: 0 }

/** Right first time this many times in a row adds the next number. */
export const UP = 2

/** Two right in a row adds the next number; two misses in a row take the last one away again. */
export function after(level: Level, right: boolean, firstTry: boolean): Level {
  if (right) {
    if (!firstTry) return { ...level, streak: 0, misses: 0 }
    const streak = level.streak + 1
    return streak >= UP && level.top < MAX ? { top: level.top + 1, streak: 0, misses: 0 } : { ...level, streak, misses: 0 }
  }
  const misses = level.misses + 1
  return misses >= 2 && level.top > 3 ? { top: level.top - 1, streak: 0, misses: 0 } : { ...level, streak: 0, misses }
}

/** A random number source; seeded when the page asks (?seed=…), so tests see the same rounds every time. */
export function random(seed?: number): () => number {
  if (seed === undefined) return Math.random
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return (s >>> 0) / 2 ** 32
  }
}

/**
 * Find has two ladders: "where is N?" (digit shapes) and, once she knows 1–10, "how many?" (count a group, tap the
 * digit). `count` is null until it opens: two more right first time with all ten numbers in play.
 */
export interface Progress {
  find: Level
  count: Level | null
}
export const FIRST: Progress = { find: START, count: null }

export type Kind = 'where' | 'count'

export function advance(p: Progress, kind: Kind, right: boolean, firstTry: boolean): Progress {
  if (kind === 'count' && p.count) return { ...p, count: after(p.count, right, firstTry) }
  const find = after(p.find, right, firstTry)
  const opens = !p.count && find.top === MAX && find.streak >= UP
  return { find: opens ? { ...find, streak: 0 } : find, count: opens ? START : p.count }
}

/** Reads saved progress, also the older shape (a bare Level). */
export function readProgress(raw: unknown): Progress {
  const ok = (l: unknown): l is Level => !!l && typeof (l as Level).top === 'number' && (l as Level).top >= 3 && (l as Level).top <= MAX
  const r = raw as Partial<Progress> | null
  if (r && ok(r.find)) return { find: { ...START, ...r.find }, count: ok(r.count) ? { ...START, ...r.count } : null }
  if (ok(raw)) return { find: { ...START, ...raw }, count: null }
  return FIRST
}

export interface Round {
  kind: Kind
  target: number
  choices: number[]
}

/** With counting open, a little more than half the rounds are "how many?". */
export function nextRound(p: Progress, last: number, rnd: () => number): Round {
  return p.count && rnd() < 0.6 ? countRound(p.count, last, rnd) : round(p.find, last, rnd)
}

/** "How many?": a group of up to `top`, and two other digits close to it (so it has to be counted, not guessed). */
export function countRound(level: Level, last: number, rnd: () => number): Round {
  const target = pickTarget(level, last, rnd)
  const near: number[] = []
  for (let n = Math.max(1, target - 3); n <= Math.min(MAX, target + 3); n++) if (n !== target) near.push(n)
  return { kind: 'count', target, choices: shuffle(pickChoices(target, near, rnd), rnd) }
}

/** Three digits around `n` for a quick "how many?" in Build: the answer and two neighbours. */
export function nearChoices(n: number, rnd: () => number): number[] {
  const near: number[] = []
  for (let k = Math.max(1, n - 2); k <= Math.min(MAX, n + 2); k++) if (k !== n) near.push(k)
  return shuffle(pickChoices(n, near, rnd), rnd)
}

function pickTarget(level: Level, last: number, rnd: () => number) {
  const pool: number[] = []
  for (let n = 1; n <= level.top; n++) if (n !== last) pool.push(...(n >= level.top - 1 ? [n, n] : [n]))
  return pool[Math.floor(rnd() * pool.length)]
}

function pickChoices(target: number, others: number[], rnd: () => number) {
  const pool = [...others]
  const choices = [target]
  while (choices.length < 3 && pool.length) choices.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0])
  return choices
}

function shuffle(a: number[], rnd: () => number) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * The next question: a number up to `top`, never the last one again, newest numbers a little more often, and two
 * other digits to pick from.
 */
export function round(level: Level, last: number, rnd: () => number): Round {
  const target = pickTarget(level, last, rnd)
  const others: number[] = []
  for (let n = 1; n <= level.top; n++) if (n !== target) others.push(n)
  return { kind: 'where', target, choices: shuffle(pickChoices(target, others, rnd), rnd) }
}
