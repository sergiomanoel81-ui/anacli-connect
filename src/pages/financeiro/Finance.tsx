import { useMemo, useState, type ReactNode } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { SubNav } from '../../components/Layout'
import { Timeline } from '../../components/Timeline'
import { Alert, Button, Card, Empty, Modal, PageHeader, Stat, StatusBadge, Table, Tag } from '../../components/ui'
import {
  availableToIssue, competencesWithPending, issueInvoice, markInvoicePaid, notBilledInCompetence,
  partnerExposure, pendingForInvoice, updatePackagePrice, updatePartner,
} from '../../data/rules'
import { useStore } from '../../data/store'
import type { BillingMode, Partner } from '../../data/types'
import { brl, competenceOf, fmtCompetence, fmtDate, nowIso } from '../../lib/format'

const ACTOR = 'Financeiro · Marcos'

export function FinanceLayout() {
  const { db } = useStore()
  const pending = competencesWithPending(db).length
  return (
    <>
      <SubNav
        items={[
          { to: '/financeiro', label: 'Visão geral', end: true },
          { to: '/financeiro/fechamento', label: 'Fechamento', badge: pending ? <span className="size-2 rounded-full bg-brand" /> : null },
          { to: '/financeiro/faturas', label: 'Faturas' },
          { to: '/financeiro/parceiros', label: 'Parceiros' },
          { to: '/financeiro/pacotes', label: 'Pacotes e preços' },
          { to: '/financeiro/auditoria', label: 'Auditoria' },
        ]}
      />
      <Outlet />
    </>
  )
}

export function FinanceOverview() {
  const { db } = useStore()
  const month = competenceOf(nowIso())
  const issued = db.vouchers.filter((v) => competenceOf(v.issuedAt) === month)
  const attended = db.vouchers.filter((v) => v.attendedAt && competenceOf(v.attendedAt) === month)
  const postpaid = new Set(db.partners.filter((p) => p.billingMode === 'pospago').map((p) => p.id))
  const toInvoice = db.vouchers
    .filter((v) => postpaid.has(v.partnerId) && (v.status === 'atendido' || v.status === 'atendido_parcial'))
    .reduce((s, v) => s + (v.billedAmount ?? 0), 0)
  const openInv = db.invoices.filter((i) => i.status === 'aberta').reduce((s, i) => s + i.total, 0)
  const conversion = issued.length ? Math.round((issued.filter((v) => v.attendedAt).length / issued.length) * 100) : 0

  return (
    <>
      <PageHeader eyebrow={fmtCompetence(month)} title="Gestão" highlight="Connect" subtitle="Acompanhamento das parcerias, do que foi emitido ao que foi faturado." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Vouchers emitidos" value={issued.length} hint="no mês" />
        <Stat label="Atendidos" value={attended.length} hint={`conversão ${conversion}% dos emitidos no mês`} tone="lime" />
        <Stat label="A faturar" value={brl(toInvoice)} hint="pós-pagos, atendidos sem fatura" tone="brand" />
        <Stat label="Faturas em aberto" value={brl(openInv)} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <h2 className="mb-3 font-bold text-ink">Parceiros</h2>
          <Table head={['Parceiro', 'Modo', 'Em aberto', 'Disponível', 'Atendidos (mês)']}>
            {db.partners.map((p) => {
              const vs = db.vouchers.filter((v) => v.partnerId === p.id)
              return (
                <tr key={p.id}>
                  <td className="px-3 py-3 font-semibold text-ink">{p.name}</td>
                  <td className="px-3 py-3"><ModeTag mode={p.billingMode} /></td>
                  <td className="px-3 py-3">{vs.filter((v) => v.status === 'emitido' || v.status === 'em_atendimento').length}</td>
                  <td className="px-3 py-3">{brl(availableToIssue(db, p))}</td>
                  <td className="px-3 py-3">{vs.filter((v) => v.attendedAt && competenceOf(v.attendedAt) === month).length}</td>
                </tr>
              )
            })}
          </Table>
        </Card>
        <Card>
          <h2 className="mb-3 font-bold text-ink">Atividade recente</h2>
          <Timeline events={db.events.slice(0, 6)} />
          <Link to="/financeiro/auditoria" className="mt-3 inline-block text-sm font-semibold text-brand">Ver trilha completa</Link>
        </Card>
      </div>
    </>
  )
}

export function ModeTag({ mode }: { mode: BillingMode }) {
  return <Tag tone={mode === 'prepago' ? 'lime' : 'brand'}>{mode === 'prepago' ? 'Pré-pago' : 'Pós-pago'}</Tag>
}

