// Cuts one recorded section of docs/voice-lines.md into a clip per line, in public/voice/ (never in git), and adds
// them to public/voice/index.json, which the game reads.
//
//   node scripts/cut-voice.ts <recording> <section> [--only id,id | --from id] [--noise -35] [--gap 0.6] [--out public/voice]
//   node scripts/cut-voice.ts --sheet          writes docs/voice-lines.md from src/lines.ts
//
// The lines are found by the pauses between them (ffmpeg silencedetect). When the number of pieces does not match
// the section, nothing is written: the pieces and their times are printed, so you can change --noise or --gap.
// To record a few lines again: --only <id>,<id> (just those, in that order) or --from <id> (that line to the end).
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { SECTIONS } from '../src/lines.ts'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    from: { type: 'string' },
    only: { type: 'string' },
    noise: { type: 'string', default: '-35' },
    gap: { type: 'string', default: '0.6' },
    out: { type: 'string', default: 'public/voice' },
    sheet: { type: 'boolean', default: false },
  },
})

if (values.sheet) {
  const out = [
    '# Rula\'s lines, to record',
    '',
    'Written by `node scripts/cut-voice.ts --sheet` from `src/lines.ts`; do not edit by hand.',
    '',
    'Record each section as one file on a phone or laptop (a voice memo is fine), in a quiet room, the phone a hand',
    'away. Say the lines in order with **a full second of quiet between them** (and no long pause inside a line).',
    'A line came out wrong? Just go on, and note its id. Afterwards record the wrong lines again in a second file,',
    'and cut it with `--only <id>,<id>`. To cut: `node scripts/cut-voice.ts <file> <section>`.',
    '',
  ]
  for (const s of SECTIONS) {
    out.push(`## ${s.id}. ${s.title} (${s.lines.length})`, '', s.how, '', '| # | Say | id |', '|---|---|---|')
    s.lines.forEach((l, i) => out.push(`| ${i + 1} | ${l.read} | \`${l.id}\` |`))
    out.push('')
  }
  mkdirSync('docs', { recursive: true })
  writeFileSync('docs/voice-lines.md', out.join('\n'))
  console.log('wrote docs/voice-lines.md')
  process.exit(0)
}

const [recording, sectionId] = positionals
const section = SECTIONS.find((s) => s.id === sectionId?.toUpperCase())
if (!recording || !section) {
  console.error(`usage: node scripts/cut-voice.ts <recording> <${SECTIONS.map((s) => s.id).join('|')}> [--from <id>]`)
  process.exit(1)
}
let lines = section.lines
if (values.from) {
  const at = lines.findIndex((l) => l.id === values.from)
  if (at < 0) throw new Error(`No line ${values.from} in section ${section.id}`)
  lines = lines.slice(at)
}
if (values.only) {
  lines = values.only.split(',').map((id) => {
    const line = section.lines.find((l) => l.id === id.trim())
    if (!line) throw new Error(`No line ${id} in section ${section.id}`)
    return line
  })
}

// Where the quiet is, then the speech between.
const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', recording], { encoding: 'utf8' }))
const stderr = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "$1" -af silencedetect=noise=${values.noise}dB:d=${values.gap} -f null - 2>&1`, 'sh', recording], { encoding: 'utf8' })
const starts = [...stderr.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]))
const ends = [...stderr.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]))
const pieces: { from: number; to: number }[] = []
let at = 0
for (let i = 0; i <= starts.length; i++) {
  const to = starts[i] ?? duration
  if (to - at > 0.15) pieces.push({ from: at, to })
  at = ends[i] ?? duration
}

const show = (n: number) => n.toFixed(2).padStart(6)
if (pieces.length !== lines.length) {
  console.error(`Found ${pieces.length} pieces for ${lines.length} lines of section ${section.id}; nothing written.`)
  pieces.forEach((p, i) => console.error(`${String(i + 1).padStart(3)} ${show(p.from)}s to ${show(p.to)}s  ${lines[i]?.id ?? '(extra)'}`))
  console.error('More pieces than lines: a pause inside a line, try --gap 0.9. Fewer: lines run together, try --gap 0.4 or --noise -30.')
  process.exit(2)
}

mkdirSync(values.out!, { recursive: true })
const indexFile = `${values.out}/index.json`
let index: Record<string, string> = {}
try {
  index = JSON.parse(readFileSync(indexFile, 'utf8'))
} catch {}
lines.forEach((line, i) => {
  const from = Math.max(0, pieces[i].from - 0.08)
  const length = pieces[i].to + 0.15 - from
  const file = `${line.id}.m4a`
  // Mono, even loudness, a short fade at both ends so no click.
  const fadeOut = Math.max(0, length - 0.06).toFixed(2)
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-ss', from.toFixed(2), '-t', length.toFixed(2), '-i', recording,
    '-af', `loudnorm=I=-16:TP=-1.5,afade=t=in:d=0.03,afade=t=out:st=${fadeOut}:d=0.06`, '-ac', '1', '-ar', '44100', '-c:a', 'aac', '-b:a', '96k', `${values.out}/${file}`])
  index[line.say] = file
  console.log(`${show(pieces[i].from)}s ${line.id.padEnd(16)} ${line.read}`)
})
writeFileSync(indexFile, JSON.stringify(index, null, 1))
console.log(`${lines.length} clips into ${values.out}; ${Object.keys(index).length} lines recorded in all.`)
