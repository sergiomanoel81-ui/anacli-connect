import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, FileSpreadsheet, Printer } from 'lucide-react'
import { Logo } from '../components/Layout'
import { Button, Card, Empty, Tag, statusLabel } from '../components/ui'
import { useStore } from '../data/store'
import { brl, fmtCompetence, fmtDate } from '../lib/format'
import { Term } from '../components/Info'

/** Fatura discriminada: parceiro, competência, voucher, OS, data, itens e valores. Imprime como PDF. */
export function InvoiceView() {
  const { id } = useParams()
  const nav = useNavigate()
  const { db } = useStore()
  const inv = db.invoices.find((i) => i.id === id)
  const partner = inv && db.partners.find((p) => p.id === inv.partnerId)
  if (!inv || !partner) return <Empty>Fatura não encontrada.</Empty>

  const exportCsv = () => {
    const rows = [
      ['Fatura', 'Parceiro', 'Competência', 'Voucher', 'OS Smart', 'Data atendimento', 'Pacote', 'Situação', 'Itens realizados', 'Valor'],
      ...inv.lines.map((l) => [
        inv.number, partner.name, inv.competence, l.code, l.osNumber ?? '', fmtDate(l.attendedAt), l.packageName,
        statusLabel(l.status), `${l.done}/${l.total}`, l.amount.toFixed(2).replace('.', ','),
      ]),
      ['', '', '', '', '', '', '', '', 'Total', inv.total.toFixed(2).replace('.', ',')],
    ]
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `${inv.number}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <button onClick={() => nav(-1)} className="inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-ink">
          <ArrowLeft className="size-4" /> Voltar
        </button>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={exportCsv}><FileSpreadsheet className="size-4" /> Excel (CSV)</Button>
          <Button onClick={() => window.print()}><Printer className="size-4" /> Imprimir / PDF</Button>
        </div>
      </div>
      <Card className="print-plain">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-5">
          <div>
            <Logo />
            <p className="mt-2 text-xs text-gray-500">Laboratório Anácli · Rua Aristides Novís, 288 – Kalilândia, Feira de Santana – BA</p>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold uppercase tracking-wide text-gray-400"><Term label="Fatura" /></div>
            <div className="font-mono text-lg font-extrabold text-ink">{inv.number}</div>
            <Tag tone={inv.status === 'paga' ? 'lime' : 'amber'}>{inv.status === 'paga' ? `paga em ${fmtDate(inv.paidAt)}` : 'em aberto'}</Tag>
          </div>
        </div>
        <dl className="grid gap-4 py-5 text-sm sm:grid-cols-4">
          <div className="sm:col-span-2"><dt className="text-xs text-gray-400"><Term label="Parceiro" /></dt><dd className="font-bold text-ink">{partner.name}</dd><dd className="text-xs text-gray-500">{partner.responsible} · {partner.crn}</dd></div>
          <div><dt className="text-xs text-gray-400"><Term label="Competência" /></dt><dd className="font-bold text-ink">{fmtCompetence(inv.competence)}</dd></div>
          <div><dt className="text-xs text-gray-400"><Term label="Vencimento" /></dt><dd className="font-bold text-ink">{fmtDate(inv.dueDate)}</dd></div>
        </dl>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-lime text-left text-xs uppercase tracking-wide text-white">
                <th className="rounded-l-xl px-3 py-2.5"><Term label="Voucher" /></th><th className="px-3 py-2.5"><Term label="OS Smart" /></th><th className="px-3 py-2.5"><Term label="Data" /></th>
                <th className="px-3 py-2.5"><Term label="Pacote" /></th><th className="px-3 py-2.5"><Term label="Itens" /></th><th className="rounded-r-xl px-3 py-2.5 text-right"><Term label="Valor" /></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {inv.lines.map((l) => (
                <tr key={l.voucherId}>
                  <td className="px-3 py-2.5 font-mono text-xs font-semibold">{l.code}</td>
                  <td className="px-3 py-2.5">{l.osNumber}</td>
                  <td className="px-3 py-2.5">{fmtDate(l.attendedAt)}</td>
                  <td className="px-3 py-2.5">{l.packageName}</td>
                  <td className="px-3 py-2.5">{l.done}/{l.total}{l.done < l.total && <span className="ml-1 text-xs text-amber-600">parcial</span>}</td>
                  <td className="px-3 py-2.5 text-right font-semibold">{brl(l.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-brand-soft px-4 py-3">
          <span className="text-sm font-bold uppercase tracking-wide text-brand">Total a cobrar</span>
          <span className="text-2xl font-extrabold text-brand">{brl(inv.total)}</span>
        </div>
        <p className="mt-4 text-xs text-gray-400">
          Documento de conferência gerado pelo Anácli Connect (protótipo, valores fictícios). Para proteger os pacientes, a fatura identifica apenas voucher e OS. Os nomes ficam no sistema, com acesso controlado.
        </p>
      </Card>
    </div>
  )
}
