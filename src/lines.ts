/**
 * Every line Rula says, in the order the parents record them. `say` is the text the game speaks (and the key of
 * its recording); `read` is the same with niqqud, for the recording sheet (`docs/voice-lines.md`). The sections are
 * recorded one file each and cut by `scripts/cut-voice.ts`.
 */
import { NAMES, SPOKEN } from './numbers.ts'

export type Line = { id: string; say: string; read: string }
/** `title` and `how` for the laptop sheet, `titleHe` and `howHe` for the parents' screen. */
export type Section = { id: string; title: string; how: string; titleHe: string; howHe: string; lines: Line[] }

const NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/** A tower is counted cube by cube: "one, two, three". */
export const count = (n: number) => SPOKEN[n]
/** "Where is three?", asked in Find. */
export const where = (n: number) => `איפה ${SPOKEN[n]}?`
/** "That's three!": a join, a counted tower, or the card she tapped. */
export const thisIs = (n: number) => `זה ${SPOKEN[n]}!`
/** "Two and one more": the start of a join; the number after it is recorded on its own. */
export const plus = (a: number, b: number) => `${SPOKEN[a]} ועוד ${SPOKEN[b]}`

export const LINE = {
  hello: 'שלום! אני רולה החתולה. בואי נשחק במספרים!',
  build: 'בונים',
  find: 'מוצאים',
  buildStart: 'בואי נבנה! לחצי על סל הצמר',
  noRoom: 'אין מקום! בואי נחבר קוביות',
  backToBasket: 'חזרו לסל',
  tooMany: 'עד עשר! זה יותר מדי',
  startAgain: 'מתחילים מחדש!',
  right: 'נכון!',
  party: 'כל הכבוד! חמישה כדורי צמר!',
  goodnight: 'אני עייפה. לילה טוב! נשחק שוב אחר כך',
  howManyBalls: 'כמה כדורי צמר?',
  howManyCubes: 'כמה קוביות?',
  countTogether: 'בואי נספור ביחד',
}

export const SECTIONS: Section[] = [
  {
    id: 'A',
    title: 'Sentences',
    how: 'Warm and lively, as if she is next to you.',
    titleHe: 'מִשְׁפָּטִים',
    howHe: 'בְּחֹם וּבְשִׂמְחָה, כְּאִלּוּ הִיא לְיָדְכֶם.',
    lines: [
      { id: 'hello', say: LINE.hello, read: 'שָׁלוֹם! אֲנִי רוּלָה הַחֲתוּלָה. בּוֹאִי נְשַׂחֵק בַּמִּסְפָּרִים!' },
      { id: 'build', say: LINE.build, read: 'בּוֹנִים' },
      { id: 'find', say: LINE.find, read: 'מוֹצְאִים' },
      { id: 'build-start', say: LINE.buildStart, read: 'בּוֹאִי נִבְנֶה! לַחֲצִי עַל סַל הַצֶּמֶר' },
      { id: 'no-room', say: LINE.noRoom, read: 'אֵין מָקוֹם! בּוֹאִי נְחַבֵּר קֻבִּיּוֹת' },
      { id: 'back-to-basket', say: LINE.backToBasket, read: 'חָזְרוּ לַסַּל' },
      { id: 'too-many', say: LINE.tooMany, read: 'עַד עֶשֶׂר! זֶה יוֹתֵר מִדַּי' },
      { id: 'start-again', say: LINE.startAgain, read: 'מַתְחִילִים מֵחָדָשׁ!' },
      { id: 'right', say: LINE.right, read: 'נָכוֹן!' },
      { id: 'party', say: LINE.party, read: 'כָּל הַכָּבוֹד! חֲמִשָּׁה כַּדּוּרֵי צֶמֶר!' },
      { id: 'how-many-balls', say: LINE.howManyBalls, read: 'כַּמָּה כַּדּוּרֵי צֶמֶר?' },
      { id: 'how-many-cubes', say: LINE.howManyCubes, read: 'כַּמָּה קֻבִּיּוֹת?' },
      { id: 'count-together', say: LINE.countTogether, read: 'בּוֹאִי נִסְפֹּר בְּיַחַד' },
      { id: 'goodnight', say: LINE.goodnight, read: 'אֲנִי עֲיֵפָה. לַיְלָה טוֹב! נְשַׂחֵק שׁוּב אַחַר כָּךְ' },
    ],
  },
  {
    id: 'B',
    title: 'Counting',
    how: 'Each number alone, calm and even, as when counting cubes with a finger.',
    titleHe: 'סוֹפְרִים',
    howHe: 'כָּל מִסְפָּר לְבַד, רָגוּעַ, כְּמוֹ כְּשֶׁסּוֹפְרִים קֻבִּיּוֹת בָּאֶצְבַּע.',
    lines: NUMS.map((n) => ({ id: `count-${n}`, say: count(n), read: NAMES[n] })),
  },
  {
    id: 'C',
    title: 'Where is…?',
    how: 'A real question, curious.',
    titleHe: 'אֵיפֹה…?',
    howHe: 'שְׁאֵלָה אֲמִתִּית, בְּסַקְרָנוּת.',
    lines: NUMS.map((n) => ({ id: `where-${n}`, say: where(n), read: `אֵיפֹה ${NAMES[n]}?` })),
  },
  {
    id: 'D',
    title: "That's…!",
    how: 'Happy, a small surprise.',
    titleHe: 'זֶה…!',
    howHe: 'בְּשִׂמְחָה, הַפְתָּעָה קְטַנָּה.',
    lines: NUMS.map((n) => ({ id: `this-is-${n}`, say: thisIs(n), read: `זֶה ${NAMES[n]}!` })),
  },
  {
    id: 'E',
    title: '… and one more',
    how: 'Leave the sentence open, voice going up, as if the next number is coming.',
    titleHe: '… וְעוֹד',
    howHe: 'מַשְׁאִירִים אֶת הַמִּשְׁפָּט פָּתוּחַ, הַקּוֹל עוֹלֶה, כְּאִלּוּ הַמִּסְפָּר הַבָּא בַּדֶּרֶךְ.',
    lines: NUMS.slice(0, 9).map((n) => ({ id: `plus-${n}`, say: `${SPOKEN[n]} ועוד`, read: `${NAMES[n]} וְעוֹד…` })),
  },
]

export const ALL_LINES = SECTIONS.flatMap((s) => s.lines)

/**
 * The recordings that make up a line, in order: the whole line if it was recorded, otherwise its pieces ("two and"
 * then "three"). Null when any piece is missing, so the device voice says the whole line instead.
 */
export function clipsFor(text: string, has: (say: string) => boolean): string[] | null {
  if (has(text)) return [text]
  const join = /^(.+ ועוד) (.+)$/.exec(text)
  if (join && has(join[1]) && has(join[2])) return [join[1], join[2]]
  return null
}
