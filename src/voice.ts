/**
 * Rula's voice and the game's sounds. A line the parents recorded (`public/voice/`, listed in its index.json by
 * `scripts/cut-voice.ts`, never in git) plays from its file; any other line uses the device's own Hebrew voice (on
 * the iPad it works with no network). Sounds are made here with Web Audio: no sound files. With the sound off, or with no Hebrew voice, each
 * line still takes about as long as it would to say, so the counting keeps its pace.
 */

import { clipsFor } from './lines.ts'
import { allClips } from './store.ts'

let quiet = localStorage.getItem('sigalit.quiet') === '1'
export const isQuiet = () => quiet
export function setQuiet(q: boolean) {
  quiet = q
  localStorage.setItem('sigalit.quiet', q ? '1' : '0')
  if (q) {
    speechSynthesis?.cancel()
    player?.pause()
  }
}

/**
 * The parents' recordings: spoken text to the address of its clip. Two sources: lines recorded on this device in the
 * parents' screen (IndexedDB, they win), and files cut on the laptop into voice/ (its index.json).
 */
const fromFiles: Record<string, string> = {}
const onDevice: Record<string, string> = {}
const clipOf = (text: string): string | undefined => onDevice[text] ?? fromFiles[text]
void fetch(`${import.meta.env.BASE_URL}voice/index.json`)
  .then((r) => (r.ok ? r.json() : {}))
  .then((index: Record<string, string>) => {
    for (const [text, file] of Object.entries(index)) fromFiles[text] = `${import.meta.env.BASE_URL}voice/${file}`
  })
  .catch(() => {})
void allClips()
  .then((clips) => clips.forEach((c) => setClip(c.say, c.blob)))
  .catch(() => {})

/** Uses a clip recorded on this device for a line, or (null) stops using it. */
export function setClip(text: string, blob: Blob | null) {
  if (onDevice[text]) URL.revokeObjectURL(onDevice[text])
  delete onDevice[text]
  if (blob) onDevice[text] = URL.createObjectURL(blob)
}
// One player for every clip: iOS lets an element play once a tap has started it.
const player: HTMLAudioElement | undefined = typeof Audio === 'undefined' ? undefined : new Audio()
if (player) player.preload = 'auto'

const synth: SpeechSynthesis | undefined = typeof speechSynthesis === 'undefined' ? undefined : speechSynthesis
let hebrew: SpeechSynthesisVoice | undefined
function pickVoice() {
  const voices = synth?.getVoices() ?? []
  hebrew = voices.find((v) => v.lang.toLowerCase().startsWith('he') && v.localService) ?? voices.find((v) => v.lang.toLowerCase().startsWith('he'))
}
pickVoice()
synth?.addEventListener?.('voiceschanged', pickVoice)

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

/** A switch from the address, before or after the #screen part (`?fast=1`, `#find?seed=3`). */
export function param(name: string): string | null {
  const after = location.hash.split('?')[1] ?? ''
  return new URLSearchParams(location.search).get(name) ?? new URLSearchParams(after).get(name)
}

/** Fast pace for automated tests (?fast=1): every line takes 60 ms and nothing is spoken. */
const fast = param('fast') === '1'

let generation = 0
/** Stops whatever is being said, and the lines queued after it. */
/** Resolves at the next hush(), so a stopped line never holds up the next one. */
let stop = () => {}
let stopped = new Promise<void>((r) => (stop = r))
export function hush() {
  generation++
  stop()
  stopped = new Promise<void>((r) => (stop = r))
  synth?.cancel()
  player?.pause()
}

/** Plays one recording; resolves when it ends, fails or is stopped. */
export function play(url: string, mine = generation): Promise<void> {
  return new Promise((done) => {
    if (!player || mine !== generation) return done()
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      player.onended = player.onerror = player.onpause = null
      done()
    }
    player.onended = player.onerror = player.onpause = finish
    player.src = url
    player.play().catch(finish)
    // A clip that never starts (no tap yet on iOS) must not stop the game.
    setTimeout(finish, 15000)
  })
}

