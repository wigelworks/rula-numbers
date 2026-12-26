import { useEffect, useRef, useState } from 'react'
import { Bubble, Digit, Icon, Tower, YarnBall } from './art'
import { Cat, type Mood } from './Cat'
import { advance, COLOURS, NAMES, nextRound, random, readProgress, SPOKEN, type Progress, type Round } from './numbers'
import { LINE, thisIs, where } from './lines.ts'
import { hush, param, say, sayAll, sound } from './voice'

export const FIND_KEY = 'sigalit.find.level'
const KEY = FIND_KEY
const BALLS = 5

function loadProgress(): Progress {
  try {
    return readProgress(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
  } catch {
    return readProgress(null)
  }
}

/** The colour of a "how many?" group: never the answer's own colour, so the colour gives nothing away. */
const groupColour = (r: Round) => COLOURS[((r.target + 2 + (r.choices[0] % 5)) % 10) + 1]

const seed = param('seed')
const rnd = random(seed === null ? undefined : Number(seed))

/**
 * Find: Rula asks "where is three?" and three digits wait to be tapped. The right one is counted out as a tower
 * and earns a yarn ball; five balls and Rula plays. A wrong tap says which number it was, never "wrong". New
 * numbers come in as she knows the old ones (numbers.ts → after). Once she knows 1–10, "how many?" rounds join in:
 * a group of yarn balls to count, and a wrong tap means "let's count together".
 */
export function Find() {
  const [level, setLevel] = useState(loadProgress)
  const [q, setQ] = useState<Round>(() => nextRound(level, 0, rnd))
  const [tried, setTried] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const [lit, setLit] = useState(0)
  const [balls, setBalls] = useState(0)
  const [party, setParty] = useState(false)
  const [mood, setMood] = useState<Mood>('talk')
  const levelRef = useRef(level)
  levelRef.current = level

  const ask = (r: Round) => {
    setMood('talk')
    void say(r.kind === 'count' ? LINE.howManyBalls : where(r.target)).then(() => setMood('idle'))
  }

  useEffect(() => {
    ask(q)
    return hush
  }, [])

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(level)), [level])

  const next = () => {
    const r = nextRound(levelRef.current, q.target, rnd)
    setQ(r)
    setTried([])
    setSolved(false)
    setLit(0)
    ask(r)
  }

  const pick = async (n: number) => {
    if (solved || party) return
    hush()
    if (n !== q.target) {
      sound.hmm()
      setTried((t) => [...t, n])
      setLevel((l) => advance(l, q.kind, false, true))
      setMood('wow')
      if (q.kind === 'count') {
        // Count the group together, ball by ball, then ask again.
        const together = [LINE.countTogether, ...SPOKEN.slice(1, q.target + 1), LINE.howManyBalls]
        const ok = await sayAll(together, (i) => {
          if (i > 0 && i <= q.target) {
            setLit(i)
            sound.count(i)
          }
        })
        setLit(0)
        if (ok) setMood('idle')
        return
      }
      const ok = await sayAll([thisIs(n), where(q.target)])
      if (ok) setMood('idle')
      return
    }
    const firstTry = tried.length === 0
    setSolved(true)
    setLevel((l) => advance(l, q.kind, true, firstTry))
    sound.yes()
    setMood('happy')
    const lines = [LINE.right, ...SPOKEN.slice(1, n + 1)]
    const ok = await sayAll(lines, (i) => {
      if (i > 0) {
        setLit(i)
        sound.count(i)
      }
    }, 1)
    if (!ok) return
    const got = balls + 1
    setBalls(got)
    if (got < BALLS) {
      setTimeout(next, 500)
      return
    }
    setParty(true)
    sound.party()
    await say(LINE.party)
    setTimeout(() => {
      setParty(false)
      setBalls(0)
      next()
    }, 2200)
  }

  // After two misses on one question, the right digit asks for a look (the one marigold spark).
  const hint = tried.length >= 2

  return (
    <div className={`find${party ? ' find--party' : ''}`}>
      <div className="find__top">
        <Cat mood={party ? 'happy' : mood} className="find__cat" label="רוּלָה: שׁוּב" onClick={() => ask(q)} />
        <Bubble>
          {solved ? (
            <span className="bubble__digit">
              <Digit n={q.target} />
              <span className="bubble__name">{NAMES[q.target]}</span>
            </span>
          ) : (
            <span className="bubble__ask">
              <span className="bubble__text">{q.kind === 'count' ? 'כַּמָּה?' : 'אֵיפֹה…'}</span>
              <button type="button" className="ww-btn ww-btn--icon" aria-label="שׁוּב" onClick={() => ask(q)}>
                <Icon name="again" />
              </button>
            </span>
          )}
        </Bubble>
        <ol className="find__balls" aria-label={`${balls} מִתּוֹךְ ${BALLS} כַּדּוּרֵי צֶמֶר`}>
          {Array.from({ length: BALLS }, (_, i) => (
            <li key={i} className={i < balls ? 'got' : ''}>
              <YarnBall colour={i < balls ? COLOURS[[1, 2, 3, 6, 7][i]] : 'var(--ww-surface-3)'} />
            </li>
          ))}
        </ol>
      </div>
      {q.kind === 'count' && (
        <ol className="find__group" aria-label="כַּדּוּרֵי צֶמֶר לִסְפִירָה">
          {Array.from({ length: q.target }, (_, i) => (
            <li key={i} className={i < lit ? 'lit' : ''}>
              <YarnBall colour={groupColour(q)} size={56} />
            </li>
          ))}
        </ol>
      )}
      <div className="find__cards" role="group" aria-label="מִסְפָּרִים">
        {q.choices.map((n) => {
          const right = solved && n === q.target
          return (
            <div key={`${q.target}-${n}`} className="find__slot">
              <button
                type="button"
                className={`card${tried.includes(n) ? ' card--tried' : ''}${right ? ' card--right' : ''}${hint && n === q.target ? ' card--hint' : ''}`}
                // In "how many?" rounds the number colours stay off the cards: she counts, not matches colours.
                style={{ ['--c' as string]: q.kind === 'count' ? 'var(--ww-line-strong)' : COLOURS[n] }}
                onClick={() => void pick(n)}
                disabled={solved && !right}
                aria-label={tried.includes(n) || right ? NAMES[n] : `מִסְפָּר ${n}`}
              >
                <Digit n={n} />
                {tried.includes(n) && (
                  <span className="card__dots" aria-hidden="true">
                    {Array.from({ length: n }, (_, i) => <i key={i} />)}
                  </span>
                )}
              </button>
              {right && q.kind === 'where' && (
                <Tower n={n} lit={lit} newFrom={0} lifted={false} shaking={false} style={{}} still />
              )}
            </div>
          )
        })}
      </div>
      {party && (
        <div className="party" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} style={{ ['--i' as string]: i }}>
              <YarnBall colour={COLOURS[(i % 10) + 1]} size={34} />
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
