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
export type RoutineKind = 'athletes' | 'followups' | 'outreach' | 'publish' | 'record'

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
  /** Autorizou usar os números/caso em conteúdo */
  contentConsent?: boolean
  /** Meses entre FTP inicial e atual, quando se sabe (para o título do caso) */
  ftpMonths?: number
  /** Data em que deixou de ser atleta (para o churn) */
  endDate?: ISODate
}

export interface Setting {
  key: string
  value: unknown
}

/* ───────────── Fase 2: conteúdo ───────────── */

export const PILLARS = ['resultados', 'educativo', 'project25', 'bastidores', 'pros'] as const
export type Pillar = (typeof PILLARS)[number]

export const PILLAR_LABEL: Record<Pillar, string> = {
  resultados: 'Resultados de atletas',
  educativo: 'Educativo com pergunta',
  project25: 'Project 25',
  bastidores: 'Bastidores / vida',
  pros: 'Análise de profissionais',
}

export const PILLAR_SHORT: Record<Pillar, string> = {
  resultados: 'Resultados',
  educativo: 'Educativo',
  project25: 'P25',
  bastidores: 'Bastidores',
  pros: 'Pros',
}

/** Weekly target per pillar, counted on Instagram pieces (Reels + carrosséis). */
export const PILLAR_QUOTA: Record<Pillar, [number, number]> = {
  resultados: [2, 2],
  educativo: [3, 3],
  project25: [2, 2],
  bastidores: [1, 2],
  pros: [1, 1],
}

export const PLATFORMS = ['ig', 'tiktok', 'youtube', 'strava'] as const
export type Platform = (typeof PLATFORMS)[number]
export const PLATFORM_LABEL: Record<Platform, string> = { ig: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', strava: 'Strava' }

export const FORMATS = ['reel', 'carrossel', 'story', 'video', 'episodio', 'post'] as const
export type Format = (typeof FORMATS)[number]
export const FORMAT_LABEL: Record<Format, string> = {
  reel: 'Reel',
  carrossel: 'Carrossel',
  story: 'Story',
  video: 'Vídeo',
  episodio: 'Episódio',
  post: 'Post',
}

export const SLOT_STATUSES = ['ideia', 'guiao', 'gravado', 'editado', 'agendado', 'publicado'] as const
export type SlotStatus = (typeof SLOT_STATUSES)[number]
export const STATUS_LABEL: Record<SlotStatus, string> = {
  ideia: 'Ideia',
  guiao: 'Guião',
  gravado: 'Gravado',
  editado: 'Editado',
  agendado: 'Agendado',
  publicado: 'Publicado',
}

export interface SlotMetrics {
  views?: number
  comments?: number
  followers?: number
  dms?: number
}

export interface ContentSlot {
  id: string
  date: ISODate
  time: string
  platform: Platform
  format: Format
  pillar?: Pillar
  status: SlotStatus
  title: string
  hookId?: string
  scriptId?: string
  /** TikTok slot that reposts the IG Reel of the same day */
  repostOf?: string
  metrics: SlotMetrics
  notes: string
}

export interface Hook {
  id: string
  text: string
  pillar?: Pillar
  uses: number
  order: number
}

export interface Script {
  id: string
  title: string
  platform: string
  pillar?: Pillar
  onScreen: string
  shots: string[]
  cta: string
  note?: string
  order: number
}

/* ───────────── Fase 2: atletas ───────────── */

export interface FtpTest {
  id: string
  athleteId: string
  date: ISODate
  ftp: number
  weight?: number
}

export const WEEK_CHECKS = ['rever', 'ajustar', 'analise', 'mensagem'] as const
export type WeekCheck = (typeof WEEK_CHECKS)[number]
export const WEEK_CHECK_LABEL: Record<WeekCheck, string> = {
  rever: 'Rever treinos',
  ajustar: 'Ajustar plano',
  analise: 'Análise de domingo',
  mensagem: 'Mensagem',
}

export interface AthleteWeek {
  /** `${athleteId}:${weekStart}` */
  id: string
  athleteId: string
  weekStart: ISODate
  checks: WeekCheck[]
}

export interface Testimonial {
  id: string
  athleteId: string
  text: string
  videoUrl?: string
  authorized: boolean
  authorizedAt?: ISODate
  /** onde pode ser usado: site, instagram, anúncios… */
  scope: string
  createdAt: string
}

/* ───────────── Fase 3: produtos e finanças ───────────── */

export type ProductKind = 'subscricao' | 'unico' | 'afiliado' | 'futuro'
export const PRODUCT_KIND_LABEL: Record<ProductKind, string> = {
  subscricao: 'Subscrição',
  unico: 'Pagamento único',
  afiliado: 'Parceria / afiliado',
  futuro: 'Futuro',
}

export interface Product {
  id: string
  name: string
  kind: ProductKind
  price?: number
  /** "/mês", "/pessoa", "" */
  unit: string
  /** Vagas (capacidade); undefined = sem limite */
  spots?: number
  description: string
  /** Pack used by athletes/leads that maps to this product */
  pack?: Pack
  order: number
}

export interface RevenueEntry {
  id: string
  date: ISODate
  productId: string
  amount: number
  athleteId?: string
  note: string
}

/* ───────────── Fase 3: Project 25 ───────────── */

export interface Race {
  id: string
  name: string
  /** Exact date when known */
  date?: ISODate
  /** "2027-05" when only the month is known */
  month: string
  place: string
  target?: boolean
  note: string
}

export const EPISODE_STAGES = ['ideia', 'gravacao', 'edicao', 'publicado'] as const
export type EpisodeStage = (typeof EPISODE_STAGES)[number]
export const EPISODE_STAGE_LABEL: Record<EpisodeStage, string> = {
  ideia: 'Ideia',
  gravacao: 'Gravação',
  edicao: 'Edição',
  publicado: 'Publicado',
}

export interface Episode {
  id: string
  number: number
  title: string
  stage: EpisodeStage
  publishDate?: ISODate
  views?: number
  notes: string
}

export interface P25Week {
  /** Monday of the week */
  weekStart: ISODate
  weight?: number
  ftp?: number
  hours?: number
  km?: number
  notes: string
}

/* ───────────── Listas de tarefas (correções, lançamento) ───────────── */

export type TaskList = 'fixes' | 'p25launch'

export interface Task {
  id: string
  list: TaskList
  text: string
  area: string
  priority?: 'alta' | 'normal'
  done: boolean
  doneAt?: string
  order: number
}
