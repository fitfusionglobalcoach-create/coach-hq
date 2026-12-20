/**
 * Seed data from the real state of the business on 20 Dec 2026.
 * Only facts given by António are filled in; unknown numbers stay empty.
 */
import type { Athlete, Lead, MessageTemplate, RoutineItem } from './types'
import { changeStage, newLead } from '../domain/leads'
import type { CoachDB } from './db'

export const SEED_DATE = '2026-12-20'
const SEED_AT = '2026-12-20T12:00:00.000Z'

const WEEKDAYS = [1, 2, 3, 4, 5]

export const seedRoutine: RoutineItem[] = [
  { id: 'r-0800', time: '08:00', text: 'Rever treinos dos atletas no TrainingPeaks', days: WEEKDAYS, kind: 'athletes' },
  { id: 'r-0930', time: '09:30', text: 'Treino + gravar 3 clipes', days: WEEKDAYS, hint: 'Ver guiões. Microfone de lapela.' },
  { id: 'r-1200', time: '12:00', text: 'Editar o Reel educativo do dia', days: WEEKDAYS },
  { id: 'r-1300', time: '13:00', text: 'Outreach: 10 DMs personalizadas', days: WEEKDAYS, kind: 'outreach', hint: 'Comentários "stuck", quem gosta dos posts, grupos de ciclismo.' },
  { id: 'r-1400', time: '14:00', text: 'Follow-up: leads com data de hoje', days: WEEKDAYS, kind: 'followups' },
  { id: 'r-wed-1500', time: '15:00', text: 'Calls com atletas', days: [3] },
  { id: 'r-fri-1500', time: '15:00', text: 'Episódio / post Project 25', days: [5] },
  { id: 'r-1730', time: '17:30', text: 'Agendar/publicar: Reel IG 18h + TikTok 19h', days: WEEKDAYS, kind: 'publish', hint: 'Sexta: agendar também o conteúdo de sábado.' },
  { id: 'r-1815', time: '18:15', text: 'Responder comentários (30 min)', days: [0, ...WEEKDAYS] },
  { id: 'r-1900', time: '19:00', text: 'Strava: título e descrição em inglês na atividade do dia', days: [0, ...WEEKDAYS], hint: 'Uma lição por atividade.' },
  { id: 'r-2030', time: '20:30', text: 'Story: bastidores ou pergunta', days: WEEKDAYS },
  { id: 'r-sun-0900', time: '09:00', text: 'Análise semanal para cada atleta', days: [0], kind: 'athletes', hint: '"Todos os domingos os meus atletas recebem isto."' },
  { id: 'r-2100', time: '21:00', text: 'Fim do dia', days: [0, ...WEEKDAYS] },
]

export const seedAthletes: Athlete[] = [
  {
    id: 'a-jacob',
    name: 'Jacob',
    targetRace: '',
    ftpStart: 220,
    ftpNow: 300,
    notes: 'FTP 220 → 300 W em 3 meses. Pedala comigo em Lisboa. Melhor caso de conteúdo (o mais comentado).',
    paymentStatus: 'em_dia',
    active: true,
  },
  {
    id: 'a-hugo',
    name: 'Hugo',
    targetRace: 'Leiria, Douro, Torres Vedras',
    notes: '+30 W. Provas: Leiria, Douro, Torres Vedras. Preencher FTP inicial/atual.',
    paymentStatus: 'em_dia',
    active: true,
  },
  {
    id: 'a-igor',
    name: 'Igor',
    targetRace: 'Gran fondos',
    notes: 'De top 100 a ganhar gran fondos. Confirmar se ainda está ativo.',
    paymentStatus: 'n_a',
    active: false,
  },
]

function lead(partial: Partial<Lead> & Pick<Lead, 'name'>): Lead {
  return newLead({ origin: 'ig_dm', ...partial }, SEED_AT)
}