/**
 * Says one line and resolves when it is done (or after the time it would take). A line asked for while another is
 * being said waits for it; hush() drops both. When nothing is being said it starts at once, inside the tap, as iOS
 * wants for sound.
 */
let tail: Promise<void> = Promise.resolve()
let pending = 0
export function say(text: string, rate = 0.85): Promise<void> {
  const mine = generation
  const run = () => (mine === generation ? Promise.race([speak(text, rate, mine), stopped]) : Promise.resolve())
  const line = pending === 0 ? run() : tail.then(run)
  pending++
  tail = line.finally(() => pending--)
  return line
}

async function playAll(files: string[], mine: number) {
  for (const f of files) await play(f, mine)
}

function speak(text: string, rate: number, mine: number): Promise<void> {
  const estimate = fast ? 60 : 500 + text.length * 85
  if (quiet || fast) return wait(estimate)
  const clips = clipsFor(text, (t) => !!clipOf(t))
  if (clips) return playAll(clips.map((c) => clipOf(c)!), mine)
  if (!synth || !hebrew) return wait(estimate)
  return new Promise((done) => {
    const u = new SpeechSynthesisUtterance(text)
    u.voice = hebrew!
    u.lang = hebrew!.lang
    u.rate = rate
    u.pitch = 1.15
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      done()
    }
    u.onend = finish
    u.onerror = finish
    // Some voices never send "end": don't wait for ever.
    setTimeout(finish, estimate * 2 + 1500)
    if (mine === generation) synth.speak(u)
    else finish()
  })
}

/** Says lines one after another; `step` is told which line starts. Stops early after hush(). */
export async function sayAll(lines: string[], step?: (i: number) => void, rate?: number) {
  const mine = generation
  for (let i = 0; i < lines.length; i++) {
    if (mine !== generation) return false
    step?.(i)
    await say(lines[i], rate)
  }
  return mine === generation
}

// ---------- Sounds ----------

let audio: AudioContext | undefined
function ctx() {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
  return audio
}

function tone(freq: number, start: number, length: number, type: OscillatorType = 'sine', volume = 0.18, slideTo?: number) {
  const a = ctx()
  const t = a.currentTime + start
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + length)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(volume, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  o.connect(g).connect(a.destination)
  o.start(t)
  o.stop(t + length + 0.05)
}

export const sound = {
  /** A block joins another. */
  snap() {
    if (quiet) return
    tone(520, 0, 0.12, 'triangle', 0.2, 880)
    tone(1040, 0.06, 0.1, 'sine', 0.08)
  },
  /** A new block comes out of the basket. */
  pop() {
    if (quiet) return
    tone(340, 0, 0.14, 'sine', 0.2, 620)
  },
  /** One block counted. Higher for each number. */
  count(n: number) {
    if (quiet) return
    tone(392 * 2 ** ((n - 1) / 12 * 2), 0, 0.18, 'triangle', 0.12)
  },
  /** The right digit. */
  yes() {
    if (quiet) return
    ;[523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle', 0.14))
  },
  /** A soft "not that one": never a buzzer. */
  hmm() {
    if (quiet) return
    tone(330, 0, 0.16, 'sine', 0.1, 294)
  },
  /** Five yarn balls: a little tune. */
  party() {
    if (quiet) return
    ;[523, 587, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.2, 'triangle', 0.13))
  },
  /** Stroking the cat. */
  purr() {
    if (quiet) return
    const a = ctx()
    const t = a.currentTime
    const o = a.createOscillator()
    const lfo = a.createOscillator()
    const depth = a.createGain()
    const g = a.createGain()
    o.type = 'sawtooth'
    o.frequency.value = 55
    lfo.frequency.value = 24
    depth.gain.value = 0.05
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.15)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1)
    lfo.connect(depth).connect(g.gain)
    o.connect(g).connect(a.destination)
    o.start(t)
    lfo.start(t)
    o.stop(t + 1.2)
    lfo.stop(t + 1.2)
  },
}
