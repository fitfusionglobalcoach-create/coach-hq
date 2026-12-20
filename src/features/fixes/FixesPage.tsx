import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { addTask, deleteTask, toggleTask } from '../../db/repo'
import { Button, Card, Check, inputClass, PageHeader, SectionTitle } from '../../components/ui'

export function FixesPage() {
  const tasks = useLiveQuery(() => db.tasks.where('list').equals('fixes').sortBy('order'), [], [])
  const [text, setText] = useState('')
  const [area, setArea] = useState('Instagram')
  const areas = [...new Set(tasks.map((t) => t.area))]
  const done = tasks.filter((t) => t.done).length

  return (
    <div>
      <PageHeader title="Correções" sub={`${done}/${tasks.length} feitas · o que é falso ou fraco sai primeiro`} />
      <div className="px-4 pb-10 pt-3">
        <div className="h-1.5 overflow-hidden rounded-full bg-panel-2">
          <div className="h-full bg-brand" style={{ width: `${tasks.length ? (done / tasks.length) * 100 : 0}%` }} />
        </div>
        {areas.map((a) => {
          const list = tasks.filter((t) => t.area === a).sort((x, y) => Number(x.done) - Number(y.done) || x.order - y.order)
          return (
            <div key={a}>
              <SectionTitle>{a}</SectionTitle>
              <Card className="!p-1">
                {list.map((t) => (
                  <div key={t.id} className="flex items-start">
                    <Check checked={t.done} onChange={() => toggleTask(t)} label={t.text} />
                    <div className="min-w-0 flex-1 py-2.5 pr-1">
                      <span className={`text-sm leading-snug ${t.done ? 'text-mute line-through' : ''}`}>{t.text}</span>
                      {t.priority === 'alta' && !t.done && <span className="ml-2 rounded-full bg-bad/15 px-1.5 py-0.5 text-[11px] font-bold text-bad">urgente</span>}
                    </div>
                    {t.order >= 100 && (
                      <button type="button" aria-label="Apagar" className="min-h-11 min-w-9 text-mute" onClick={() => deleteTask(t.id)}>
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </Card>
            </div>
          )
        })}
        <SectionTitle>Nova correção</SectionTitle>
        <form
          className="space-y-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!text.trim()) return
            await addTask('fixes', text.trim(), area.trim() || 'Outro')
            setText('')
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="O que corrigir…" className={inputClass} aria-label="Correção" />
          <div className="flex gap-2">
            <input value={area} onChange={(e) => setArea(e.target.value)} className={inputClass} aria-label="Área" list="fix-areas" />
            <datalist id="fix-areas">
              {areas.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
            <Button type="submit" variant="primary">
              Adicionar
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