export function seedLeads(): Lead[] {
  const guilherme = changeStage(
    lead({ id: 'l-guilherme', name: 'Guilherme R.', lang: 'pt', notes: 'Disse que ia pensar (DM 20 dez).' }),
    'a_pensar',
    SEED_DATE,
    SEED_AT,
  )
  const rogerio = changeStage(
    lead({ id: 'l-rogerio', name: 'Rogério N.', lang: 'pt', notes: '"Quando estiver pronto" (DM 20 dez).' }),
    'a_pensar',
    SEED_DATE,
    SEED_AT,
  )
  return [
    lead({
      id: 'l-ricardo',
      name: 'Ricardo D.',
      lang: 'en',
      stage: 'proposta',
      nextAction: 'Vai começar: passar para o WhatsApp e enviar onboarding',
      nextActionDate: SEED_DATE,
      notes: 'Espanha. Vai começar, falar pelo WhatsApp.',
    }),
    guilherme,
    rogerio,
    lead({
      id: 'l-bruno',
      name: 'Bruno P.',
      lang: 'pt',
      stage: 'qualificado',
      targetRace: 'Granfondo Torres Vedras',
      nextAction: 'Enviar proposta (resumo + pack + 2 vagas em janeiro)',
      nextActionDate: SEED_DATE,
      notes: 'Objetivo: granfondo Torres Vedras.',
    }),
    lead({
      id: 'l-cristiano',
      name: 'Cristiano M.',
      lang: 'pt',
      stage: 'contacto',
      nextAction: 'Qualificar: FTP, horas/semana, objetivo 2027',
      nextActionDate: SEED_DATE,
      notes: 'Pediu ajuda.',
    }),
    lead({
      id: 'l-michalik',
      name: 'Michalik B.',
      lang: 'en',
      stage: 'proposta',
      nextAction: 'Ver se preencheu o form / marcar call',
      nextActionDate: '2026-12-22',
      notes: 'Enviei form e proposta de call.',
    }),
    lead({
      id: 'l-matej',
      name: 'Matěj V.',
      lang: 'en',
      stage: 'proposta',
      nextAction: 'Ver se preencheu o form',
      nextActionDate: '2026-12-22',
      notes: 'Enviei form.',
    }),
  ].map((l) => ({ ...l, stageHistory: l.stageHistory.length ? l.stageHistory : [{ stage: l.stage, at: SEED_AT }] }))
}

type T = Omit<MessageTemplate, 'id' | 'order'>

