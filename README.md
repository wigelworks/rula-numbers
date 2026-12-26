# Rula and the numbers (רוּלָה וְהַמִּסְפָּרִים)

A Hebrew number game for toddlers (about 3) on a tablet. The child already counts; the game teaches her to know the
digits 1–10 and to see that numbers are made of smaller ones. Rula, a fluffy purple cat, talks her through it.
Nothing to read: every instruction is spoken, every control is a big picture. No timers, no losing, no "wrong" sound.

- **בּוֹנִים (Build)**: tap the yarn basket for a cube; drag one tower onto another and they join: "אַחַת וְעוֹד
  אַחַת…", then Rula asks "כַּמָּה קֻבִּיּוֹת?" with `1 + 1 = ?` and three digits to choose from. Tap a tower and Rula
  counts it. Up to 10; drag a tower into the basket to put it away.
- **מוֹצְאִים (Find)**: Rula asks "אֵיפֹה שָׁלוֹשׁ?" and three digits wait. New digits come in as the old ones are
  known; once 1–10 are known, "כַּמָּה כַּדּוּרֵי צֶמֶר?" rounds ask how many yarn balls are in a group.
- **Parents** (behind a 4-digit code): record Rula's lines in your own voice (kept on the device only), set a daily
  play-time limit (Rula then goes to sleep until the next day or until a parent wakes her), start Find again.

Runs fully in the browser and offline once installed; nothing is sent anywhere. Without recordings, the device's
Hebrew voice speaks.

Made by [WigelWorks](https://github.com/wigelworks). The code is open source under Apache-2.0; the WigelWorks name,
logo, Rula and the other drawings, and the styles are not (see [NOTICE](NOTICE)).

## Run it

Node 24.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run build      # dist/
npm run icons      # redraw public/icons from scripts/icon.svg (ImageMagick)
```

On a tablet: the microphone and offline play need HTTPS. `npm run ipad` builds and serves `dist/` on the home
network (port 4175) with a certificate the tablet already trusts: set `IPAD_CERTS` to a folder holding `server.pem`
and `server.key`. Open the address in Safari, then Share → Add to Home Screen.

Test switches in the address: `seed=<n>` makes Find's rounds repeatable, `fast=1` makes every spoken line take 60 ms
with no speech.

## Voice

Every spoken line is in `src/lines.ts`. Parents record them in the game, or from one long recording with
`node scripts/cut-voice.ts` (ffmpeg; `--sheet` writes the list of lines to read). Recordings stay on the device and
are never part of this repository.

## Licence

Code: [Apache-2.0](LICENSE). The WigelWorks brand files in `src/brand/`, Rula, the drawings and the icons are all
rights reserved; see [NOTICE](NOTICE) before publishing a changed version. Third-party licences: [CREDITS.md](CREDITS.md).
