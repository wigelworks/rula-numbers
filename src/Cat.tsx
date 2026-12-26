/**
 * Rula, the fluffy purple cat. Flat drawing in the WigelWorks style (ink outline, butter-cream eye whites, no
 * gradients or gloss). The purple is the one colour outside the palette, set in styles.css.
 */

export type Mood = 'idle' | 'happy' | 'talk' | 'wow' | 'sleep'

/** A bumpy outline around an ellipse: the fur. */
function fluff(cx: number, cy: number, rx: number, ry: number, bumps: number, depth: number, turn = 0) {
  const at = (i: number, k = 1) => {
    const a = (i / bumps) * Math.PI * 2 + turn
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]
  }
  let d = `M${at(0).map((v) => v.toFixed(1)).join(',')}`
  for (let i = 0; i < bumps; i++) {
    const [qx, qy] = at(i + 0.5, 1 + depth)
    const [x, y] = at(i + 1)
    d += ` Q${qx.toFixed(1)},${qy.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`
  }
  return d + 'Z'
}

const BODY = fluff(100, 162, 56, 50, 16, 0.14)
const BELLY = fluff(100, 170, 30, 32, 12, 0.12, 0.2)
const HEAD = fluff(100, 84, 62, 50, 20, 0.1)
const MUZZLE = fluff(100, 102, 24, 15, 10, 0.1)

interface Props {
  mood?: Mood
  className?: string
  onClick?: () => void
  label?: string
}

export function Cat({ mood = 'idle', className = '', onClick, label = 'רוּלָה' }: Props) {
  const happy = mood === 'happy'
  const sleep = mood === 'sleep'
  const svg = (
    <svg className={`cat cat--${mood} ${onClick ? '' : className}`} viewBox="0 0 200 230" aria-hidden={onClick ? true : undefined} role={onClick ? undefined : 'img'} aria-label={onClick ? undefined : label}>
      <g className="cat__all">
        {/* Tail: a thick fluffy curl behind the body */}
        <g className="cat__tail">
          <path d="M142,190 C188,186 190,130 168,112" fill="none" stroke="var(--ww-ink)" strokeWidth="30" strokeLinecap="round" />
          <path d="M142,190 C188,186 190,130 168,112" fill="none" stroke="var(--cat-fur)" strokeWidth="22" strokeLinecap="round" />
          <path d="M163,124 C170,118 172,112 168,108" fill="none" stroke="var(--cat-fur-light)" strokeWidth="10" strokeLinecap="round" />
        </g>
        <path d={BODY} fill="var(--cat-fur)" stroke="var(--ww-ink)" strokeWidth="4" strokeLinejoin="round" />
        <path d={BELLY} fill="var(--cat-fur-light)" />
        {/* Paws */}
        <ellipse cx="78" cy="206" rx="17" ry="11" fill="var(--cat-fur-light)" stroke="var(--ww-ink)" strokeWidth="3.5" />
        <ellipse cx="122" cy="206" rx="17" ry="11" fill="var(--cat-fur-light)" stroke="var(--ww-ink)" strokeWidth="3.5" />
        <path d="M74,203 v6 M82,203 v6 M118,203 v6 M126,203 v6" stroke="var(--ww-ink)" strokeWidth="2.5" strokeLinecap="round" />
        {/* Ears */}
        <g className="cat__ears">
          <path d="M46,66 L56,12 L94,44 Z" fill="var(--cat-fur)" stroke="var(--ww-ink)" strokeWidth="4" strokeLinejoin="round" />
          <path d="M58,52 L62,28 L80,44 Z" fill="var(--cat-fur-light)" />
          <path d="M154,66 L144,12 L106,44 Z" fill="var(--cat-fur)" stroke="var(--ww-ink)" strokeWidth="4" strokeLinejoin="round" />
          <path d="M142,52 L138,28 L120,44 Z" fill="var(--cat-fur-light)" />
        </g>
        <path d={HEAD} fill="var(--cat-fur)" stroke="var(--ww-ink)" strokeWidth="4" strokeLinejoin="round" />
        {/* A tuft on top */}
        <path d="M88,40 Q94,26 100,38 Q106,24 112,40" fill="var(--cat-fur)" stroke="var(--ww-ink)" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
        <path d={MUZZLE} fill="var(--cat-fur-light)" />
        {/* Eyes */}
        {sleep ? (
          <g fill="none" stroke="var(--ww-ink)" strokeWidth="5" strokeLinecap="round">
            <path d="M64,78 Q76,90 88,78" />
            <path d="M112,78 Q124,90 136,78" />
          </g>
        ) : happy ? (
          <g fill="none" stroke="var(--ww-ink)" strokeWidth="5" strokeLinecap="round">
            <path d="M64,82 Q76,66 88,82" />
            <path d="M112,82 Q124,66 136,82" />
          </g>
        ) : (
          <g className="cat__eyes">
            <ellipse cx="76" cy="78" rx="14" ry={mood === 'wow' ? 17 : 15} fill="var(--ww-cream)" stroke="var(--ww-ink)" strokeWidth="3.5" />
            <ellipse cx="124" cy="78" rx="14" ry={mood === 'wow' ? 17 : 15} fill="var(--ww-cream)" stroke="var(--ww-ink)" strokeWidth="3.5" />
            <ellipse cx="78" cy="80" rx="7.5" ry="10" fill="var(--ww-ink)" />
            <ellipse cx="122" cy="80" rx="7.5" ry="10" fill="var(--ww-ink)" />
            <circle cx="81" cy="75" r="3" fill="var(--ww-cream)" />
            <circle cx="125" cy="75" r="3" fill="var(--ww-cream)" />
          </g>
        )}
        {/* Nose and mouth */}
        <path d="M93,94 Q100,90 107,94 Q102,101 100,101 Q98,101 93,94 Z" fill="var(--cat-nose)" stroke="var(--ww-ink)" strokeWidth="2.5" strokeLinejoin="round" />
        {mood === 'talk' || mood === 'wow' || happy ? (
          <ellipse className={mood === 'talk' ? 'cat__mouth--talk' : ''} cx="100" cy="109" rx={happy ? 9 : 6} ry={happy ? 7 : 6} fill="var(--ww-ink)" />
        ) : (
          <path d="M88,104 Q94,111 100,103 Q106,111 112,104" fill="none" stroke="var(--ww-ink)" strokeWidth="3" strokeLinecap="round" />
        )}
        {sleep && (
          <g className="cat__zzz" fill="var(--ww-ink)" fontFamily="var(--game-font)" fontWeight="800" aria-hidden="true">
            <text x="166" y="46" fontSize="22">z</text>
            <text x="184" y="28" fontSize="16">z</text>
            <text x="198" y="12" fontSize="12">z</text>
          </g>
        )}
        {/* Whiskers */}
        <g stroke="var(--ww-ink)" strokeWidth="2.5" strokeLinecap="round">
          <path d="M76,100 L38,92 M76,106 L36,108" />
          <path d="M124,100 L162,92 M124,106 L164,108" />
        </g>
      </g>
    </svg>
  )
  if (!onClick) return svg
  return (
    <button type="button" className={`cat-button ${className}`} onClick={onClick} aria-label={label}>
      {svg}
    </button>
  )
}
