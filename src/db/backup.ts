import { BACKUP_TABLES, type CoachDB } from './db'

export const BACKUP_FORMAT = 'coach-hq-backup'
export const BACKUP_VERSION = 1

export interface Backup {
  format: typeof BACKUP_FORMAT
  version: number
  exportedAt: string
  tables: Record<string, unknown[]>
}

export async function exportBackup(db: CoachDB): Promise<Backup> {
  const tables: Record<string, unknown[]> = {}
  for (const name of BACKUP_TABLES) tables[name] = await db.table(name).toArray()
  const exportedAt = new Date().toISOString()
  await db.settings.put({ key: 'lastBackup', value: exportedAt })
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt, tables }
}

export function parseBackup(json: string): Backup {
  const data = JSON.parse(json) as Partial<Backup>
  if (data.format !== BACKUP_FORMAT || typeof data.tables !== 'object' || !data.tables) {
    throw new Error('Ficheiro não é um backup da Coach HQ.')
  }
  if ((data.version ?? 0) > BACKUP_VERSION) throw new Error('Backup de uma versão mais recente da app.')
  return data as Backup
}

/** Replace all data with the backup's contents, in one transaction. */
export async function importBackup(db: CoachDB, backup: Backup): Promise<void> {
  const tables = BACKUP_TABLES.map((n) => db.table(n))
  await db.transaction('rw', tables, async () => {
    for (const name of BACKUP_TABLES) {
      const rows = backup.tables[name]
      await db.table(name).clear()
      if (Array.isArray(rows) && rows.length) await db.table(name).bulkPut(rows)
    }
  })
}

export function downloadJSON(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
