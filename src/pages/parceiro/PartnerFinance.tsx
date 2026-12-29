import { Link } from 'react-router-dom'
import { Card, Empty, PageHeader, Stat, Table, Tag } from '../../components/ui'
import { partnerExposure } from '../../data/rules'
import { useStore } from '../../data/store'
import { brl, fmtCompetence, fmtDate } from '../../lib/format'
import { usePartner } from './PartnerLayout'

export function PartnerFinance() {
  const { db } = useStore()
  const partner = usePartner()
  const invoices = db.invoices.filter((i) => i.partnerId === partner.id)
  const exp = partnerExposure(db, partner.id)
  return (
    <>
      <PageHeader title="Minhas" highlight="faturas" subtitle={`Fechamento mensal · vencimento todo dia ${db.settings.dueDay} do mês seguinte.`}
        info="Faturas que o Anácli envia à nutricionista todo mês, só com os vouchers que os pacientes usaram." />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="A faturar (mês atual)" value={brl(exp.toInvoice)} hint="atendidos, ainda sem fatura" />
        <Stat label="Faturas em aberto" value={brl(exp.openInvoices)} tone="brand" />
        <Stat label="Limite" value={brl(partner.creditLimit)} />
      </div>
      <Card>
        {invoices.length === 0 ? (
          <Empty>Nenhuma fatura emitida ainda.</Empty>
        ) : (
          <Table head={['Fatura', 'Competência', 'Vouchers', 'Total', 'Vencimento', 'Pagamento', '']}>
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

