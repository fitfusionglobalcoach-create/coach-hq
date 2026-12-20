import { useState } from 'react'
import { CATEGORY_LABEL, TEMPLATE_CATEGORIES, type MessageTemplate, type TemplateCategory } from '../../db/types'
import { useMsgLang, useTemplates } from '../../app/hooks'
import { setSetting } from '../../db/repo'
import { Chip, PageHeader, Segmented } from '../../components/ui'
import { MessageSheet } from '../../components/MessageSheet'
import { copyText, useToast } from '../../components/toast'

/** Highlights [placeholders] so it's obvious what to fill in. */
function Highlighted({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\[[^\]]+\])/g).map((part, i) =>
        part.startsWith('[') ? (
          <span key={i} className="rounded bg-brand/20 px-1 text-brand-2">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  )
}

export function MessagesPage() {
  const lang = useMsgLang()
  const templates = useTemplates()
  const toast = useToast()
  const [cat, setCat] = useState<TemplateCategory | 'todas'>('todas')
  const [open, setOpen] = useState<MessageTemplate | null>(null)
  const list = templates.filter((t) => cat === 'todas' || t.category === cat)

  return (
    <div>
      <PageHeader
        title="Mensagens"
        sub="Tocar no texto copia · Editar para preencher"
        right={
          <div className="w-28">
            <Segmented
              value={lang}
              onChange={(v) => setSetting('msgLang', v)}
              options={[
                { value: 'en', label: 'EN' },
                { value: 'pt', label: 'PT' },
              ]}
            />
          </div>
        }
      />
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pt-3">
        <Chip active={cat === 'todas'} onClick={() => setCat('todas')}>
          Todas
        </Chip>
        {TEMPLATE_CATEGORIES.map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
            {CATEGORY_LABEL[c]}
          </Chip>
        ))}
      </div>
      <div className="space-y-3 px-4 pb-8 pt-3">
        {list.map((t) => {
          const text = lang === 'pt' ? t.pt : t.en
          return (
            <article key={t.id} className="rounded-2xl border border-line bg-panel">
              <div className="flex items-center justify-between px-4 pt-3">
                <h2 className="font-semibold">{t.title}</h2>
                <span className="text-xs uppercase text-mute">{CATEGORY_LABEL[t.category]}</span>
              </div>
              <button
                type="button"
                className="block w-full whitespace-pre-wrap px-4 py-3 text-left text-[15px] leading-relaxed text-white/90 active:bg-panel-2"
                onClick={async () => toast((await copyText(text)) ? 'Copiado' : 'Não foi possível copiar')}
              >
                <Highlighted text={text} />
              </button>
              <div className="flex border-t border-line">
                <button
                  type="button"
                  className="min-h-11 flex-1 text-sm font-semibold text-brand-2 active:bg-panel-2"
                  onClick={async () => toast((await copyText(text)) ? 'Copiado' : 'Não foi possível copiar')}
                >
                  Copiar
                </button>
                <button
                  type="button"
                  className="min-h-11 flex-1 border-l border-line text-sm font-semibold active:bg-panel-2"
                  onClick={() => setOpen(t)}
                >
                  Editar / WhatsApp
                </button>
              </div>
            </article>
          )
        })}
      </div>
      <MessageSheet template={open} lang={lang} onClose={() => setOpen(null)} />
    </div>
  )
}
