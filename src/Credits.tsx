/** The Credits sheet: everything in the game that is not our own work. Kept in step with CREDITS.md. */
const link = (href: string, text: string) => <a href={href} target="_blank" rel="noopener">{text}</a>

export function Credits() {
  return (
    <div className="ww-sheet" id="credits" popover="auto" dir="ltr" lang="en">
      <div className="ww-sheet__head">
        <h2>Credits</h2>
        <button className="ww-btn ww-btn--quiet ww-btn--icon" popoverTarget="credits" popoverTargetAction="hide" aria-label="Close">✕</button>
      </div>
      <p>Rula and the numbers is made by WigelWorks. It runs on this device only: nothing is sent anywhere.</p>
      <h3>Voice and sounds</h3>
      <ul>
        <li>Rula speaks in the family’s own recorded voice (kept on this device only), or else with the device’s own Hebrew voice. Game sounds are made in the browser: no sound files.</li>
      </ul>
      <h3>Fonts and pictures</h3>
      <ul>
        <li><b>Rubik</b> 5.3.1, Hubert and Fischer, via Fontsource. {link('https://openfontlicense.org', 'SIL Open Font License 1.1')}.</li>
        <li>Rula, the cubes and the basket are drawn for this game.</li>
      </ul>
      <h3>Code</h3>
      <ul>
        <li><b>React</b> 19.3. {link('https://opensource.org/license/mit', 'MIT')}.</li>
      </ul>
      <p>The WigelWorks wordmark, Rula and the other drawings are the company’s own artwork, all rights reserved.</p>
    </div>
  )
}
