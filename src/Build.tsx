import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Basket, Bubble, Digit, Tower } from './art'
import { Cat, type Mood } from './Cat'
import { drop, freeSpot, MAX, NAMES, nearChoices, random, SPOKEN, type Stack } from './numbers'
import { LINE, plus, thisIs } from './lines.ts'
import { hush, param, say, sayAll, sound } from './voice'

const seed = param('seed')
const rnd = random(seed === null ? undefined : Number(seed))

interface Drag {
  id: number
  startX: number
  startY: number
  dx: number
  dy: number
}

/**
 * What Rula's bubble shows: an equation, a digit, or a short line for a parent. Right after a join the equation asks
 * "how many?" (`ask`): three digits to tap, until she answers or does something else.
 */
type Ask = { id: number; choices: number[]; tried: number[] }
type Shown = { kind: 'sum'; a: number; b: number; n: number; ask?: Ask } | { kind: 'digit'; n: number } | { kind: 'text'; text: string }

/**
 * Build: blocks from the yarn basket join into bigger numbers. Tap the basket for a one; drag a stack onto another
 * and they join ("one and one more is two"); tap a stack and Rula counts it; drag it back into the basket to
 * put it away.
 */
export function Build() {
  const floor = useRef<HTMLDivElement>(null)
  const basket = useRef<HTMLButtonElement>(null)
  const nextId = useRef(1)
  const [size, setSize] = useState({ width: 600, height: 400 })
  const [stacks, setStacks] = useState<Stack[]>([])
  const [drag, setDrag] = useState<Drag | null>(null)
  const [lit, setLit] = useState<{ id: number; upto: number } | null>(null)
  const [fresh, setFresh] = useState<{ id: number; from: number } | null>(null)
  const [shake, setShake] = useState<number | null>(null)
  const [mood, setMood] = useState<Mood>('talk')
  const [shown, setShown] = useState<Shown>({ kind: 'text', text: 'בּוֹאִי נִבְנֶה! לוֹחֲצִים עַל סַל הַצֶּמֶר.' })

  // A cube's side: ten must fit under the digit sign, and at least six stacks across the floor.
  const cube = Math.max(24, Math.min(64, Math.floor((size.height - 96) / 10.6), Math.floor(size.width / 9.5)))

  useLayoutEffect(() => {
    const el = floor.current!
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Keep every stack on the floor when the screen turns.
  useEffect(() => {
    setStacks((all) => all.map((s) => ({ ...s, x: Math.min(Math.max(s.x, cube), size.width - cube) })))
  }, [size.width, cube])

  useEffect(() => {
    void say(LINE.buildStart).then(() => setMood('idle'))
    return hush
  }, [])

  const talk = async (lines: string[], step?: (i: number) => void) => {
    setMood('talk')
    const done = await sayAll(lines, step)
    if (done) setMood('idle')
    return done
  }

  const addOne = () => {
    hush()
    setLit(null)
    const x = freeSpot(stacks, size.width, cube, document.dir === 'rtl' ? 'end' : 'start')
    if (x === null) {
      sound.hmm()
      setShown({ kind: 'text', text: 'אֵין מָקוֹם! מְחַבְּרִים קֻבִּיּוֹת.' })
      setMood('wow')
      void say(LINE.noRoom).then(() => setMood('idle'))
      return
    }
    const id = nextId.current++
    setStacks((all) => [...all, { id, n: 1, x }])
    setFresh({ id, from: 0 })
    sound.pop()
    setShown({ kind: 'digit', n: 1 })
    void talk([SPOKEN[1]])
  }

  const count = (s: Stack) => {
    hush()
    setShown({ kind: 'digit', n: s.n })
    const lines = SPOKEN.slice(1, s.n + 1)
    if (s.n > 1) lines.push(thisIs(s.n))
    void talk(lines, (i) => {
      if (i < s.n) {
        setLit({ id: s.id, upto: i + 1 })
        sound.count(i + 1)
      } else setMood('happy')
    }).then((done) => {
      if (done) setLit(null)
    })
  }

  const join = (from: Stack, into: Stack) => {
    const n = from.n + into.n
    setStacks((all) => all.filter((s) => s.id !== from.id).map((s) => (s.id === into.id ? { ...s, n } : s)))
    setFresh({ id: into.id, from: into.n })
    sound.snap()
    // Read the way it is built: what was there, and what came to join it.
    setShown({ kind: 'sum', a: into.n, b: from.n, n, ask: { id: into.id, choices: nearChoices(n, rnd), tried: [] } })
    setMood('happy')
    void talk([plus(into.n, from.n), LINE.howManyCubes])
  }

  /** Her answer to "how many?": right, Rula cheers; not yet, they count the tower together. */
  const answer = (k: number) => {
    if (shown.kind !== 'sum' || !shown.ask) return
    hush()
    const { n, ask } = shown
    if (k === n) {
      sound.yes()
      setShown({ ...shown, ask: undefined })
      setMood('happy')
      void talk([LINE.right, thisIs(n)])
      return
    }
    sound.hmm()
    setShown({ ...shown, ask: { ...ask, tried: [...ask.tried, k] } })
    setMood('wow')
    const lines = [LINE.countTogether, ...SPOKEN.slice(1, n + 1), thisIs(n)]
    void talk(lines, (i) => {
      if (i >= 1 && i <= n) {
        setLit({ id: ask.id, upto: i })
        sound.count(i)
      }
    }).then((done) => {
      setLit(null)
      if (done) setShown((now) => (now.kind === 'sum' && now.ask ? { ...now, ask: undefined } : now))
    })
  }

  const onDown = (e: ReactPointerEvent, s: Stack) => {
    if (drag) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ id: s.id, startX: e.clientX, startY: e.clientY, dx: 0, dy: 0 })
  }
  const onMove = (e: ReactPointerEvent) => {
    if (!drag) return
    setDrag({ ...drag, dx: e.clientX - drag.startX, dy: e.clientY - drag.startY })
  }
  const onUp = (e: ReactPointerEvent, s: Stack) => {
    if (!drag || drag.id !== s.id) return
    const moved = Math.hypot(drag.dx, drag.dy)
    setDrag(null)
    if (moved < 12) return count(s)
    hush()
    setLit(null)
    const b = basket.current?.getBoundingClientRect()
    const over = !!b && e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom
    const where = drop(stacks, s.id, s.x + drag.dx, size.width, cube, over)
    if (where.kind === 'away') {
      setStacks((all) => all.filter((t) => t.id !== s.id))
      sound.pop()
      setShown({ kind: 'text', text: 'חָזְרוּ לַסַּל.' })
      void talk([LINE.backToBasket])
    } else if (where.kind === 'join') {
      join(s, stacks.find((t) => t.id === where.into)!)
    } else if (where.kind === 'too-many') {
      sound.hmm()
      setShake(where.into)
      setTimeout(() => setShake(null), 600)
      setShown({ kind: 'text', text: `עַד ${NAMES[MAX]}! זֶה יוֹתֵר מִדַּי.` })
      setMood('wow')
      void talk([LINE.tooMany])
    } else {
      setStacks((all) => all.map((t) => (t.id === s.id ? { ...t, x: where.x } : t)))
    }
  }

  const clear = () => {
    hush()
    setStacks([])
    setLit(null)
    setShown({ kind: 'text', text: 'מַתְחִילִים מֵחָדָשׁ!' })
    void talk([LINE.startAgain])
  }

  return (
    <div className="build">
      <aside className="build__side">
        <Bubble>
          {shown.kind === 'sum' ? (
            <span className="bubble__sum">
              <span className="sum" dir="ltr">
                <Digit n={shown.a} /> + <Digit n={shown.b} /> = {shown.ask ? <span className="sum__ask">?</span> : <Digit n={shown.n} />}
              </span>
              {shown.ask && (
                <span className="answers" role="group" aria-label="כַּמָּה קֻבִּיּוֹת?">
                  {shown.ask.choices.map((k) => (
                    <button
                      key={k}
                      type="button"
                      className={`answer${shown.ask!.tried.includes(k) ? ' answer--tried' : ''}`}
                      aria-label={`מִסְפָּר ${k}`}
                      onClick={() => answer(k)}
                    >
                      <Digit n={k} />
                    </button>
                  ))}
                </span>
              )}
            </span>
          ) : shown.kind === 'digit' ? (
            <span className="bubble__digit">
              <Digit n={shown.n} />
              <span className="bubble__name">{NAMES[shown.n]}</span>
            </span>
          ) : (
            <span className="bubble__text">{shown.text}</span>
          )}
        </Bubble>
        <Cat
          mood={mood}
          className="build__cat"
          onClick={() => {
            sound.purr()
            setMood('happy')
            setTimeout(() => setMood('idle'), 1200)
          }}
        />
        <button ref={basket} type="button" className="basket-button" aria-label="סַל הַצֶּמֶר: עוֹד קֻבִּיָּה" onClick={addOne}>
          <Basket />
        </button>
        <button type="button" className="ww-btn ww-btn--quiet build__clear" onClick={clear}>
          מַתְחִילִים מֵחָדָשׁ
        </button>
      </aside>
      <div ref={floor} className="build__floor" style={{ ['--cube' as string]: `${cube}px` }} aria-label="הָרִצְפָּה שֶׁל הַקֻּבִּיּוֹת">
        {stacks.map((s) => {
          const d = drag?.id === s.id ? drag : null
          return (
            <Tower
              key={s.id}
              n={s.n}
              lit={lit?.id === s.id ? lit.upto : 0}
              newFrom={fresh?.id === s.id ? fresh.from : s.n}
              lifted={!!d}
              shaking={shake === s.id}
              mystery={shown.kind === 'sum' && shown.ask?.id === s.id}
              style={{
                left: s.x - cube / 2,
                transform: d ? `translate(${d.dx}px, ${d.dy}px) scale(1.06)` : undefined,
                zIndex: d ? 5 : 1,
              }}
              onPointerDown={(e) => onDown(e, s)}
              onPointerMove={onMove}
              onPointerUp={(e) => onUp(e, s)}
              onPointerCancel={() => setDrag(null)}
            />
          )
        })}
        <div className="build__ground" />
      </div>
    </div>
  )
}
