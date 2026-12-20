/** Data model for Coach HQ. Dates are local ISO dates (YYYY-MM-DD); timestamps are ISO strings. */

export type ISODate = string

export const LEAD_STAGES = ['contacto', 'qualificado', 'proposta', 'a_pensar', 'cliente', 'perdido'] as const
export type LeadStage = (typeof LEAD_STAGES)[number]

export const STAGE_LABEL: Record<LeadStage, string> = {
  contacto: 'Contacto',
  qualificado: 'Qualificado',
  proposta: 'Proposta enviada',
  a_pensar: 'A pensar',
  cliente: 'Cliente',
  perdido: 'Perdido',
}

export const LEAD_ORIGINS = [
  'ig_comentario',
  'ig_dm',
  'outreach',
  'tiktok',
  'strava',
  'site',
  'referencia_noah',
  'outro',
] as const
export type LeadOrigin = (typeof LEAD_ORIGINS)[number]

export const ORIGIN_LABEL: Record<LeadOrigin, string> = {
  ig_comentario: 'IG comentário',
  ig_dm: 'IG DM',
  outreach: 'Outreach',
  tiktok: 'TikTok',
  strava: 'Strava',
  site: 'Site',
  referencia_noah: 'Referência Noah',
  outro: 'Outro',
}

export const PACKS = ['essential', 'coaching', 'season_pro', 'marmotte_ready', 'plano_pronto', 'grupo', 'guided_ride'] as const
export type Pack = (typeof PACKS)[number]

export const PACK_LABEL: Record<Pack, string> = {
  essential: 'Essential',
  coaching: '1:1 Coaching',
  season_pro: 'Season Pro',
  marmotte_ready: 'Marmotte Ready',
  plano_pronto: 'Plano Gran Fondo 12 sem.',
  grupo: 'Winter to Marmotte (grupo)',
  guided_ride: 'Guided ride',
}

export const PACK_PRICE: Record<Pack, number> = {
  essential: 59,
  coaching: 89,
  season_pro: 149,
  marmotte_ready: 990,
  plano_pronto: 39,
  grupo: 149,
  guided_ride: 69,
}

export type Lang = 'en' | 'pt'

/** One step of the automatic follow-up sequence that starts when a lead moves to "A pensar". */
export interface FollowupStep {
  day: 3 | 7 | 14
  due: ISODate
  doneAt?: string
}

export interface StageChange {
  stage: LeadStage
  at: string
}

export interface Lead {
  id: string
  name: string
  handle: string
  origin: LeadOrigin
  targetRace: string
  ftp?: number
  hoursPerWeek?: number
  goal2027: string
  suggestedPack?: Pack
  value?: number
  stage: LeadStage
  nextAction: string
  nextActionDate?: ISODate
  notes: string
  lang: Lang
  phone?: string
  stageHistory: StageChange[]
  thinkingSince?: ISODate
  sequence: FollowupStep[]
  createdAt: string
  updatedAt: string
}

export type LeadEventType = 'stage' | 'message' | 'note' | 'followup' | 'created'

export interface LeadEvent {
  id: string
  leadId: string
  at: string
  type: LeadEventType
  text: string
}

export const TEMPLATE_CATEGORIES = ['outreach', 'proposta', 'followup', 'objecao', 'preco', 'guided', 'parcerias'] as const
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number]

export const CATEGORY_LABEL: Record<TemplateCategory, string> = {
  outreach: 'Abertura',
  proposta: 'Proposta',
  followup: 'Follow-up',
  objecao: 'Objeções',
  preco: 'Preço',
  guided: 'Guided ride',
  parcerias: 'Parcerias',
}

export interface MessageTemplate {
  id: string
  /** Stable key used by code (e.g. the follow-up sequence picks "followup_d3"). */
  key: string
  category: TemplateCategory
  title: string
  en: string
  pt: string
  order: number
}

/** Smart rows in the daily checklist expand into extra content. */
export type RoutineKind = 'athletes' | 'followups' | 'outreach' | 'publish'

export interface RoutineItem {
  id: string
  time: string // HH:MM
  text: string
  /** 0 = domingo … 6 = sábado */
  days: number[]
  kind?: RoutineKind
  hint?: string
}

export interface ExtraTask {
  id: string
  time: string
  text: string
}

export interface DayLog {
  date: ISODate
  /** ids of checked items: routine ids, `ath:<athleteId>`, `extra:<id>` */
  done: string[]
  extras: ExtraTask[]
  /** DMs sent in the 13:00 outreach block */
  outreachCount?: number
}

export interface Athlete {
  id: string
  name: string
  pack?: Pack
  monthly?: number
  startDate?: ISODate
  targetRace: string
  ftpStart?: number
  ftpNow?: number
  weight?: number
  lastAnalysis?: ISODate
  nextCall?: ISODate
  notes: string
  paymentStatus: 'em_dia' | 'pendente' | 'atrasado' | 'n_a'
  active: boolean
  trainingPeaksUrl?: string
  phone?: string
}

export interface Setting {
  key: string
  value: unknown
}