const templates: T[] = [
  {
    key: 'outreach_open',
    category: 'outreach',
    title: 'Abertura outreach',
    en: "Hey! Saw your '[comment]' comment 👀 Quick one: what's your FTP right now, how many hours a week do you ride, and what's your goal for 2027? I'll tell you what I'd change first.",
    pt: 'Olá! Vi o teu comentário "[comment]" 👀 Pergunta rápida: qual é o teu FTP agora, quantas horas por semana pedalas e qual é o teu objetivo para 2027? Digo-te o que mudava primeiro.',
  },
  {
    key: 'outreach_like',
    category: 'outreach',
    title: 'Abertura: gostou de um post',
    en: "Hey [name]! Thanks for the like on the [topic] post 🙌 Curious: what are you training for in 2027? Tell me your FTP and hours a week and I'll tell you the first thing I'd change.",
    pt: 'Olá [name]! Obrigado pelo like no post sobre [topic] 🙌 Curiosidade: para que estás a treinar em 2027? Diz-me o teu FTP e horas por semana e digo-te a primeira coisa que mudava.',
  },
  {
    key: 'proposal',
    category: 'proposta',
    title: 'Qualificação → proposta',
    en: "Thanks [name]! Here's what I'd change first: [fix].\n\nFor [prova] I'd recommend [pack]: weekly plan in watts, weekly review and direct WhatsApp with me.\n\nI have 2 spots starting 1 January. Want one?",
    pt: 'Obrigado [name]! O que eu mudava primeiro: [fix].\n\nPara [prova] recomendo o [pack]: plano semanal em watts, review semanal e WhatsApp direto comigo.\n\nTenho 2 vagas a começar a 1 de janeiro. Queres uma?',
  },
  {
    key: 'followup_d3',
    category: 'followup',
    title: 'Follow-up D+3',
    en: 'Hey [name], did you get a chance to think about it? Happy to jump on a 10-min call.',
    pt: 'Olá [name], já tiveste oportunidade de pensar? Se quiseres fazemos uma call de 10 minutos.',
  },
  {
    key: 'followup_d7',
    category: 'followup',
    title: 'Follow-up D+7 (valor)',
    en: "Hey [name], one thing that will help for [prova] whatever you decide: [tip]. Let me know how it goes 💪",
    pt: 'Olá [name], uma coisa que te vai ajudar para [prova], decidas o que decidires: [tip]. Depois diz-me como correu 💪',
  },
  {
    key: 'followup_d14',
    category: 'followup',
    title: 'Follow-up D+14',
    en: 'Last spots for January — want me to save one for you?',
    pt: 'Últimas vagas para janeiro — queres que te guarde uma?',
  },
  {
    key: 'has_coach',
    category: 'objecao',
    title: '"Já tenho treinador"',
    en: "Totally fair! If you ever want a second opinion on your plan, I'm here. Good luck at [prova] 💪",
    pt: 'Faz todo o sentido! Se algum dia quiseres uma segunda opinião sobre o teu plano, estou aqui. Boa sorte em [prova] 💪',
  },
  {
    key: 'price',
    category: 'preco',
    title: 'Preço',
    en: "Most riders start with 1:1 Coaching. If budget's tight, Essential gives you the full plan in 4-week blocks.",
    pt: 'A maioria começa com o 1:1 Coaching. Se o orçamento estiver apertado, o Essential dá-te o plano completo em blocos de 4 semanas.',
  },
  {
    key: 'guided_ride',
    category: 'guided',
    title: 'Guided ride (turistas)',
    en: "Hi [name]! Happy to ride with you 🚴 Private guided ride Algés → Cascais → Algés: ~40 km along the coast, about 2 hours with a coffee stop. €69 per person. Which day works for you?",
    pt: 'Olá [name]! Fico contente por pedalar contigo 🚴 Guided ride privado Algés → Cascais → Algés: ~40 km junto ao mar, cerca de 2 horas com paragem para café. €69 por pessoa. Que dia te dá jeito?',
  },
  {
    key: 'partner_teamd',
    category: 'parcerias',
    title: 'TeamD (founding ambassador)',
    en: "Hi! Thanks for the invite to be a founding ambassador — I'm in. Happy to test it over the next 2-3 weeks and share honest feedback with my athletes and followers. What do you need from me to get started?",
    pt: 'Olá! Obrigado pelo convite para founding ambassador — aceito. Testo nas próximas 2-3 semanas e partilho feedback honesto com os meus atletas e seguidores. O que precisam de mim para começar?',
  },
  {
    key: 'partner_tom',
    category: 'parcerias',
    title: 'Tom Veraart (desconto)',
    en: 'Hi Tom! Thanks for the discount offer. Could you send me the code and the terms? I\'ll share it with my athletes where it makes sense.',
    pt: 'Olá Tom! Obrigado pela oferta de desconto. Podes enviar-me o código e as condições? Partilho com os meus atletas quando fizer sentido.',
  },
  {
    key: 'partner_noah',
    category: 'parcerias',
    title: 'Noah Alfrink (referral 20%)',
    en: "Hey Noah! Deal: for every athlete you send my way you get 20% of their first month. Just tell them to mention your name when they message me and I'll track it 🤝",
    pt: 'Olá Noah! Combinado: por cada atleta que me enviares recebes 20% do primeiro mês. Diz-lhes para mencionarem o teu nome quando me escreverem e eu registo 🤝',
  },
]

export const seedTemplates: MessageTemplate[] = templates.map((t, i) => ({ ...t, id: `t-${t.key}`, order: i }))

export async function seedIfEmpty(db: CoachDB): Promise<boolean> {
  const seeded = await db.settings.get('seeded')
  if (seeded?.value) return false
  await db.transaction('rw', [db.leads, db.templates, db.routineItems, db.athletes, db.settings, db.leadEvents], async () => {
    const leads = seedLeads()
    await db.leads.bulkPut(leads)
    await db.leadEvents.bulkPut(
      leads.map((l) => ({ id: `e-seed-${l.id}`, leadId: l.id, at: SEED_AT, type: 'created' as const, text: 'Importado das DMs de 20 dez' })),
    )
    await db.templates.bulkPut(seedTemplates)
    await db.routineItems.bulkPut(seedRoutine)
    await db.athletes.bulkPut(seedAthletes)
    await db.settings.put({ key: 'seeded', value: SEED_AT })
    await db.settings.put({ key: 'msgLang', value: 'en' })
  })
  return true
}
