import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'

/** Writes the service worker with the list of files that make up the game, so it opens with no network. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter((f) => f !== 'index.html')
      const files = ['/', '/manifest.webmanifest', '/icons/icon-180.png', '/icons/icon-192.png', '/icons/icon-512.png', ...built.map((f) => `/${f}`)]
      const source = readFileSync('src/sw.js', 'utf8')
      const version = createHash('sha256').update(source + files.join() + readFileSync('index.html', 'utf8')).digest('hex').slice(0, 10)
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: source.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(files)) })
    },
  }
}

/**
 * `npm run ipad` serves over HTTPS with a home-network certificate (`server.pem`, `server.key` in the folder
 * IPAD_CERTS names) that the tablet already trusts, read in place, never copied or changed. The microphone and
 * offline play need HTTPS, and Safari asks for HTTPS on an address it knows has it. QA and dev leave IPAD_CERTS unset and stay on plain HTTP.
 */
const certs = process.env.IPAD_CERTS
const https = certs ? { cert: readFileSync(`${certs}/server.pem`), key: readFileSync(`${certs}/server.key`) } : undefined

export default defineConfig({
  plugins: [react(), offline()],
  preview: { https },
  test: { environment: 'node' },
})
