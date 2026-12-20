import { BACKUP_TABLES, type CoachDB } from '../db/db'
import { BACKUP_FORMAT, BACKUP_VERSION, importBackup, type Backup } from '../db/backup'

/** Settings that describe this device, not the business: never synced. */
export const LOCAL_SETTINGS = new Set(['lastBackup'])

/** All business data, read-only (unlike exportBackup, it does not touch lastBackup). */
export async function takeSnapshot(db: CoachDB): Promise<Backup> {
  const tables: Record<string, unknown[]> = {}
  for (const name of BACKUP_TABLES) {
    const rows = await db.table(name).toArray()
    tables[name] = name === 'settings' ? rows.filter((r) => !LOCAL_SETTINGS.has((r as { key: string }).key)) : rows
  }
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), tables }
}

/** Replace local data with a snapshot, keeping this device's own settings. */
export async function applySnapshot(db: CoachDB, snap: Backup): Promise<void> {
  const keep = (await db.settings.toArray()).filter((s) => LOCAL_SETTINGS.has(s.key))
  await importBackup(db, snap)
  if (keep.length) await db.settings.bulkPut(keep)
}
