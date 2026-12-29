import type { AuditEvent } from '../data/types'
import { fmtDateTime } from '../lib/format'
import { Empty, statusLabel } from './ui'

/** Trilha de auditoria: quem, quando, de qual status para qual e por quê. */
export function Timeline({ events }: { events: AuditEvent[] }) {
  if (!events.length) return <Empty>Sem eventos.</Empty>
  return (
    <ol className="relative space-y-4 border-l-2 border-gray-100 pl-5">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute -left-[27px] top-1 size-3 rounded-full border-2 border-white bg-brand ring-2 ring-brand/20" />
          <div className="text-sm font-semibold text-ink">
            {e.from ? `${statusLabel(e.from)} → ` : ''}
            {statusLabel(e.to)}
          </div>
          <div className="text-xs text-gray-500">
            {fmtDateTime(e.at)} · {e.actor}
          </div>
          {e.note && <div className="mt-0.5 text-xs text-gray-600">{e.note}</div>}
        </li>
      ))}
    </ol>
  )
}
