/**
 * Seed data from the real state of the business on 20 Dec 2026.
 * Only facts given by António are filled in; unknown numbers stay empty.
 */
import type { Athlete, Episode, Hook, Lead, MessageTemplate, Pillar, Product, Race, RoutineItem, Script, Task } from './types'
import { changeStage, newLead } from '../domain/leads'
import type { CoachDB } from './db'

export const SEED_DATE = '2026-12-20'
const SEED_AT = '2026-12-20T12:00:00.000Z'

const WEEKDAYS = [1, 2, 3, 4, 5]

export const seedRoutine: RoutineItem[] = [
  { id: 'r-0800', time: '08:00', text: 'Rever treinos dos atletas no TrainingPeaks', days: WEEKDAYS, kind: 'athletes' },
  { id: 'r-0930', time: '09:30', text: 'Treino + gravar 3 clipes', days: WEEKDAYS, kind: 'record', hint: 'Microfone de lapela.' },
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
    ftpMonths: 3,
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

/* ───────────── Fase 2 ───────────── */

const hookList: [string, Pillar][] = [
  ['Stuck at 250 W? Read this.', 'educativo'],
  ["You don't need more hours. You need these 3 sessions.", 'educativo'],
  ["Why your FTP isn't going up (and it's not the hours).", 'educativo'],
  ['I coach people with a job, a family and a gran fondo.', 'bastidores'],
  ['If you only have 6 hours a week, do this.', 'educativo'],
  ["One hard session a week. That's it.", 'educativo'],
  ["How I'd train for La Marmotte on 8 hours a week.", 'project25'],
  ["My athlete gained 80 W in 3 months. Here's the plan.", 'resultados'],
  ["Comment your FTP and hours — I'll tell you what I'd change first.", 'educativo'],
  ['Winter is where races are won.', 'educativo'],
  ["Pros do this in winter. You don't.", 'pros'],
  ['Day 1 of a new block.', 'project25'],
  ['I broke my own plan.', 'project25'],
  ['What 7 W/kg actually looks like.', 'pros'],
]

export const seedHooks: Hook[] = hookList.map(([text, pillar], i) => ({ id: `h-${i + 1}`, text, pillar, uses: 0, order: i }))

const MIC = 'Usar microfone de lapela.'

const scriptList: Omit<Script, 'id' | 'order'>[] = [
  {
    title: 'Caso de atleta (antes/depois em watts)',
    platform: 'IG Reel + TikTok',
    pillar: 'resultados',
    onScreen: '[Nome]: [antes] → [depois] W in [N] months',
    shots: [
      'Hook a falar para a câmara com o número no ecrã (2 s)',
      'Gravação de ecrã: gráfico de FTP no TrainingPeaks (antes)',
      'Pedalar com o atleta / rolo (b-roll, 3 s)',
      'As 3 mudanças em texto: 1… 2… 3…',
      'Número final grande + cara do atleta (com autorização)',
    ],
    cta: "Comment your FTP and hours — I'll tell you what I'd change first.",
  },
  {
    title: 'Erro comum + correção',
    platform: 'IG Reel + TikTok',
    pillar: 'educativo',
    onScreen: 'Stop doing this ❌ → Do this ✅',
    shots: ['Mostrar o erro (zona 3 em todos os treinos, sem descanso…)', 'Porque é que trava o FTP (1 frase)', 'A correção, com um exemplo de treino', 'Resultado esperado em 4–6 semanas'],
    cta: 'Are you making this mistake? Comment YES or NO.',
  },
  {
    title: 'Treino do dia explicado (rolo/estrada)',
    platform: 'IG Reel + TikTok',
    pillar: 'educativo',
    onScreen: "Today's session: [treino] — here's why",
    shots: ['Plano geral no rolo/estrada + texto com o treino', 'Close no ciclocomputador (watts, cadência)', 'Explicar o objetivo em 1 frase (a pedalar)', 'Fim: como te sentiste / RPE'],
    cta: "Want the full session? Comment 'SESSION' and I'll send it.",
  },
  {
    title: 'Project 25 — semana X',
    platform: 'IG Reel + YouTube Short',
    pillar: 'project25',
    onScreen: 'Project 25 · Week [X] · [W] W · [kg] kg',
    shots: ['Balança + número (peso real)', 'Melhor treino da semana (drone DJI Neo 2 se der)', 'Horas e km da semana em texto', 'O que correu mal / o que aprendi', 'Contagem decrescente para a próxima prova'],
    cta: 'What should I change next week? Comment below.',
  },
  {
    title: 'Análise de profissional',
    platform: 'IG Reel + TikTok',
    pillar: 'pros',
    onScreen: '7.0 W/kg for 40 min — what [pro] does vs what you need',
    shots: ['Imagem/clip da prova (citar fonte)', 'O número em contexto (W/kg, duração)', 'Tradução para amador: o que isto significa para ti', 'Uma coisa que podes copiar'],
    cta: 'What would you ask [pro] about training? Comment it.',
  },
  {
    title: 'Pergunta do seguidor',
    platform: 'IG Reel + TikTok',
    pillar: 'educativo',
    onScreen: 'Responder ao comentário de @[user]',
    shots: ['Comentário em ecrã (função "responder com vídeo")', 'Resposta direta a falar para a câmara', 'Exemplo concreto / treino', 'Convite para mais perguntas'],
    cta: "Drop your question — I'll answer the best one tomorrow.",
  },
  {
    title: 'Equipamento essencial',
    platform: 'TikTok + IG Reel',
    pillar: 'bastidores',
    onScreen: 'Cyclist essentials 🚴',
    shots: ['Flat lay do equipamento (top-down)', 'Um item por plano, 1 s cada, com texto', 'O item mais subestimado no fim'],
    cta: "What's missing from my list? Comment it.",
    note: 'Formato que fez 1,3K no TikTok.',
  },
  {
    title: 'Falar para a câmara',
    platform: 'TikTok + IG Reel',
    pillar: 'educativo',
    onScreen: '[Hook em texto grande]',
    shots: ['Plano fixo, olhos na câmara, 1 ideia só', 'Cortes rápidos a cada frase', 'Texto a reforçar a frase-chave'],
    cta: 'Comment your FTP and hours — I\'ll tell you what I\'d change first.',
    note: 'Formato do vídeo de 12K no TikTok.',
  },
]

export const seedScripts: Script[] = scriptList.map((s, i) => ({ ...s, note: [s.note, MIC].filter(Boolean).join(' '), id: `s-${i + 1}`, order: i }))

export const SEED_VERSION = 3

async function seedV2(db: CoachDB) {
  await db.transaction('rw', [db.hooks, db.scripts, db.routineItems, db.athletes], async () => {
    if ((await db.hooks.count()) === 0) await db.hooks.bulkPut(seedHooks)
    if ((await db.scripts.count()) === 0) await db.scripts.bulkPut(seedScripts)
    await db.routineItems.update('r-0930', { kind: 'record', hint: 'Microfone de lapela.' })
    const jacob = await db.athletes.get('a-jacob')
    if (jacob && jacob.ftpMonths == null) await db.athletes.update('a-jacob', { ftpMonths: 3 })
  })
}

/** Seeds a fresh database and upgrades older seeds (e.g. adds hooks/guiões for Fase 2). */
export async function runSeeds(db: CoachDB): Promise<void> {
  await seedIfEmpty(db)
  const v = ((await db.settings.get('seedVersion'))?.value as number) ?? 1
  if (v < 2) await seedV2(db)
  if (v < 3) await seedV3(db)
  await db.settings.put({ key: 'seedVersion', value: SEED_VERSION })
}

/* ───────────── Fase 3 ───────────── */

export const seedProducts: Product[] = [
  { id: 'essential', pack: 'essential', name: 'Essential', kind: 'subscricao', price: 59, unit: '/mês', description: 'Plano em blocos de 4 semanas, zonas, review a cada 2 semanas, WhatsApp 48h.' },
  { id: 'coaching', pack: 'coaching', name: '1:1 Coaching', kind: 'subscricao', price: 89, unit: '/mês', description: 'Plano semanal em watts, review semanal, plano de força, call mensal, WhatsApp direto.' },
  { id: 'season_pro', pack: 'season_pro', name: 'Season Pro', kind: 'subscricao', price: 149, unit: '/mês', description: 'Tudo + call semanal, nutrição, estratégia de prova, pedaladas juntos em Lisboa.' },
  { id: 'marmotte_ready', pack: 'marmotte_ready', name: 'Marmotte Ready', kind: 'unico', price: 990, unit: '', spots: 5, description: '16 semanas Season Pro + 1 dia a pedalar comigo + estratégia de prova.' },
  { id: 'plano_pronto', pack: 'plano_pronto', name: 'Plano Gran Fondo 12 semanas', kind: 'unico', price: 39, unit: '', description: 'PDF / TrainingPeaks. Para principiantes — não usa o meu tempo.' },
  { id: 'grupo', pack: 'grupo', name: 'Winter to Marmotte (grupo)', kind: 'unico', price: 149, unit: '/pessoa', description: 'Programa de grupo de 12 semanas, por turmas.' },
  { id: 'guided_ride', pack: 'guided_ride', name: 'Guided ride Lisboa', kind: 'unico', price: 69, unit: '/pessoa', description: 'Algés → Cascais → Algés, ~40 km, privado. Listar em plataformas de experiências.' },
  { id: 'camp', name: 'Camp Serra da Estrela (3 dias)', kind: 'unico', price: 390, unit: '/pessoa', description: 'Camp de verão — só se compensar.' },
  { id: 'parcerias', name: 'Parcerias / afiliados', kind: 'afiliado', unit: '', description: 'TeamD (founding ambassador), Tom Veraart (desconto), Noah Alfrink (20% do 1.º mês por atleta).' },
  { id: 'app', name: 'App para atletas', kind: 'futuro', unit: '', description: 'A minha app para atletas, e depois para outros treinadores.' },
].map((p, i) => ({ ...p, order: i }) as Product)

export const seedRaces: Race[] = [
  { id: 'r-epic', name: 'Epic Gran Canaria', date: '2027-02-12', month: '2027-02', place: 'Gran Canaria', note: '' },
  { id: 'r-strade', name: 'Strade Bianche (Gran Fondo)', date: '2027-03-07', month: '2027-03', place: 'Siena', note: '' },
  { id: 'r-eurobec', name: 'Eurobec Granfondo', date: '2027-04-11', month: '2027-04', place: '', note: '' },
  { id: 'r-sierra', name: 'Sierra Nevada Límite', month: '2027-05', place: 'Granada', note: 'Confirmar data.' },
  { id: 'r-mediotejo', name: 'Granfondo Médio Tejo', month: '2027-05', place: 'Portugal', note: 'Confirmar data.' },
  { id: 'r-geres', name: 'Gerês Granfondo', month: '2027-06', place: 'Gerês', note: 'Confirmar data.' },
  { id: 'r-marmotte', name: 'La Marmotte', date: '2027-06-27', month: '2027-06', place: 'Alpes', target: true, note: 'Prova-alvo. Data a confirmar (27 jun ou julho).' },
]

export const seedEpisodes: Episode[] = [
  { id: 'ep-1', number: 1, title: 'Project 25 — Episódio 1', stage: 'edicao', publishDate: '2027-01-01', notes: 'Pronto. Publicar a 1 jan com o trailer (Reel) e o carrossel "7 races 2027".' },
]

const fixes: [string, string, 'alta' | 'normal'][] = [
  ['Desligar o site antigo antonio-mateus.netlify.app (afirmações falsas: +1000 atletas, campeões nacionais, 6 W/kg, testemunho inventado)', 'Site', 'alta'],
  ['"Ex-pro cyclist" → "Ex-U23 racer (Spain)" no Instagram', 'Instagram', 'alta'],
  ['"Ex-pro" → "Ex-U23 racer (Spain)" no TikTok', 'TikTok', 'alta'],
  ['Site (hero): "Ex-pro racer. Certified coach." → "Raced U23 in Spain. Certified coach."', 'Site', 'alta'],
  ['TikTok: corrigir "antoniomateu_cc" → "antoniomateus_cc" na bio', 'TikTok', 'alta'],
  ['Acabar com as capas "Train smarter with ANTONIO MATEUS"', 'Instagram', 'normal'],
  ['Reduzir "a seguir" de 1.800', 'Instagram', 'normal'],
  ['Bio IG com CTA claro + oferta grátis ("Free FTP plan 👇") — subir toques no link acima de 3%', 'Instagram', 'normal'],
  ['Destaques: Results, Packs, Project 25, FAQ', 'Instagram', 'normal'],
  ['Site: mostrar "from €59"', 'Site', 'normal'],
  ['Site: secção de resultados com Jacob / Hugo / Igor (com autorização)', 'Site', 'normal'],
  ['Site: formulário curto', 'Site', 'normal'],
  ['Strava: títulos e descrições em inglês', 'Strava', 'normal'],
  ['Comprar microfone de lapela', 'Equipamento', 'normal'],
  ['Remover do TikTok o vídeo "Come on bike ride with me" (bib branco sem camisola)', 'TikTok', 'normal'],
]

const launch = ['Trailer Reel (1 jan)', 'Episódio 1 no YouTube (1 jan)', 'Carrossel "7 races 2027" (1 jan)']

export const seedTasks: Task[] = [
  ...fixes.map(([text, area, priority], i) => ({ id: `fix-${i + 1}`, list: 'fixes' as const, text, area, priority, done: false, order: i })),
  ...launch.map((text, i) => ({ id: `launch-${i + 1}`, list: 'p25launch' as const, text, area: 'Project 25', done: false, order: i })),
]

async function seedV3(db: CoachDB) {
  await db.transaction('rw', [db.products, db.races, db.episodes, db.tasks], async () => {
    if ((await db.products.count()) === 0) await db.products.bulkPut(seedProducts)
    if ((await db.races.count()) === 0) await db.races.bulkPut(seedRaces)
    if ((await db.episodes.count()) === 0) await db.episodes.bulkPut(seedEpisodes)
    if ((await db.tasks.count()) === 0) await db.tasks.bulkPut(seedTasks)
  })
}
