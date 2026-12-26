/**
 * The parents' screen, behind a 4-digit code the parents choose the first time (kept on this device; a gate for a
 * toddler, not a password). Forgot it: answer a times-table question and choose a new one. Inside: record Rula's
 * lines, set a play-time limit and wake Rula, start Find again from the first numbers, change the code. Grown-up text, so no niqqud needed here.
 */
import { useEffect, useRef, useState } from 'react'
import { FIND_KEY } from './Find'
import { SECTIONS, type Line } from './lines.ts'
import { asleep, CHOICES, limit, setLimit, used, wake } from './playtime'
import { canRecord, record, type Recording } from './recorder'
import { allClips, deleteAllClips, deleteClip, putClip } from './store'
import { hush, play, setClip } from './voice'

const CODE_KEY = 'sigalit.parent.code'

export function Parents() {
  const [open, setOpen] = useState(false)
  const [changing, setChanging] = useState(false)
  useEffect(() => hush(), [])
  if (!open || changing) {
    return (
      <Gate
        start={changing || !localStorage.getItem(CODE_KEY) ? 'new' : 'enter'}
        onOpen={() => {
          setOpen(true)
          setChanging(false)
        }}
      />
    )
  }
  return <Inside onChangeCode={() => setChanging(true)} />
}

// ---------- The code gate ----------

type Mode = 'enter' | 'new' | 'repeat' | 'forgot'

function question() {
  const a = 6 + Math.floor(Math.random() * 4)
  const b = 6 + Math.floor(Math.random() * 4)
  return { a, b, answer: String(a * b) }
}

function Gate({ start, onOpen }: { start: Mode; onOpen: () => void }) {
  const [mode, setMode] = useState<Mode>(start)
  const [typed, setTyped] = useState('')
  const [first, setFirst] = useState('')
  const [note, setNote] = useState('')
  const [shake, setShake] = useState(false)
  const [q, setQ] = useState(question)

  const length = mode === 'forgot' ? q.answer.length : 4
  const miss = (text: string) => {
    setNote(text)
    setShake(true)
    setTimeout(() => setShake(false), 400)
  }

  const done = (code: string) => {
    setTyped('')
    if (mode === 'enter') {
      if (code === localStorage.getItem(CODE_KEY)) onOpen()
      else miss('הקוד לא נכון. נסו שוב.')
    } else if (mode === 'new') {
      setFirst(code)
      setMode('repeat')
      setNote('')
    } else if (mode === 'repeat') {
      if (code === first) {
        localStorage.setItem(CODE_KEY, code)
        onOpen()
      } else {
        setMode('new')
        miss('הקודים לא תאמו. בחרו קוד מההתחלה.')
      }
    } else if (code === q.answer) {
      setMode('new')
      setNote('')
    } else {
      setQ(question())
      miss('לא נכון. הנה שאלה אחרת.')
    }
  }

  const press = (d: string) => {
    const next = (typed + d).slice(0, length)
    setTyped(next)
    if (next.length === length) setTimeout(() => done(next), 150)
  }

  const title = {
    enter: 'כניסה להורים',
    new: 'בחרו קוד של 4 ספרות',
    repeat: 'הקישו את הקוד שוב',
    forgot: `כמה זה ${q.a} × ${q.b}?`,
  }[mode]

  return (
    <div className="gate">
      <h1 className="gate__title">{title}</h1>
      {mode === 'enter' && <p className="gate__hint">הקישו את קוד ההורים.</p>}
      {mode === 'new' && <p className="gate__hint">הקוד שומר שהילדה לא תיכנס לכאן בטעות. הוא נשמר רק במכשיר הזה.</p>}
      <div className={`gate__dots${shake ? ' gate__dots--shake' : ''}`} aria-live="polite" aria-label={`${typed.length} מתוך ${length}`}>
        {Array.from({ length }, (_, i) => (
          <span key={i} className={`gate__dot${i < typed.length ? ' gate__dot--on' : ''}`} />
        ))}
      </div>
      <p className="gate__note" role="status">{note}</p>
      <div className="keypad" dir="ltr">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" className="ww-btn keypad__key" onClick={() => press(d)}>{d}</button>
        ))}
        <button type="button" className="ww-btn ww-btn--quiet keypad__key" aria-label="מחיקה" onClick={() => setTyped(typed.slice(0, -1))}>⌫</button>
        <button type="button" className="ww-btn keypad__key" onClick={() => press('0')}>0</button>
      </div>
      {mode === 'enter' && (
        <button type="button" className="ww-link gate__forgot" onClick={() => { setQ(question()); setMode('forgot'); setTyped(''); setNote('') }}>
          שכחתי את הקוד
        </button>
      )}
    </div>
  )
}

