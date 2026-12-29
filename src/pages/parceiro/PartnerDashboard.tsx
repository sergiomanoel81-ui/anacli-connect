import { Link } from 'react-router-dom'
import { ChevronRight, Plus } from 'lucide-react'
import { Card, Empty, PageHeader, Stat, StatusBadge } from '../../components/ui'
import { availableToIssue, overdueInvoices, partnerExposure } from '../../data/rules'
import { useStore } from '../../data/store'
import type { Voucher } from '../../data/types'
import { brl, competenceOf, firstName, fmtDate, nowIso } from '../../lib/format'
import { usePartner } from './PartnerLayout'

export function PartnerDashboard() {
  const { db } = useStore()
  const partner = usePartner()
  const mine = db.vouchers.filter((v) => v.partnerId === partner.id)
  const month = competenceOf(nowIso())
  const open = mine.filter((v) => v.status === 'emitido' || v.status === 'em_atendimento')
  const attendedMonth = mine.filter((v) => v.attendedAt && competenceOf(v.attendedAt) === month)
  const exposure = partnerExposure(db, partner.id)
  const overdue = overdueInvoices(db, partner.id)

  return (
    <>
      <PageHeader
        eyebrow={partner.kind === 'clinica' ? 'Clínica parceira' : 'Nutricionista parceira'}
        title="Olá,"
        highlight={partner.responsible.split(' ').slice(0, 2).join(' ')}
        subtitle={partner.name}
        action={
          <Link to="/parceiro/novo" className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark">
            <Plus className="size-4" /> Novo voucher
          </Link>
        }
      />

      {overdue.length > 0 && (
        <div className="mb-4 rounded-2xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
          Há {overdue.length} fatura(s) vencida(s). A emissão de novos vouchers está bloqueada.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Em aberto" value={open.length} hint="aguardando o paciente" />
        <Stat label="Atendidos no mês" value={attendedMonth.length} tone="lime" />
        {partner.billingMode === 'prepago' ? (
          <>
            <Stat label="Saldo de créditos" value={brl(partner.balance)} tone="brand" hint="debitado na emissão" />
            <Stat label="Reservado" value={brl(exposure.reserved)} hint="vouchers em aberto" />
          </>
        ) : (
          <>
            <Stat label="A faturar" value={brl(exposure.toInvoice)} hint="atendidos ainda sem fatura" />
            <Stat label="Limite disponível" value={brl(availableToIssue(db, partner))} tone="brand" hint={`de ${brl(partner.creditLimit)}`} />
          </>
        )}
      </div>

      <Card className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-ink">Vouchers recentes</h2>
          <Link to="/parceiro/vouchers" className="text-sm font-semibold text-brand">
            Ver todos
          </Link>
        </div>
        {mine.length === 0 ? <Empty>Nenhum voucher emitido ainda.</Empty> : <VoucherList items={mine.slice(0, 6)} />}
      </Card>
    </>
  )
}

export function VoucherList({ items }: { items: Voucher[] }) {
  return (
    <ul className="divide-y divide-gray-100">
      {items.map((v) => (
        <li key={v.id}>
          <Link to={`/parceiro/vouchers/${v.id}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-gray-50">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">{firstName(v.patient.name)}</span>
                <StatusBadge status={v.status} />
              </div>
              <div className="truncate text-xs text-gray-500">
                {v.code} · {v.packageName} · emitido em {fmtDate(v.issuedAt)}
              </div>
            </div>
            <span className="text-sm font-semibold text-gray-700">
              {v.status === 'cancelado' || v.status === 'expirado' ? <span className="text-gray-300">—</span> : brl(v.billedAmount ?? v.price)}
            </span>
            <ChevronRight className="size-4 text-gray-300" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
