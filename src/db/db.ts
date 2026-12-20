import Dexie, { type DexieOptions, type EntityTable } from 'dexie'
import type {
  Athlete,
  AthleteWeek,
  ContentSlot,
  DayLog,
  Episode,
  FtpTest,
  Hook,
  Lead,
  LeadEvent,
  MessageTemplate,
  P25Week,
  Product,
  Race,
  RevenueEntry,
  RoutineItem,
  Script,
  Setting,
  Task,
  Testimonial,
} from './types'

export class CoachDB extends Dexie {
  leads!: EntityTable<Lead, 'id'>
  leadEvents!: EntityTable<LeadEvent, 'id'>
  templates!: EntityTable<MessageTemplate, 'id'>
  routineItems!: EntityTable<RoutineItem, 'id'>
  dayLogs!: EntityTable<DayLog, 'date'>
  athletes!: EntityTable<Athlete, 'id'>
  settings!: EntityTable<Setting, 'key'>
  contentSlots!: EntityTable<ContentSlot, 'id'>
  hooks!: EntityTable<Hook, 'id'>
  scripts!: EntityTable<Script, 'id'>
  ftpTests!: EntityTable<FtpTest, 'id'>
  athleteWeeks!: EntityTable<AthleteWeek, 'id'>
  testimonials!: EntityTable<Testimonial, 'id'>
  products!: EntityTable<Product, 'id'>
  revenue!: EntityTable<RevenueEntry, 'id'>
  races!: EntityTable<Race, 'id'>
  episodes!: EntityTable<Episode, 'id'>
  p25Weeks!: EntityTable<P25Week, 'weekStart'>
  tasks!: EntityTable<Task, 'id'>

  constructor(name = 'coach-hq', options?: DexieOptions) {
    super(name, options)
    this.version(1).stores({
      leads: 'id, stage, origin, nextActionDate, createdAt',
      leadEvents: 'id, leadId, at',
      templates: 'id, &key, category, order',
      routineItems: 'id, time',
      dayLogs: 'date',
      athletes: 'id, active',
      settings: 'key',
    })
    this.version(2).stores({
      contentSlots: 'id, date, status, pillar, platform',
      hooks: 'id, order, pillar',
      scripts: 'id, order',
      ftpTests: 'id, athleteId, date',
      athleteWeeks: 'id, athleteId, weekStart',
      testimonials: 'id, athleteId',
    })
    this.version(3).stores({
      products: 'id, order',
      revenue: 'id, date, productId, athleteId',
      races: 'id, date, month',
      episodes: 'id, number',
      p25Weeks: 'weekStart',
      tasks: 'id, list, order',
    })
  }
}

/** The app's database. A live binding: openDatabase() may swap it before the app renders. */
export let db = new CoachDB()

/**
 * Use the browser's IndexedDB when it works. Some embedded frames (such as a
 * sandboxed artifact) refuse it: there the app runs on an in-memory copy and
 * relies on sync to keep the data.
 */
export async function openDatabase(): Promise<'indexeddb' | 'memory'> {
  try {
    await db.open()
    return 'indexeddb'
  } catch {
    const { indexedDB, IDBKeyRange } = await import('fake-indexeddb')
    // Dexie still reads the global while opening; where the browser blocks it
    // (the getter throws), put the in-memory one in its place.
    try {
      Object.defineProperty(globalThis, 'indexedDB', { value: indexedDB, configurable: true, writable: true })
    } catch {
      /* leave it */
    }
    db = new CoachDB('coach-hq', { indexedDB, IDBKeyRange })
    await db.open()
    return 'memory'
  }
}

/** Tables included in backups, in restore order. */
export const BACKUP_TABLES = [
  'leads',
  'leadEvents',
  'templates',
  'routineItems',
  'dayLogs',
  'athletes',
  'settings',
  'contentSlots',
  'hooks',
  'scripts',
  'ftpTests',
  'athleteWeeks',
  'testimonials',
  'products',
  'revenue',
  'races',
  'episodes',
  'p25Weeks',
  'tasks',
] as const
