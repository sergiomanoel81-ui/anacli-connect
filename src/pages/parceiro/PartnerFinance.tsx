import { useState } from 'react'
import { Link } from 'react-router-dom'
import { QrCode } from 'lucide-react'
import { Alert, Button, Card, Empty, Modal, PageHeader, Stat, Table, Tag } from '../../components/ui'
import { addCredits, partnerExposure } from '../../data/rules'
import { useStore } from '../../data/store'
import { brl, fmtCompetence, fmtDate, fmtDateTime } from '../../lib/format'
import { usePartner } from './PartnerLayout'

export function PartnerFinance() {
  const partner = usePartner()
  return partner.billingMode === 'prepago' ? <Credits /> : <Invoices />
}

function Invoices() {
  const { db } = useStore()
  const partner = usePartner()
  const invoices = db.invoices.filter((i) => i.partnerId === partner.id)
  const exp = partnerExposure(db, partner.id)
  return (
    <>
      <PageHeader title="Minhas" highlight="faturas" subtitle={`Fechamento mensal · vencimento todo dia ${db.settings.dueDay} do mês seguinte.`} />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="A faturar (mês atual)" value={brl(exp.toInvoice)} hint="atendidos, ainda sem fatura" />
        <Stat label="Faturas em aberto" value={brl(exp.openInvoices)} tone="brand" />
        <Stat label="Limite" value={brl(partner.creditLimit)} />
      </div>
      <Card>
        {invoices.length === 0 ? (
          <Empty>Nenhuma fatura emitida ainda.</Empty>
        ) : (
          <Table head={['Fatura', 'Competência', 'Vouchers', 'Total', 'Vencimento', 'Situação', '']}>
            {invoices.map((i) => (
              <tr key={i.id}>
                <td className="px-3 py-3 font-mono text-xs font-semibold">{i.number}</td>
                <td className="px-3 py-3">{fmtCompetence(i.competence)}</td>
                <td className="px-3 py-3">{i.lines.length}</td>
                <td className="px-3 py-3 font-semibold">{brl(i.total)}</td>
                <td className="px-3 py-3">{fmtDate(i.dueDate)}</td>
                <td className="px-3 py-3"><Tag tone={i.status === 'paga' ? 'lime' : 'amber'}>{i.status}</Tag></td>
                <td className="px-3 py-3 text-right"><Link to={`/fatura/${i.id}`} className="text-sm font-semibold text-brand">Ver</Link></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  )
}

function Credits() {
  const { db, run } = useStore()
  const partner = usePartner()
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState(300)
  const [done, setDone] = useState('')
  const ledger = db.ledger.filter((l) => l.partnerId === partner.id)
  return (
    <>
      <PageHeader title="Meus" highlight="créditos" subtitle="Modelo pré-pago: o valor é debitado na emissão e estornado se o voucher não for usado."
        action={<Button onClick={() => setOpen(true)}>Adicionar créditos</Button>} />
      {done && <div className="mb-4"><Alert tone="success" onClose={() => setDone('')}>{done}</Alert></div>}
      <div className="mb-5 grid grid-cols-2 gap-3">
        <Stat label="Saldo disponível" value={brl(partner.balance)} tone="brand" />
        <Stat label="Reservado em vouchers abertos" value={brl(partnerExposure(db, partner.id).reserved)} />
      </div>
      <Card>
        <h2 className="mb-3 font-bold text-ink">Extrato</h2>
        {ledger.length === 0 ? <Empty>Sem movimentações.</Empty> : (
          <Table head={['Data', 'Descrição', 'Valor']}>
            {ledger.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap px-3 py-3 text-gray-500">{fmtDateTime(l.at)}</td>
                <td className="px-3 py-3">{l.description}</td>
                <td className={`whitespace-nowrap px-3 py-3 text-right font-semibold ${l.amount >= 0 ? 'text-lime-dark' : 'text-gray-800'}`}>
                  {l.amount >= 0 ? '+ ' : '− '}{brl(Math.abs(l.amount))}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Adicionar créditos via Pix">
        <div className="flex flex-wrap gap-2">
          {[150, 300, 500, 1000].map((v) => (
            <button key={v} onClick={() => setAmount(v)} className={`rounded-xl px-4 py-2 text-sm font-semibold ring-1 ${amount === v ? 'bg-brand text-white ring-brand' : 'ring-gray-200'}`}>{brl(v)}</button>
          ))}
        </div>
        <div className="mt-5 flex items-center gap-4 rounded-2xl bg-gray-50 p-4">
          <div className="flex size-24 items-center justify-center rounded-xl bg-white ring-1 ring-gray-200"><QrCode className="size-14 text-gray-300" /></div>
          <p className="text-sm text-gray-600">No sistema real, aqui aparece o QR Pix gerado pelo banco/gateway. A confirmação do pagamento libera o crédito automaticamente.</p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={() => {
            const r = run((d) => addCredits(d, partner.id, amount, partner.responsible))
            setOpen(false)
            setDone(r.ok ? `${brl(amount)} adicionados ao saldo (pagamento simulado).` : r.error)
          }}>Simular pagamento confirmado</Button>
        </div>
      </Modal>
    </>
  )
}
