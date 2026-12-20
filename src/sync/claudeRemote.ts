import type { Backup } from '../db/backup'
import type { Remote } from './engine'
import type { ClaudeDB } from '../platform/claude'

/**
 * Remote for the sync engine on top of a Claude artifact's private storage
 * (`data/users/<id>/…`, readable only by that person).
 *
 * Documents are capped at 256 KiB, so a snapshot is stored as JSON split into
 * chunks under a version-specific name, then a small "meta" document is pointed
 * at that version. Readers follow meta, so they never see half a snapshot.
 * A short lease on meta stops two devices from writing at once.
 */
// Characters per chunk: even all 3-byte characters plus JSON escaping stay well under 256 KiB.
const CHUNK = 60_000

const newVersion = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export function claudeRemote(db: ClaudeDB, userId: string, holder: string): Remote {
  const base = `data/users/${userId}`
  const meta = db.doc(`${base}/meta`)
  const chunk = (version: string, i: number) => db.doc(`${base}/snap-${version}-${i}`)

  async function readMeta(): Promise<{ version: string; chunks: number } | null> {
    const snap = await meta.get()
    // An unconfirmed (cached) "nothing" is not proof that nothing is stored.
    if (snap.metadata.fromCache) throw new Error('Sem ligação ao Claude: dados por confirmar.')
    if (!snap.exists) return null
    const d = snap.data() as { version?: string; chunks?: number }
    return d.version && d.chunks ? { version: d.version, chunks: d.chunks } : null
  }

  return {
    async get() {
      const m = await readMeta()
      if (!m) return null
      let json = ''
      for (let i = 0; i < m.chunks; i++) {
        const s = await chunk(m.version, i).get()
        if (!s.exists) throw new Error('Cópia na nuvem incompleta; tenta de novo.')
        json += (s.data() as { part: string }).part
      }
      return { data: JSON.parse(json) as Backup, updatedAt: m.version }
    },

    async put(data, prev) {
      const lease = await meta.acquire({ holder, ttlMs: 30_000 })
      if (!lease.acquired) return null
      const m = await readMeta()
      if ((m?.version ?? null) !== prev) return null
      const json = JSON.stringify(data)
      const version = newVersion()
      const parts = Math.max(1, Math.ceil(json.length / CHUNK))
      for (let i = 0; i < parts; i++) await chunk(version, i).set({ part: json.slice(i * CHUNK, (i + 1) * CHUNK) })
      await meta.set({ version, chunks: parts, savedAt: new Date().toISOString() })
      // The old copy is no longer referenced.
      if (m) for (let i = 0; i < m.chunks; i++) await chunk(m.version, i).delete().catch(() => {})
      return version
    },
  }
}
