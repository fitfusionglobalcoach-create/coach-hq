import type { Lang, Lead, MessageTemplate } from '../db/types'

export type TemplateVars = Record<string, string | undefined>

/**
 * Fill `[name]`-style placeholders. Unknown or empty values stay as `[name]`
 * so it is obvious what still needs editing before sending.
 */
export function fillTemplate(text: string, vars: TemplateVars): string {
  return text.replace(/\[([a-zA-Zçã_]+)\]/g, (match, key: string) => {
    const v = vars[key]
    return v && v.trim() ? v.trim() : match
  })
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? ''
}

export function varsForLead(lead: Lead): TemplateVars {
  return {
    name: firstName(lead.name),
    nome: firstName(lead.name),
    prova: lead.targetRace || undefined,
    race: lead.targetRace || undefined,
  }
}

export function templateText(t: MessageTemplate, lang: Lang): string {
  return lang === 'pt' ? t.pt : t.en
}
