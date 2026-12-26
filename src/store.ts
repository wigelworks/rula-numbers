/**
 * The parents' recordings, kept in this browser only (IndexedDB), never sent anywhere. One entry per line id, with
 * the text it was recorded for: if a line's words change, its old recording is no longer used.
 */
export type Clip = { id: string; say: string; blob: Blob }

const DB = 'rula-voice'
const STORE = 'clips'

function open(): Promise<IDBDatabase> {
  return new Promise((done, fail) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => done(req.result)
    req.onerror = () => fail(req.error)
  })
}

async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((done, fail) => {
    const req = work(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => done(req.result)
    req.onerror = () => fail(req.error)
  })
}

export const allClips = (): Promise<Clip[]> =>
  typeof indexedDB === 'undefined' ? Promise.resolve([]) : run('readonly', (s) => s.getAll() as IDBRequest<Clip[]>)
export const putClip = (clip: Clip) => run('readwrite', (s) => s.put(clip)).then(() => {})
export const deleteClip = (id: string) => run('readwrite', (s) => s.delete(id)).then(() => {})
export const deleteAllClips = () => run('readwrite', (s) => s.clear()).then(() => {})
