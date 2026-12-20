import Dexie, { type EntityTable } from 'dexie'
import type { Athlete, DayLog, Lead, LeadEvent, MessageTemplate, RoutineItem, Setting } from './types'

export class CoachDB extends Dexie {
  leads!: EntityTable<Lead, 'id'>
  leadEvents!: EntityTable<LeadEvent, 'id'>
  templates!: EntityTable<MessageTemplate, 'id'>
  routineItems!: EntityTable<RoutineItem, 'id'>
  dayLogs!: EntityTable<DayLog, 'date'>
  athletes!: EntityTable<Athlete, 'id'>
  settings!: EntityTable<Setting, 'key'>

  constructor(name = 'coach-hq') {
    super(name)
    this.version(1).stores({
      leads: 'id, stage, origin, nextActionDate, createdAt',
      leadEvents: 'id, leadId, at',
      templates: 'id, &key, category, order',
      routineItems: 'id, time',
      dayLogs: 'date',
      athletes: 'id, active',
      settings: 'key',
    })
  }
}

export const db = new CoachDB()

/** Tables included in backups, in restore order. */
export const BACKUP_TABLES = ['leads', 'leadEvents', 'templates', 'routineItems', 'dayLogs', 'athletes', 'settings'] as const
