import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'

type Variant = 'primary' | 'ghost' | 'outline' | 'danger'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-brand text-white active:bg-brand-2',
  ghost: 'bg-panel-2 text-white active:bg-line',
  outline: 'border border-line text-white active:bg-panel-2',
  danger: 'border border-bad/40 text-bad active:bg-bad/10',
}

export function Button({
  variant = 'ghost',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold transition-colors disabled:opacity-40 ${VARIANT[variant]} ${className}`}
      {...props}
    />
  )
}

export function PageHeader({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <header className="pt-safe sticky top-0 z-20 border-b border-line/60 bg-ink/90 backdrop-blur">
      <div className="flex items-end justify-between gap-3 px-4 pb-3 pt-4">
        <div className="min-w-0">
          <h1 className="font-display text-[34px] font-extrabold uppercase leading-none tracking-tight">{title}</h1>
          {sub && <div className="mt-1 truncate text-sm text-mute">{sub}</div>}
        </div>
        {right}
      </div>
    </header>
  )
}

export function Chip({
  active,
  children,
  onClick,
  className = '',
}: {
  active?: boolean
  children: ReactNode
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-9 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors ${
        active ? 'border-brand bg-brand text-white' : 'border-line bg-panel text-mute active:bg-panel-2'
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-line bg-panel p-4 ${onClick ? 'cursor-pointer active:bg-panel-2' : ''} ${className}`}
    >
      {children}
    </div>
  )
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 mt-6 flex items-center justify-between px-1">
      <h2 className="font-display text-lg font-semibold uppercase tracking-wide text-mute">{children}</h2>
      {right}
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="flex rounded-xl border border-line bg-panel p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`min-h-10 flex-1 rounded-lg text-sm font-semibold ${value === o.value ? 'bg-brand text-white' : 'text-mute'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Bottom sheet for one-handed use. Closes on backdrop tap and Escape. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="pb-safe relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-line bg-panel">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-panel px-4 pb-2 pt-3">
          <div className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-line" />
          <h3 className="mt-2 font-display text-2xl font-extrabold uppercase">{title}</h3>
          <button type="button" onClick={onClose} className="mt-2 min-h-11 min-w-11 text-2xl text-mute" aria-label="Fechar">
            ×
          </button>
        </div>
        <div className="px-4 pb-6">{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-mute">{label}</span>
      {children}
    </label>
  )
}

export const inputClass =
  'w-full min-h-11 rounded-xl border border-line bg-ink px-3 text-[16px] text-white placeholder:text-mute/60 focus:border-brand focus:outline-none'

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-mute">{children}</div>
}

export function Check({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="flex min-h-11 min-w-11 items-center justify-center"
    >
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-lg border-2 text-base font-bold transition-colors ${
          checked ? 'border-brand bg-brand text-white' : 'border-line bg-ink'
        }`}
      >
        {checked ? '✓' : ''}
      </span>
    </button>
  )
}
