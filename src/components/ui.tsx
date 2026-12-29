import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'
import type { VoucherStatus } from '../data/types'
import { Info, Term } from './Info'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.05)] sm:p-6', className)}>{children}</div>
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'lime'
export function Button({
  variant = 'primary',
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  const styles: Record<BtnVariant, string> = {
    primary: 'bg-brand text-white hover:bg-brand-dark shadow-[0_8px_20px_-8px_rgba(255,0,106,.55)]',
    secondary: 'bg-white text-brand ring-1 ring-brand/30 hover:bg-brand-soft',
    ghost: 'text-gray-700 hover:bg-gray-100',
    danger: 'bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50',
    lime: 'bg-lime text-white hover:bg-lime-dark',
  }
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50',
        styles[variant],
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-lime/40 bg-lime-soft px-3 py-1 text-xs font-semibold text-lime-dark">
      {children}
    </span>
  )
}

export function PageHeader({ eyebrow, title, highlight, subtitle, action, info }: {
  eyebrow?: ReactNode; title: string; highlight?: string; subtitle?: ReactNode; action?: ReactNode; info?: string
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <div className="mb-3"><Eyebrow>{eyebrow}</Eyebrow></div>}
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          {title} {highlight && <span className="text-brand">{highlight}</span>}
          {info && <Info text={info} label="O que é esta tela" />}
        </h1>
        {subtitle && <p className="mt-1.5 text-sm text-gray-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

const STATUS: Record<VoucherStatus, { label: string; cls: string }> = {
  emitido: { label: 'Emitido', cls: 'bg-sky-50 text-sky-700 ring-sky-200' },
  em_atendimento: { label: 'Em atendimento', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
  atendido: { label: 'Atendido', cls: 'bg-lime-soft text-lime-dark ring-lime/40' },
  atendido_parcial: { label: 'Atendido parcial', cls: 'bg-lime-soft text-lime-dark ring-amber-300' },
  faturado: { label: 'Faturado', cls: 'bg-brand-soft text-brand ring-brand/25' },
  expirado: { label: 'Expirado', cls: 'bg-gray-100 text-gray-500 ring-gray-200' },
  cancelado: { label: 'Cancelado', cls: 'bg-red-50 text-red-600 ring-red-200' },
}
export const statusLabel = (s: string) => STATUS[s as VoucherStatus]?.label ?? s.replace(/_/g, ' ')

export function StatusBadge({ status }: { status: VoucherStatus }) {
  const s = STATUS[status]
  return <span className={cx('inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1', s.cls)}>{s.label}</span>
}

export function Tag({ children, tone = 'gray' }: { children: ReactNode; tone?: 'gray' | 'lime' | 'brand' | 'amber' }) {
  const tones = {
    gray: 'bg-gray-100 text-gray-600',
    lime: 'bg-lime-soft text-lime-dark',
    brand: 'bg-brand-soft text-brand',
    amber: 'bg-amber-50 text-amber-700',
  }
  return <span className={cx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide', tones[tone])}>{children}</span>
}

export function Field({ label, hint, error, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-gray-700"><Term label={label} /></span>
      <input
        {...rest}
        className={cx(
          'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-brand focus:ring-2 focus:ring-brand/15',
          error ? 'border-red-300' : 'border-gray-200',
        )}
      />
      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : hint && <span className="mt-1 block text-xs text-gray-400">{hint}</span>}
    </label>
  )
}

export function Stat({ label, value, hint, tone, info }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'brand' | 'lime'; info?: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,.05)]">
      <div className="text-xs font-semibold uppercase tracking-wide text-gray-400"><Term label={label} info={info} /></div>
      <div className={cx('mt-1 text-2xl font-extrabold', tone === 'brand' ? 'text-brand' : tone === 'lime' ? 'text-lime-dark' : 'text-ink')}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-gray-500">{hint}</div>}
    </div>
  )
}

export function Alert({ tone = 'error', children, onClose }: { tone?: 'error' | 'success' | 'info'; children: ReactNode; onClose?: () => void }) {
  const t = {
    error: 'bg-red-50 text-red-700 ring-red-200',
    success: 'bg-lime-soft text-lime-dark ring-lime/40',
    info: 'bg-sky-50 text-sky-800 ring-sky-200',
  }[tone]
  const Icon = tone === 'success' ? CheckCircle2 : AlertCircle
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('flex items-start gap-2 rounded-xl px-3.5 py-3 text-sm ring-1', t)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="flex-1">{children}</div>
      {onClose && (
        <button onClick={onClose} aria-label="Fechar aviso" className="opacity-60 hover:opacity-100">
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Fechar" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">{children}</div>
}

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
            {head.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-3 py-2.5 font-semibold">{typeof h === 'string' ? <Term label={h} /> : h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">{children}</tbody>
      </table>
    </div>
  )
}