export function Closing() {
  const { db, run } = useStore()
  const comps = competencesWithPending(db)
  const postpaid = db.partners.filter((p) => p.billingMode === 'pospago')
  const [competence, setCompetence] = useState(comps[0] ?? competenceOf(nowIso()))
  const [partnerId, setPartnerId] = useState(postpaid[0]?.id ?? '')
  const [msg, setMsg] = useState<{ tone: 'error' | 'success'; text: ReactNode } | null>(null)

  const lines = pendingForInvoice(db, partnerId, competence)
  const excluded = notBilledInCompetence(db, partnerId, competence)
  const total = lines.reduce((s, v) => s + (v.billedAmount ?? 0), 0)
  const prepaidConsumption = db.partners.filter((p) => p.billingMode === 'prepago').map((p) => ({
    p, vs: pendingForInvoice(db, p.id, competence),
  })).filter((x) => x.vs.length)

  const compOptions = Array.from(new Set([...comps, competenceOf(nowIso())])).sort().reverse()

  return (
    <>
      <PageHeader title="Fechamento" highlight="mensal" subtitle="Consolida por competência os vouchers atendidos. Emitir não é faturar: expirados, cancelados e não utilizados ficam de fora." />
      {msg && <div className="mb-4"><Alert tone={msg.tone} onClose={() => setMsg(null)}>{msg.text}</Alert></div>}
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold text-gray-700">
            Competência
            <select value={competence} onChange={(e) => setCompetence(e.target.value)} className="mt-1.5 block rounded-xl border border-gray-200 px-3 py-2 font-normal">
              {compOptions.map((c) => <option key={c} value={c}>{fmtCompetence(c)}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-gray-700">
            Parceiro (pós-pago)
            <select value={partnerId} onChange={(e) => setPartnerId(e.target.value)} className="mt-1.5 block rounded-xl border border-gray-200 px-3 py-2 font-normal">
              {postpaid.map((p) => <option key={p.id} value={p.id}>{p.name} ({pendingForInvoice(db, p.id, competence).length})</option>)}
            </select>
          </label>
          <span className="ml-auto text-xs text-gray-500">Vencimento: dia {db.settings.dueDay} do mês seguinte</span>
        </div>

        <div className="mt-5">
          <h3 className="mb-2 text-sm font-bold text-ink">Prévia da fatura</h3>
          {lines.length === 0 ? <Empty>Nada a faturar para este parceiro nesta competência.</Empty> : (
            <Table head={['Voucher', 'OS Smart', 'Atendimento', 'Pacote', 'Situação', 'Itens', 'Valor']}>
              {lines.map((v) => (
                <tr key={v.id}>
                  <td className="px-3 py-2.5 font-mono text-xs font-semibold">{v.code}</td>
                  <td className="px-3 py-2.5">{v.osNumber}</td>
                  <td className="px-3 py-2.5">{fmtDate(v.attendedAt)}</td>
                  <td className="px-3 py-2.5">{v.packageName}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={v.status} /></td>
                  <td className="px-3 py-2.5">{v.items.filter((i) => i.status === 'realizado').length}/{v.items.length}</td>
                  <td className="px-3 py-2.5 text-right font-semibold">{brl(v.billedAmount ?? 0)}</td>
                </tr>
              ))}
              {excluded.map((v) => (
                <tr key={v.id} className="text-gray-400">
                  <td className="px-3 py-2.5 font-mono text-xs">{v.code}</td>
                  <td className="px-3 py-2.5">—</td>
                  <td className="px-3 py-2.5">—</td>
                  <td className="px-3 py-2.5">{v.packageName}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={v.status} /></td>
                  <td className="px-3 py-2.5">—</td>
                  <td className="px-3 py-2.5 text-right">{brl(0)}</td>
                </tr>
              ))}
            </Table>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-soft px-4 py-3">
            <span className="text-sm font-bold uppercase tracking-wide text-brand">Total a cobrar</span>
            <span className="text-2xl font-extrabold text-brand">{brl(total)}</span>
          </div>
          <div className="mt-4 flex justify-end">
            <Button disabled={!lines.length} onClick={() => {
              const r = run((d) => issueInvoice(d, partnerId, competence, ACTOR))
              setMsg(r.ok
                ? { tone: 'success', text: <>Fatura <b>{r.value.number}</b> emitida ({brl(r.value.total)}). <Link className="underline" to={`/fatura/${r.value.id}`}>Abrir fatura</Link></> }
                : { tone: 'error', text: r.error })
            }}>Emitir fatura</Button>
          </div>
        </div>
      </Card>

      {prepaidConsumption.length > 0 && (
        <Card className="mt-5">
          <h3 className="font-bold text-ink">Pré-pagos · consumo na competência</h3>
          <p className="mb-3 text-xs text-gray-500">Sem fatura: o valor já foi debitado do saldo. O relatório serve para conferência e nota fiscal.</p>
          {prepaidConsumption.map(({ p, vs }) => (
            <div key={p.id} className="flex items-center justify-between border-t border-gray-100 py-2 text-sm">
              <span className="font-semibold">{p.name}</span>
              <span>{vs.length} atendimento(s) · {brl(vs.reduce((s, v) => s + (v.billedAmount ?? 0), 0))}</span>
            </div>
          ))}
        </Card>
      )}
    </>
  )
}

export function InvoicesPage() {
  const { db, run } = useStore()
  return (
    <>
      <PageHeader title="Faturas" highlight="emitidas" subtitle="O status de pagamento da fatura é separado do status do voucher." />
      <Card>
        {db.invoices.length === 0 ? <Empty>Nenhuma fatura.</Empty> : (
          <Table head={['Fatura', 'Parceiro', 'Competência', 'Total', 'Vencimento', 'Situação', '']}>
            {db.invoices.map((i) => {
              const overdue = i.status === 'aberta' && i.dueDate < nowIso()
              return (
                <tr key={i.id}>
                  <td className="px-3 py-3 font-mono text-xs font-semibold">{i.number}</td>
                  <td className="px-3 py-3">{db.partners.find((p) => p.id === i.partnerId)?.name}</td>
                  <td className="px-3 py-3">{fmtCompetence(i.competence)}</td>
                  <td className="px-3 py-3 font-semibold">{brl(i.total)}</td>
                  <td className="px-3 py-3">{fmtDate(i.dueDate)}</td>
                  <td className="px-3 py-3"><Tag tone={i.status === 'paga' ? 'lime' : overdue ? 'brand' : 'amber'}>{overdue ? 'vencida' : i.status}</Tag></td>
                  <td className="whitespace-nowrap px-3 py-3 text-right">
                    <Link to={`/fatura/${i.id}`} className="mr-3 text-sm font-semibold text-brand">Abrir</Link>
                    {i.status === 'aberta' && <button onClick={() => run((d) => markInvoicePaid(d, i.id, ACTOR))} className="text-sm font-semibold text-lime-dark">Dar baixa</button>}
                  </td>
                </tr>
              )
            })}
          </Table>
        )}
      </Card>
    </>
  )
}

export function PartnersPage() {
  const { db } = useStore()
  const [editing, setEditing] = useState<Partner | null>(null)
  return (
    <>
      <PageHeader title="Parceiros" highlight="credenciados" subtitle="O modo de cobrança é configurável por parceiro." />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {db.partners.map((p) => {
          const exp = partnerExposure(db, p.id)
          return (
            <Card key={p.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-extrabold text-ink">{p.name}</div>
                  <div className="text-xs text-gray-500">{p.responsible} · {p.crn}</div>
                </div>
                <ModeTag mode={p.billingMode} />
              </div>
              <dl className="mt-4 space-y-1.5 text-sm">
                {p.billingMode === 'pospago' ? (
                  <>
                    <Line k="Limite de crédito" v={brl(p.creditLimit)} />
                    <Line k="Comprometido" v={brl(exp.total)} />
                    <Line k="Disponível" v={brl(availableToIssue(db, p))} strong />
                  </>
                ) : (
                  <>
                    <Line k="Saldo" v={brl(p.balance)} strong />
                    <Line k="Reservado" v={brl(exp.reserved)} />
                  </>
                )}
                <Line k="Contato" v={p.phone} />
              </dl>
              <Button variant="secondary" className="mt-4 w-full" onClick={() => setEditing(p)}>Configurar</Button>
            </Card>
          )
        })}
      </div>
      {editing && <PartnerEditor key={editing.id} p={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return <div className="flex justify-between"><dt className="text-gray-500">{k}</dt><dd className={strong ? 'font-bold text-ink' : ''}>{v}</dd></div>
}

function PartnerEditor({ p, onClose }: { p: Partner; onClose: () => void }) {
  const { run } = useStore()
  const [mode, setMode] = useState<BillingMode>(p.billingMode)
  const [limit, setLimit] = useState(String(p.creditLimit))
  const [error, setError] = useState('')
  return (
    <Modal open onClose={onClose} title={p.name}>
      <div className="space-y-4">
        <div>
          <div className="mb-2 text-sm font-semibold text-gray-700">Modo de cobrança</div>
          <div className="grid grid-cols-2 gap-2">
            {(['pospago', 'prepago'] as BillingMode[]).map((m) => (
              <button key={m} onClick={() => setMode(m)} className={`rounded-2xl p-3 text-left text-sm ring-2 ${mode === m ? 'ring-brand bg-brand-soft/50' : 'ring-gray-100'}`}>
                <div className="font-bold text-ink">{m === 'pospago' ? 'Pós-pago' : 'Pré-pago'}</div>
                <div className="text-xs text-gray-500">{m === 'pospago' ? 'Fatura mensal com limite de crédito' : 'Créditos via Pix, debitados na emissão'}</div>
              </button>
            ))}
          </div>
        </div>
        {mode === 'pospago' && (
          <label className="block text-sm font-semibold text-gray-700">
            Limite de crédito (R$)
            <input value={limit} onChange={(e) => setLimit(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric"
              className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2 font-normal outline-none focus:border-brand" />
          </label>
        )}
        {error && <Alert>{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => {
            const r = run((d) => updatePartner(d, p.id, { billingMode: mode, creditLimit: Number(limit) || 0 }, ACTOR))
            if (r.ok) onClose()
            else setError(r.error)
          }}>Salvar</Button>
        </div>
      </div>
    </Modal>
  )
}

export function PackagesPage() {
  const { db, run } = useStore()
  const [edit, setEdit] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState('')
  return (
    <>
      <PageHeader title="Pacotes e" highlight="preços" subtitle={`Tabela de parceiros versão ${db.settings.tableVersion}. Mudar o preço não altera vouchers já emitidos.`} />
      {msg && <div className="mb-4"><Alert tone="success" onClose={() => setMsg('')}>{msg}</Alert></div>}
      <div className="grid gap-4 md:grid-cols-2">
        {db.packages.map((p) => (
          <Card key={p.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <Tag tone={p.source === 'site' ? 'lime' : 'gray'}>{p.source === 'site' ? 'Pacote do site' : 'Fictício'}</Tag>
                <div className="mt-2 text-lg font-extrabold text-ink">{p.name}</div>
                <div className="text-xs text-gray-500">{p.subtitle}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-gray-400">balcão</div>
                <div className="text-sm font-semibold text-gray-500">{brl(p.listPrice)}</div>
              </div>
            </div>
            <div className="mt-3 text-xs text-gray-500">{p.exams.length} exames: {p.exams.slice(0, 6).join(', ')}{p.exams.length > 6 ? '…' : ''}</div>
            <div className="mt-4 flex items-end gap-2">
              <label className="flex-1 text-xs font-semibold text-gray-500">
                Preço parceiro (R$)
                <input value={edit[p.id] ?? String(p.partnerPrice)} onChange={(e) => setEdit({ ...edit, [p.id]: e.target.value.replace(/[^\d,.]/g, '') })}
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-base font-bold text-brand outline-none focus:border-brand" />
              </label>
              <Button variant="secondary" disabled={edit[p.id] === undefined || Number(edit[p.id].replace(',', '.')) === p.partnerPrice} onClick={() => {
                const price = Number(edit[p.id].replace(',', '.'))
                const r = run((d) => updatePackagePrice(d, p.id, price, ACTOR))
                if (r.ok) { setMsg(`${p.name} atualizado para ${brl(price)} (nova versão da tabela).`); setEdit((cur) => { const next = { ...cur }; delete next[p.id]; return next }) }
              }}>Salvar</Button>
            </div>
            <div className="mt-2 text-xs text-gray-400">Margem de referência: {Math.round((1 - p.partnerPrice / p.listPrice) * 100)}% abaixo do balcão</div>
          </Card>
        ))}
      </div>
    </>
  )
}

export function AuditPage() {
  const { db } = useStore()
  const [q, setQ] = useState('')
  const events = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return db.events
    const ids = new Set(db.vouchers.filter((v) => v.code.toLowerCase().includes(s)).map((v) => v.id))
    return db.events.filter((e) => (e.voucherId && ids.has(e.voucherId)) || `${e.actor} ${e.note ?? ''}`.toLowerCase().includes(s))
  }, [db, q])
  return (
    <>
      <PageHeader title="Trilha de" highlight="auditoria" subtitle="Cada mudança registra usuário, data, status anterior, novo status e justificativa." />
      <Card>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar por código, usuário ou texto"
          className="mb-5 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-brand sm:w-80" />
        <Timeline events={events.slice(0, 60)} />
      </Card>
    </>
  )
}
