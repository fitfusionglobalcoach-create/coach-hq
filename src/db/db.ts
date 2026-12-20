import Dexie, { type EntityTable } from 'dexie'
import type {
  Athlete,
  AthleteWeek,
  ContentSlot,
  DayLog,
  FtpTest,
  Hook,
  Lead,
  LeadEvent,
  MessageTemplate,
  RoutineItem,
  Script,
  Setting,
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
    this.version(2).stores({
      contentSlots: 'id, date, status, pillar, platform',
      hooks: 'id, order, pillar',
      scripts: 'id, order',
      ftpTests: 'id, athleteId, date',
      athleteWeeks: 'id, athleteId, weekStart',
      testimonials: 'id, athleteId',
    })
  }
}

export const db = new CoachDB()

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
] as const
