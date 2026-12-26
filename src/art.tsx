import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'
import { COLOURS, NAMES } from './numbers'

/** A digit as the game writes it: big, round, always ink on a light card (the number's colour is beside it). */
export function Digit({ n }: { n: number }) {
  return <bdi className="digit">{n}</bdi>
}

export function Bubble({ children }: { children: ReactNode }) {
  return (
    <div className="bubble" aria-live="polite">
      {children}
    </div>
  )
}

interface TowerProps extends HTMLAttributes<HTMLButtonElement> {
  n: number
  /** How many cubes are lit while counting (0: none). */
  lit: number
  /** Cubes from this index up have just arrived and drop in. */
  newFrom: number
  lifted: boolean
  shaking: boolean
  style: CSSProperties
  /** A picture only (the home tiles, the answer in Find): not a control. */
  still?: boolean
  /** While Rula asks "how many?" the sign shows a question mark, so the answer is counted, not read. */
  mystery?: boolean
}

/** A stack of n cubes in n's colour, with its digit on a sign above. After five, a small gap: 5 and some more. */
export function Tower({ n, lit, newFrom, lifted, shaking, style, still, mystery, ...rest }: TowerProps) {
  const cubes = []
  for (let i = 0; i < n; i++) {
    cubes.push(
      <span
        key={i}
        className={`cube${i < lit ? ' cube--lit' : ''}${i >= newFrom ? ' cube--new' : ''}${i === 5 ? ' cube--five' : ''}`}
        style={{ animationDelay: i >= newFrom ? `${(i - newFrom) * 60}ms` : undefined }}
      />,
    )
  }
  if (still)
    return (
      <span className="tower tower--still" style={{ ...style, ['--c' as string]: COLOURS[n] }} aria-hidden="true" data-n={n}>
        <span className="tower__sign">
          <Digit n={n} />
        </span>
        <span className="tower__cubes">{cubes}</span>
      </span>
    )
  return (
    <button
      type="button"
      className={`tower${lifted ? ' tower--lifted' : ''}${shaking ? ' tower--shake' : ''}`}
      style={{ ...style, ['--c' as string]: COLOURS[n] }}
      aria-label={NAMES[n]}
      data-n={n}
      {...rest}
    >
      <span className="tower__sign">
        {mystery ? <span className="digit">?</span> : <Digit n={n} />}
      </span>
      <span className="tower__cubes">{cubes}</span>
    </button>
  )
}

export function YarnBall({ colour, size = 40 }: { colour: string; size?: number }) {
  return (
    <svg className="yarn" viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      <circle cx="20" cy="20" r="17" fill={colour} stroke="var(--ww-ink)" strokeWidth="2.5" />
      <g fill="none" stroke="var(--ww-ink)" strokeWidth="1.8" strokeLinecap="round" opacity=".55">
        <path d="M7,14 Q20,22 33,12" />
        <path d="M6,22 Q20,30 34,20" />
        <path d="M12,32 Q22,20 18,4" />
      </g>
      <path d="M33,30 Q39,36 36,39" fill="none" stroke={colour} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

/** The yarn basket the cubes come from. */
export function Basket() {
  return (
    <svg className="basket" viewBox="0 0 160 120" aria-hidden="true">
      <circle cx="52" cy="52" r="22" fill="var(--ww-orange)" stroke="var(--ww-ink)" strokeWidth="3" />
      <circle cx="104" cy="50" r="22" fill="var(--ww-teal)" stroke="var(--ww-ink)" strokeWidth="3" />
      <circle cx="78" cy="40" r="22" fill="var(--ww-marigold)" stroke="var(--ww-ink)" strokeWidth="3" />
      <g fill="none" stroke="var(--ww-ink)" strokeWidth="2" opacity=".5" strokeLinecap="round">
        <path d="M36,46 Q52,56 68,42" />
        <path d="M62,34 Q78,44 94,30" />
        <path d="M88,44 Q104,54 120,40" />
      </g>
      <path d="M14,62 H146 L132,114 H28 Z" fill="var(--ww-olive)" stroke="var(--ww-ink)" strokeWidth="4" strokeLinejoin="round" />
      <g stroke="var(--ww-ink)" strokeWidth="2.5" opacity=".45" strokeLinecap="round">
        <path d="M20,80 H140 M24,96 H136" />
        <path d="M46,64 L50,112 M80,64 V112 M114,64 L110,112" />
      </g>
      <rect x="8" y="56" width="144" height="12" rx="6" fill="var(--ww-olive)" stroke="var(--ww-ink)" strokeWidth="4" />
    </svg>
  )
}

const ICONS: Record<string, ReactNode> = {
  sound: (
    <>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" fill="none" />
    </>
  ),
  mute: (
    <>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16 9l5 6M21 9l-5 6" fill="none" />
    </>
  ),
  // In a right-to-left page "back" points right.
  back: <path d="M9 5l7 7-7 7" fill="none" />,
  again: (
    <>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16.5 9a4 4 0 0 1 0 6" fill="none" />
    </>
  ),
}

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  )
}
