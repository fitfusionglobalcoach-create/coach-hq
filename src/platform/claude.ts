/**
 * The app also runs as a Claude artifact (build with `npm run build:artifact`).
 * There, data is kept in the artifact's private storage through `claude.use`.
 * Minimal types for the parts used here.
 */
export const IS_ARTIFACT = import.meta.env.VITE_TARGET === 'artifact'

export interface DocSnap {
  exists: boolean
  data(): Record<string, unknown> | undefined
  metadata: { fromCache: boolean; hasPendingWrites: boolean }
}

export interface DocRef {
  get(): Promise<DocSnap>
  set(data: Record<string, unknown>): Promise<void>
  delete(): Promise<void>
  acquire(o: { holder: string; ttlMs?: number }): Promise<{ acquired: boolean; expiresAt?: string }>
  onSnapshot(next: (s: DocSnap) => void, error?: (e: { code: string; message: string }) => void): () => void
}

export interface ClaudeDB {
  doc(path: string): DocRef
}

export interface ClaudeUser {
  id(): Promise<string | null>
}

export interface ClaudeDownloads {
  save(o: { filename: string; data: string | Blob }): Promise<unknown>
}

type Use = {
  (name: 'db'): Promise<ClaudeDB | null>
  (name: 'user'): Promise<ClaudeUser | null>
  (name: 'downloads'): Promise<ClaudeDownloads | null>
}

export function claudeUse(): Use | null {
  const c = (window as unknown as { claude?: { use?: Use } }).claude
  return c?.use ? c.use.bind(c) as Use : null
}

/** Waits up to `ms` for the platform to answer; null if it never does. */
export function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))])
}
