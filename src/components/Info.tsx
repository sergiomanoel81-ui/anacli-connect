import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { explain } from './glossary'

const W = 260

/**
 * Ícone "i": mostra uma explicação ao passar o mouse, ao focar pelo teclado ou ao tocar (celular).
 * O balão é desenhado no <body> para não ser cortado por tabelas ou cartões com rolagem.
 */
export function Info({ text, label }: { text: ReactNode; label?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [pos, setPos] = useState<{ x: number; y: number; above: boolean } | null>(null)

  const show = () => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const above = r.bottom + 170 > window.innerHeight && r.top > 170
    const x = Math.min(Math.max(r.left + r.width / 2, W / 2 + 8), window.innerWidth - W / 2 - 8)
    setPos({ x, y: above ? r.top - 8 : r.bottom + 8, above })
  }
  const hide = () => setPos(null)

  useEffect(() => {
    if (!pos) return
    const outside = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) hide() }
    document.addEventListener('pointerdown', outside)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    return () => {
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
    }
  }, [pos])

  return (
    <>
      <span
        ref={ref}
        role="button"
        tabIndex={0}
        aria-label={label ? `O que é: ${label}` : 'Explicação'}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); show() }}
        onKeyDown={(e) => { if (e.key === 'Escape') hide() }}
        className="no-print ml-1 inline-flex size-4 shrink-0 cursor-help select-none items-center justify-center rounded-full bg-gray-200 align-middle font-serif text-[10px] font-bold normal-case italic leading-none tracking-normal text-gray-600 transition hover:bg-brand hover:text-white focus:bg-brand focus:text-white focus:outline-none"
      >
        i
      </span>
      {pos &&
        createPortal(
          <div
            role="tooltip"
            style={{ left: pos.x, top: pos.y, width: W }}
            className={`pointer-events-none fixed z-[100] -translate-x-1/2 rounded-xl bg-ink px-3.5 py-3 text-left text-xs font-normal normal-case leading-relaxed tracking-normal text-white shadow-xl ${pos.above ? '-translate-y-full' : ''}`}
          >
            {label && <div className="mb-1 font-bold text-brand-soft">{label}</div>}
            {text}
          </div>,
          document.body,
        )}
    </>
  )
}

/** Rótulo seguido do "i", quando o termo existe no glossário. */
export function Term({ label, info }: { label: ReactNode; info?: string }) {
  const text = info ?? (typeof label === 'string' ? explain(label) : undefined)
  if (!text) return <>{label}</>
  return (
    <span className="inline-flex items-center">
      {label}
      <Info text={text} label={typeof label === 'string' ? label : undefined} />
    </span>
  )
}
