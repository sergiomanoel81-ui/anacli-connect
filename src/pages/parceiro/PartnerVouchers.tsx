import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Timeline } from '../../components/Timeline'
import { VoucherCard } from '../../components/VoucherCard'
import { Alert, Button, Card, Empty, Modal, PageHeader, cx } from '../../components/ui'
import { cancelVoucher } from '../../data/rules'
import { useStore } from '../../data/store'
import type { VoucherStatus } from '../../data/types'
import { brl, fmtDateTime } from '../../lib/format'
import { VoucherList } from './PartnerDashboard'
import { usePartner } from './PartnerLayout'
import { Info } from '../../components/Info'

const FILTERS: { key: string; label: string; match: VoucherStatus[] }[] = [
  { key: 'todos', label: 'Todos', match: [] },
  { key: 'aberto', label: 'Em aberto', match: ['emitido', 'em_atendimento'] },
  { key: 'atendido', label: 'Atendidos', match: ['atendido', 'atendido_parcial', 'faturado'] },
  { key: 'encerrado', label: 'Expirados/cancelados', match: ['expirado', 'cancelado'] },
]

export function PartnerVouchers() {
  const { db } = useStore()
  const partner = usePartner()
  const [filter, setFilter] = useState('todos')
  const [q, setQ] = useState('')
  const f = FILTERS.find((x) => x.key === filter)!
  const items = db.vouchers
    .filter((v) => v.partnerId === partner.id)
    .filter((v) => !f.match.length || f.match.includes(v.status))
    .filter((v) => !q || `${v.code} ${v.patient.name}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <PageHeader title="Meus" highlight="vouchers" subtitle="Acompanhe quem já foi ao laboratório."
        info="Lista de todos os vouchers que a nutricionista emitiu, com a situação de cada um. Clique num voucher para ver os exames feitos e o histórico." />
      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((x) => (
              <button key={x.key} onClick={() => setFilter(x.key)}
                className={cx('rounded-full px-3 py-1.5 text-xs font-semibold', filter === x.key ? 'bg-ink text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')}>
                {x.label}
              </button>
            ))}
          </div>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar paciente ou código"
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand sm:ml-auto sm:w-60" />
        </div>
        {items.length ? <VoucherList items={items} /> : <Empty>Nenhum voucher neste filtro.</Empty>}
      </Card>
    </>
  )
}

export function PartnerVoucherDetail() {
  const { id } = useParams()
  const { db, run } = useStore()
  const partner = usePartner()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [msg, setMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)
  const v = db.vouchers.find((x) => x.id === id && x.partnerId === partner.id)
  if (!v) return <Empty>Voucher não encontrado para este parceiro. <Link to="/parceiro/vouchers" className="text-brand">Voltar</Link></Empty>

  const events = db.events.filter((e) => e.voucherId === v.id)
  const done = v.items.filter((i) => i.status === 'realizado').length

  return (
    <div className="space-y-5">
      <Link to="/parceiro/vouchers" className="inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-ink">
        <ArrowLeft className="size-4" /> Vouchers
      </Link>
      {msg && <Alert tone={msg.tone} onClose={() => setMsg(null)}>{msg.text}</Alert>}
      <VoucherCard v={v} partnerName={partner.name} showPrice price={v.billedAmount !== undefined ? `${brl(v.billedAmount)} (tabela ${brl(v.price)})` : brl(v.price)} />

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-bold text-ink">Exames <Info label="Exames" text="Os exames do pacote. Depois do atendimento, mostra o que foi feito e o que ficou de fora." /> {v.attendedAt && <span className="text-sm font-normal text-gray-500">· {done}/{v.items.length} realizados</span>}</h2>
          <ul className="space-y-1 text-sm">
            {v.items.map((it) => (
              <li key={it.name} className="flex items-center justify-between gap-2">
                <span className={cx(it.status === 'nao_realizado' && 'text-gray-400 line-through')}>{it.name}</span>
                {it.status === 'realizado' && <span className="text-xs font-semibold text-lime-dark">feito</span>}
                {it.status === 'nao_realizado' && <span className="text-xs font-semibold text-amber-600">não realizado</span>}
              </li>
            ))}
          </ul>
          {v.attendedAt && <p className="mt-3 text-xs text-gray-500">Atendido em {fmtDateTime(v.attendedAt)} · OS {v.osNumber}</p>}
        </Card>
        <Card>
          <h2 className="mb-3 font-bold text-ink">Histórico <Info label="Histórico" text="Tudo o que aconteceu com este voucher: quando foi emitido, atendido, faturado ou cancelado, e por quem." /></h2>
          <Timeline events={events} />
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link to={`/v/${v.token}`} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50">
          <ExternalLink className="size-4" /> Página do paciente
        </Link>
        {v.status === 'emitido' && <Button variant="danger" onClick={() => setCancelOpen(true)}>Cancelar voucher</Button>}
      </div>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title={`Cancelar ${v.code}?`}>
        <p className="text-sm text-gray-600">
          O QR deixa de valer na recepção.{' '}
          Nada será cobrado por este voucher.
        </p>
        <label className="mt-4 block text-sm font-semibold text-gray-700">
          Motivo
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex.: paciente desistiu"
            className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-normal outline-none focus:border-brand" />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setCancelOpen(false)}>Voltar</Button>
          <Button variant="danger" onClick={() => {
            const r = run((d) => cancelVoucher(d, v.id, partner.responsible, reason || 'Sem motivo informado'))
            setCancelOpen(false)
            setMsg(r.ok ? { tone: 'success', text: 'Voucher cancelado.' } : { tone: 'error', text: r.error })
          }}>Confirmar cancelamento</Button>
        </div>
      </Modal>
    </div>
  )
}
