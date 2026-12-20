import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import type { Lead, MessageTemplate } from '../../db/types'
import { dueLeads, dueStep, FOLLOWUP_TEMPLATE } from '../../domain/leads'
import { varsForLead } from '../../domain/templates'
import { markFollowupSent, logLeadEvent } from '../../db/repo'
import { useTemplateMap } from '../../app/hooks'
import { Button, Empty } from '../../components/ui'
import { MessageSheet } from '../../components/MessageSheet'
import { LeadCard } from './LeadBits'
import { useToast } from '../../components/toast'

/** Leads whose next action is due today or overdue, with the ready-made follow-up message. */
export function FollowupList({ today }: { today: string }) {
  const leads = useLiveQuery(() => db.leads.toArray(), [], [])
  const due = dueLeads(leads, today)
  const templates = useTemplateMap()
  const toast = useToast()
  const [open, setOpen] = useState<{ lead: Lead; template: MessageTemplate; day?: 3 | 7 | 14 } | null>(null)

  if (!due.length) return <Empty>Sem follow-ups para hoje 🎉</Empty>

  return (
    <div className="space-y-2">
      {due.map((lead) => {
        const step = dueStep(lead, today)
        const template = step ? templates[FOLLOWUP_TEMPLATE[step.day]] : undefined
        return (
          <div key={lead.id} className="space-y-2">
            <LeadCard lead={lead} today={today} />
            {step && template && (
              <Button variant="primary" className="w-full" onClick={() => setOpen({ lead, template, day: step.day })}>
                Mensagem D+{step.day}
              </Button>
            )}
          </div>
        )
      })}
      <MessageSheet
        template={open?.template ?? null}
        lang={open?.lead.lang ?? 'en'}
        vars={open ? varsForLead(open.lead) : {}}
        phone={open?.lead.phone}
        onClose={() => setOpen(null)}
        sentLabel={open?.day ? `Marcar D+${open.day} enviado` : undefined}
        onSent={async (text) => {
          if (!open) return
          if (open.day) await markFollowupSent(open.lead, open.day)
          await logLeadEvent(open.lead.id, 'message', text)
          toast('Registado')
        }}
      />
    </div>
  )
}
