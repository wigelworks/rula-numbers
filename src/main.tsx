import '@fontsource-variable/rubik'
import './brand/ww-ui.css'
import './brand/kids-v1/kids-tokens.css'
import './styles.css'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Bubble, Icon, Tower } from './art'
import wordmark from './brand/kids-v1/wordmark.svg'
import { Build } from './Build'
import { Cat, type Mood } from './Cat'
import { Credits } from './Credits'
import { Find } from './Find'
import { LINE } from './lines.ts'
import { Parents } from './Parents'
import { usePlayClock } from './playtime'
import { hush, isQuiet, say, setQuiet, sound } from './voice'

type Screen = 'home' | 'build' | 'find' | 'parents'
const read = (): Screen => {
  const h = location.hash.split('?')[0]
  return h === '#build' ? 'build' : h === '#find' ? 'find' : h === '#parents' ? 'parents' : 'home'
}

function App() {
  const [screen, setScreen] = useState<Screen>(read)
  const [quiet, setQuietState] = useState(isQuiet)
  const [mood, setMood] = useState<Mood>('idle')
  // Play time: when it runs out Rula sleeps, and every screen but the parents' shows her asleep.
  const sleeping = usePlayClock(screen !== 'parents')
  const resting = sleeping && screen !== 'parents'
  useEffect(() => {
    if (!resting) return
    hush()
    void say(LINE.goodnight)
  }, [resting])

  useEffect(() => {
    const on = () => {
      hush()
      setScreen(read())
    }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])

  const back = () => {
    // Back to the start page, without leaving the game when it was opened straight on a game screen.
    if (history.state?.fromHome) history.back()
    else history.replaceState(null, '', location.pathname + location.search)
    setScreen('home')
    hush()
  }
  const open = (s: Screen) => {
    history.pushState({ fromHome: true }, '', `#${s}`)
    hush()
    setScreen(s)
  }

  const toggle = () => {
    setQuiet(!quiet)
    setQuietState(!quiet)
  }

  const hello = () => {
    sound.purr()
    setMood('talk')
    void say(LINE.hello).then(() => setMood('happy'))
  }

  return (
    <div className="app">
      <header className="ww-appbar">
        <div className="ww-appbar__in">
          <a className="ww-brand" href="/" onClick={(e) => { e.preventDefault(); if (screen !== 'home') back() }}>
            <img className="ww-brand__wordmark" src={wordmark} alt="WigelWorks" width="148" height="44" />
            <span className="ww-brand__sep" aria-hidden="true" />
            <span className="ww-brand__product">רוּלָה<span className="ww-brand__product-long"> וְהַמִּסְפָּרִים</span></span>
          </a>
          <div className="ww-appbar__actions">
            {screen !== 'home' && (
              <button className="ww-btn back" aria-label="חֲזָרָה" onClick={back}>
                <Icon name="back" />
                <span className="back__label">חֲזָרָה</span>
              </button>
            )}
            <button className="ww-btn ww-btn--icon" aria-label="צְלִיל" aria-pressed={!quiet} onClick={toggle}>
              <Icon name={quiet ? 'mute' : 'sound'} />
            </button>
          </div>
        </div>
      </header>
      <main key={resting ? 'sleep' : screen} className={`screen screen-${resting ? 'sleep' : screen}`}>
        {resting && (
          <div className="sleep">
            <Bubble>
              <span className="bubble__text">לַיְלָה טוֹב! נְשַׂחֵק שׁוּב אַחַר כָּךְ.</span>
            </Bubble>
            <Cat mood="sleep" className="sleep__cat" label="רוּלָה יְשֵׁנָה" onClick={() => sound.purr()} />
          </div>
        )}
        {!resting && screen === 'home' && (
          <div className="home">
            <div className="home__hello">
              <Bubble>
                <span className="bubble__text">שָׁלוֹם! אֲנִי רוּלָה הַחֲתוּלָה.</span>
              </Bubble>
              <Cat mood={mood} className="home__cat" onClick={hello} />
            </div>
            <nav className="home__games" aria-label="מִשְׂחָקִים">
              <button type="button" className="game-tile" onClick={() => { open('build'); void say(LINE.build) }}>
                <span className="game-tile__art" aria-hidden="true">
                  <span className="mini-towers">
                    {[1, 2, 3].map((n) => (
                      <Tower key={n} n={n} lit={0} newFrom={n} lifted={false} shaking={false} style={{}} still />
                    ))}
                  </span>
                </span>
                <span className="game-tile__name">בּוֹנִים</span>
              </button>
              <button type="button" className="game-tile" onClick={() => { open('find'); void say(LINE.find) }}>
                <span className="game-tile__art game-tile__art--cards" aria-hidden="true">
                  <span className="mini-card">2</span>
                  <span className="mini-card">5</span>
                  <span className="mini-card">3</span>
                </span>
                <span className="game-tile__name">מוֹצְאִים</span>
              </button>
            </nav>
          </div>
        )}
        {!resting && screen === 'build' && <Build />}
        {!resting && screen === 'find' && <Find />}
        {screen === 'parents' && <Parents />}
      </main>
      {(screen === 'home' || resting) && (
        <footer className="ww-footer" dir="ltr" lang="en">
          <span>Made by WigelWorks</span>
          <button className="ww-link" lang="he" onClick={() => open('parents')}>הוֹרִים</button>
          <button className="ww-link" popoverTarget="credits">Credits</button>
        </footer>
      )}
      <Credits />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator && isSecureContext) void navigator.serviceWorker.register('/sw.js')
