import { useEffect, useState } from 'react'
import { Button, Segmented, Sheet } from './ui'
import { copyText, useToast } from './toast'
import { waLink } from '../integrations/whatsapp'
import { fillTemplate, type TemplateVars } from '../domain/templates'
import type { Lang, MessageTemplate } from '../db/types'

export interface MessageSheetProps {
  template: MessageTemplate | null
  lang: Lang
  vars?: TemplateVars
  phone?: string
  onClose: () => void
  /** Shown as a third button, e.g. "Marcar D+3 enviado". */
  sentLabel?: string
  onSent?: (text: string) => void
}

/** Editable message before copying: placeholders like [tip] are filled in here. */
export function MessageSheet({ template, lang: initialLang, vars = {}, phone, onClose, sentLabel, onSent }: MessageSheetProps) {
  const toast = useToast()
  const [lang, setLang] = useState<Lang>(initialLang)
  const [text, setText] = useState('')

  useEffect(() => {
    setLang(initialLang)
  }, [initialLang, template])
  useEffect(() => {
    if (template) setText(fillTemplate(lang === 'pt' ? template.pt : template.en, vars))
    // vars is a fresh object each render; template + lang are what change the text
  }, [template, lang])

  const missing = text.match(/\[[^\]]+\]/g) ?? []

  return (
    <Sheet open={!!template} onClose={onClose} title={template?.title ?? ''}>
      <div className="space-y-3">
        <Segmented
          value={lang}
          onChange={setLang}
          options={[
            { value: 'en', label: 'EN' },
            { value: 'pt', label: 'PT' },
          ]}
        />
        <textarea
          aria-label="Mensagem"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          className="w-full rounded-xl border border-line bg-ink p-3 text-[16px] leading-relaxed focus:border-brand focus:outline-none"
        />
        {missing.length > 0 && <p className="text-sm text-warn">Falta preencher: {[...new Set(missing)].join(' ')}</p>}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="primary"
            onClick={async () => {
              toast((await copyText(text)) ? 'Copiado' : 'Não foi possível copiar')
            }}
          >
            Copiar
          </Button>
          <a
            href={waLink(text, phone)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#1f8f4a] px-4 text-[15px] font-semibold text-white active:opacity-80"
          >
            WhatsApp
          </a>
        </div>
        {onSent && (
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              onSent(text)
              onClose()
            }}
          >
            {sentLabel ?? 'Marcar como enviada'}
          </Button>
        )}
      </div>
    </Sheet>
  )
}