// ---------- Inside ----------

const TOTAL = SECTIONS.reduce((n, s) => n + s.lines.length, 0)

function Inside({ onChangeCode }: { onChangeCode: () => void }) {
  // Line id to the text it was recorded for, and its sound for playing back here.
  const [clips, setClips] = useState<Record<string, { say: string; url: string }>>({})
  const [recording, setRecording] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [banner, setBanner] = useState('')
  const [sure, setSure] = useState<'' | 'clips' | 'find'>('')
  const rec = useRef<Recording | null>(null)

  useEffect(() => {
    let live = true
    void allClips().then((all) => {
      if (!live) return
      setClips(Object.fromEntries(all.map((c) => [c.id, { say: c.say, url: URL.createObjectURL(c.blob) }])))
    })
    return () => {
      live = false
      void rec.current?.stop()
    }
  }, [])

  const has = (l: Line) => clips[l.id]?.say === l.say
  const recorded = SECTIONS.flatMap((s) => s.lines).filter(has).length

  const start = async (l: Line) => {
    hush()
    setBanner('')
    try {
      rec.current = await record()
      setRecording(l.id)
    } catch {
      setBanner('אין גישה למיקרופון. אשרו גישה למיקרופון בהגדרות Safari לאתר הזה, ונסו שוב.')
    }
  }

  const stop = async (l: Line) => {
    const r = rec.current
    rec.current = null
    setRecording(null)
    if (!r) return
    setBusy(true)
    try {
      const blob = await r.stop()
      if (!blob) {
        setBanner('לא נשמע כלום. דברו קרוב יותר למכשיר ונסו שוב.')
        return
      }
      await putClip({ id: l.id, say: l.say, blob })
      setClip(l.say, blob)
      const url = URL.createObjectURL(blob)
      setClips((all) => {
        if (all[l.id]) URL.revokeObjectURL(all[l.id].url)
        return { ...all, [l.id]: { say: l.say, url } }
      })
      await play(url)
    } catch {
      setBanner('ההקלטה לא נשמרה. נסו שוב.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (l: Line) => {
    hush()
    await deleteClip(l.id)
    setClip(l.say, null)
    setClips((all) => {
      const { [l.id]: gone, ...rest } = all
      if (gone) URL.revokeObjectURL(gone.url)
      return rest
    })
  }

  const removeAll = async () => {
    if (sure !== 'clips') return setSure('clips')
    setSure('')
    hush()
    await deleteAllClips()
    for (const c of Object.values(clips)) {
      setClip(c.say, null)
      URL.revokeObjectURL(c.url)
    }
    setClips({})
  }

  const resetFind = () => {
    if (sure !== 'find') return setSure('find')
    setSure('')
    localStorage.removeItem(FIND_KEY)
    setBanner('"מוצאים" יתחיל שוב מהמספרים הראשונים.')
  }

  return (
    <div className="parents">
      <h1 className="parents__title">הורים</h1>
      {banner && <p className="ww-banner ww-banner--info" role="status">{banner}</p>}

      <PlayTime />

      <section className="ww-card">
        <h2 className="ww-card__title">הקול של רולה</h2>
        <p className="parents__progress">
          <b>{recorded}</b> מתוך {TOTAL} שורות מוקלטות. שורה שלא הוקלטה נאמרת בקול של המכשיר.
        </p>
        <p className="ww-caption">
          בחדר שקט, המכשיר במרחק יד. לוחצים על "הקלטה", אומרים את השורה, ולוחצים "עצירה". ההקלטה מתנגנת מיד; לא
          מוצלחת? מקליטים שוב. ההקלטות נשמרות רק במכשיר הזה.
        </p>
        {!canRecord() && <p className="ww-banner ww-banner--warn">אי אפשר להקליט כאן: ההקלטה עובדת רק בכתובת https.</p>}
        {SECTIONS.map((s) => (
          <div key={s.id} className="ww-card ww-card--tray parents__section">
            <h3>{s.titleHe}</h3>
            <p className="ww-caption">{s.howHe}</p>
            <ul className="lines">
              {s.lines.map((l) => {
                const now = recording === l.id
                return (
                  <li key={l.id} className={`line${now ? ' line--now' : ''}`}>
                    <span className="line__mark" aria-label={has(l) ? 'מוקלט' : 'לא מוקלט'}>{has(l) ? '✓' : ''}</span>
                    <span className="line__text">{l.read}</span>
                    <span className="line__actions">
                      {now ? (
                        <button type="button" className="ww-btn ww-btn--primary line__rec line__rec--now" onClick={() => void stop(l)}>עצירה</button>
                      ) : (
                        <button type="button" className="ww-btn ww-btn--primary line__rec" disabled={!!recording || busy || !canRecord()} onClick={() => void start(l)}>
                          {has(l) ? 'שוב' : 'הקלטה'}
                        </button>
                      )}
                      {has(l) && !now && (
                        <>
                          <button type="button" className="ww-btn" disabled={!!recording} onClick={() => { hush(); void play(clips[l.id].url) }}>השמעה</button>
                          <button type="button" className="ww-btn ww-btn--quiet ww-btn--icon" aria-label="מחיקת ההקלטה" disabled={!!recording} onClick={() => void remove(l)}>✕</button>
                        </>
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
        {recorded > 0 && (
          <button type="button" className="ww-btn ww-btn--quiet" onClick={() => void removeAll()}>
            {sure === 'clips' ? 'בטוח? לחצו שוב למחיקת כל ההקלטות' : 'מחיקת כל ההקלטות'}
          </button>
        )}
      </section>

      <section className="ww-card">
        <h2 className="ww-card__title">מוצאים</h2>
        <p className="ww-caption">"מוצאים" מוסיף מספרים חדשים כשהישנים כבר מוכרים. אפשר להתחיל שוב מהמספרים הראשונים.</p>
        <button type="button" className="ww-btn" onClick={resetFind}>
          {sure === 'find' ? 'בטוח? לחצו שוב' : 'להתחיל את "מוצאים" מההתחלה'}
        </button>
      </section>

      <section className="ww-card">
        <h2 className="ww-card__title">קוד ההורים</h2>
        <button type="button" className="ww-btn" onClick={onChangeCode}>החלפת הקוד</button>
      </section>
    </div>
  )
}

// ---------- Play time ----------

function PlayTime() {
  const [minutes, setMinutes] = useState(limit)
  const [, redraw] = useState(0)
  // The clock is stopped while the parents' screen is open, so one reading is enough; redraw after a change.
  const left = Math.max(0, Math.ceil((minutes * 60 - used()) / 60))
  const sleeping = asleep()
  return (
    <section className="ww-card playtime">
      <h2 className="ww-card__title">זמן משחק</h2>
      <p className="ww-caption">
        כשהזמן נגמר רולה הולכת לישון והמשחקים נסגרים, גם אחרי סגירה ופתיחה. בכל יום חדש הזמן מתמלא מחדש, ואפשר גם
        להעיר אותה כאן. השעון רץ רק כשהמשחק פתוח על המסך.
      </p>
      <div className="ww-chips" role="group" aria-label="זמן משחק">
        {CHOICES.map((m) => (
          <button key={m} type="button" className="ww-chip" aria-pressed={minutes === m} onClick={() => { setLimit(m); setMinutes(m) }}>
            {m === 0 ? 'בלי הגבלה' : `${m} דקות`}
          </button>
        ))}
      </div>
      {minutes > 0 && (
        <p className="parents__progress" role="status">
          {sleeping ? 'רולה ישנה עכשיו.' : `רולה ערה: נשארו עוד ${left} דקות משחק.`}
        </p>
      )}
      {(sleeping || used() > 0) && minutes > 0 && (
        <button type="button" className="ww-btn ww-btn--primary" onClick={() => { wake(); redraw((n) => n + 1) }}>
          {sleeping ? 'להעיר את רולה' : 'להתחיל את הזמן מחדש'}
        </button>
      )}
    </section>
  )
}
