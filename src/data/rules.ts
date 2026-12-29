// Regras de negócio do voucher. Funções puras sobre o DB: no MVP, viram a camada de serviço do backend
// (é lá que a validação precisa acontecer, nunca só no navegador).

import { addDays, competenceOf, nowIso, token, uid } from '../lib/format'
import type { AuditEvent, DB, Invoice, ItemStatus, Partner, Voucher, VoucherStatus } from './types'

export type Result<T = void> = { ok: true; value: T } | { ok: false; error: string }
const ok = <T,>(value: T): Result<T> => ({ ok: true, value })
const fail = (error: string): Result<never> => ({ ok: false, error })

const OPEN: VoucherStatus[] = ['emitido', 'em_atendimento']
const BILLABLE: VoucherStatus[] = ['atendido', 'atendido_parcial']

function log(db: DB, e: Omit<AuditEvent, 'id' | 'at'> & { at?: string }) {
  db.events.unshift({ id: uid(), at: e.at ?? nowIso(), ...e })
}

function credit(db: DB, partner: Partner, amount: number, description: string, at = nowIso()) {
  partner.balance = Math.round((partner.balance + amount) * 100) / 100
  db.ledger.unshift({ id: uid(), partnerId: partner.id, at, amount, description })
}

/** Vence vouchers emitidos cuja validade passou (rodaria como job agendado no MVP). */
export function sweepExpired(db: DB) {
  const now = nowIso()
  for (const v of db.vouchers) {
    if (v.status === 'emitido' && v.expiresAt < now) {
      v.status = 'expirado'
      log(db, { actor: 'Sistema', voucherId: v.id, partnerId: v.partnerId, from: 'emitido', to: 'expirado', note: 'Validade encerrada' })
      const p = db.partners.find((x) => x.id === v.partnerId)
      if (p?.billingMode === 'prepago') credit(db, p, v.price, `Estorno ${v.code} (expirado)`)
    }
  }
}

export function partnerExposure(db: DB, partnerId: string) {
  const vs = db.vouchers.filter((v) => v.partnerId === partnerId)
  const reserved = vs.filter((v) => OPEN.includes(v.status)).reduce((s, v) => s + v.price, 0)
  const toInvoice = vs.filter((v) => BILLABLE.includes(v.status)).reduce((s, v) => s + (v.billedAmount ?? 0), 0)
  const openInvoices = db.invoices
    .filter((i) => i.partnerId === partnerId && i.status === 'aberta')
    .reduce((s, i) => s + i.total, 0)
  return { reserved, toInvoice, openInvoices, total: reserved + toInvoice + openInvoices }
}

export function overdueInvoices(db: DB, partnerId: string) {
  const now = nowIso()
  return db.invoices.filter((i) => i.partnerId === partnerId && i.status === 'aberta' && i.dueDate < now)
}

/** Quanto o parceiro ainda pode emitir agora. */
export function availableToIssue(db: DB, partner: Partner) {
  if (partner.billingMode === 'prepago') return partner.balance
  return Math.max(0, partner.creditLimit - partnerExposure(db, partner.id).total)
}

export function issueVoucher(
  db: DB,
  input: {
    partnerId: string
    patient: { name: string; cpf: string; phone: string }
    packageId: string
    asSolicitation: boolean
    consentLgpd: boolean
  },
): Result<Voucher> {
  const partner = db.partners.find((p) => p.id === input.partnerId)
  const pkg = db.packages.find((p) => p.id === input.packageId)
  if (!partner || !partner.active) return fail('Parceiro inativo.')
  if (!pkg || !pkg.active) return fail('Pacote indisponível.')
  if (!input.consentLgpd) return fail('É preciso registrar o consentimento do paciente.')
  if (partner.billingMode === 'pospago' && overdueInvoices(db, partner.id).length)
    return fail('Existe fatura vencida. A emissão fica bloqueada até a regularização.')
  const available = availableToIssue(db, partner)
  if (pkg.partnerPrice > available)
    return fail(
      partner.billingMode === 'prepago'
        ? 'Saldo de créditos insuficiente. Adicione créditos para emitir.'
        : 'Limite de crédito insuficiente para este pacote.',
    )

  const at = nowIso()
  const v: Voucher = {
    id: uid(),
    code: `AC-${new Date().getFullYear()}-${String(db.seq).padStart(5, '0')}`,
    token: token(),
    partnerId: partner.id,
    patient: input.patient,
    consentLgpd: true,
    packageId: pkg.id,
    packageName: pkg.name,
    price: pkg.partnerPrice,
    tableVersion: db.settings.tableVersion,
    asSolicitation: input.asSolicitation,
    requester: input.asSolicitation ? { name: partner.responsible, crn: partner.crn } : undefined,
    items: pkg.exams.map((name) => ({ name, status: 'pendente' })),
    status: 'emitido',
    issuedAt: at,
    expiresAt: addDays(at, db.settings.validityDays),
  }
  db.seq += 1
  db.vouchers.unshift(v)
  log(db, { actor: partner.responsible, voucherId: v.id, partnerId: partner.id, to: 'emitido', note: `Pacote ${pkg.name}` })
  if (partner.billingMode === 'prepago') credit(db, partner, -v.price, `Voucher ${v.code} emitido`)
  return ok(v)
}

export function cancelVoucher(db: DB, id: string, actor: string, reason: string): Result {
  const v = db.vouchers.find((x) => x.id === id)
  if (!v) return fail('Voucher não encontrado.')
  if (v.status !== 'emitido') return fail('Só é possível cancelar um voucher que ainda não foi usado.')
  v.status = 'cancelado'
  log(db, { actor, voucherId: v.id, partnerId: v.partnerId, from: 'emitido', to: 'cancelado', note: reason })
  const p = db.partners.find((x) => x.id === v.partnerId)
  if (p?.billingMode === 'prepago') credit(db, p, v.price, `Estorno ${v.code} (cancelado)`)
  return ok(undefined)
}

/** Explica por que um voucher não pode ser atendido (ou null se pode). */
export function blockReason(v: Voucher): string | null {
  switch (v.status) {
    case 'emitido':
      return v.expiresAt < nowIso() ? 'Voucher expirado.' : null
    case 'em_atendimento':
      return null
    case 'expirado':
      return `Voucher expirado em ${new Date(v.expiresAt).toLocaleDateString('pt-BR')}.`
    case 'cancelado':
      return 'Voucher cancelado pelo parceiro.'
    default:
      return `Voucher já utilizado (OS ${v.osNumber ?? '—'}).`
  }
}

export function startAttendance(db: DB, id: string, actor: string): Result {
  const v = db.vouchers.find((x) => x.id === id)
  if (!v) return fail('Voucher não encontrado.')
  const block = blockReason(v)
  if (block) return fail(block)
  if (v.status === 'em_atendimento') return ok(undefined)
  v.status = 'em_atendimento'
  log(db, { actor, voucherId: v.id, partnerId: v.partnerId, from: 'emitido', to: 'em_atendimento', note: 'Documento conferido · voucher reservado' })
  return ok(undefined)
}

export function releaseAttendance(db: DB, id: string, actor: string): Result {
  const v = db.vouchers.find((x) => x.id === id)
  if (!v || v.status !== 'em_atendimento') return fail('Voucher não está em atendimento.')
  v.status = 'emitido'
  log(db, { actor, voucherId: v.id, partnerId: v.partnerId, from: 'em_atendimento', to: 'emitido', note: 'Reserva liberada sem atendimento' })
  return ok(undefined)
}

export function billedAmountFor(db: DB, v: Voucher, statuses: ItemStatus[]) {
  const done = statuses.filter((s) => s === 'realizado').length
  if (done === 0) return 0
  if (db.settings.partialRule === 'integral') return v.price
  return Math.round(((v.price * done) / statuses.length) * 100) / 100
}

export function confirmAttendance(db: DB, id: string, actor: string, osNumber: string, statuses: ItemStatus[]): Result<Voucher> {
  const v = db.vouchers.find((x) => x.id === id)
  if (!v || v.status !== 'em_atendimento') return fail('Inicie o atendimento antes de confirmar.')
  if (!osNumber.trim()) return fail('Informe o número da OS do Smart.')
  if (db.vouchers.some((x) => x.id !== v.id && x.osNumber === osNumber.trim()))
    return fail('Essa OS já está vinculada a outro voucher.')
  if (statuses.some((s) => s === 'pendente')) return fail('Marque cada exame como realizado ou não realizado.')
  const done = statuses.filter((s) => s === 'realizado').length
  if (done === 0) return fail('Nenhum exame realizado: libere a reserva em vez de confirmar.')

  v.items = v.items.map((it, i) => ({ ...it, status: statuses[i] }))
  v.osNumber = osNumber.trim()
  v.attendedAt = nowIso()
  v.billedAmount = billedAmountFor(db, v, statuses)
  v.status = done === v.items.length ? 'atendido' : 'atendido_parcial'
  log(db, {
    actor, voucherId: v.id, partnerId: v.partnerId, from: 'em_atendimento', to: v.status,
    note: `Vínculo à OS Smart ${v.osNumber} · ${done}/${v.items.length} itens`,
  })
  const p = db.partners.find((x) => x.id === v.partnerId)
  if (p?.billingMode === 'prepago' && v.billedAmount < v.price)
    credit(db, p, Math.round((v.price - v.billedAmount) * 100) / 100, `Estorno parcial ${v.code}`)
  return ok(v)
}

/** Vouchers atendidos e ainda não faturados de um parceiro pós-pago, na competência. */
export function pendingForInvoice(db: DB, partnerId: string, competence: string) {
  return db.vouchers.filter(
    (v) => v.partnerId === partnerId && BILLABLE.includes(v.status) && v.attendedAt && competenceOf(v.attendedAt) === competence,
  )
}

/** Vouchers do parceiro emitidos na competência que NÃO entram na fatura (para a conferência). */
export function notBilledInCompetence(db: DB, partnerId: string, competence: string) {
  return db.vouchers.filter(
    (v) =>
      v.partnerId === partnerId &&
      ['expirado', 'cancelado', 'emitido', 'em_atendimento'].includes(v.status) &&
      competenceOf(v.issuedAt) === competence,
  )
}

export function competencesWithPending(db: DB) {
  const set = new Set<string>()
  for (const v of db.vouchers) if (BILLABLE.includes(v.status) && v.attendedAt) set.add(competenceOf(v.attendedAt))
  return [...set].sort().reverse()
}

export function issueInvoice(db: DB, partnerId: string, competence: string, actor: string): Result<Invoice> {
  const partner = db.partners.find((p) => p.id === partnerId)
  if (!partner) return fail('Parceiro não encontrado.')
  if (partner.billingMode !== 'pospago') return fail('Parceiro pré-pago não recebe fatura: o consumo é debitado do saldo.')
  const vs = pendingForInvoice(db, partnerId, competence)
  if (!vs.length) return fail('Nada a faturar nesta competência.')
  const [y, m] = competence.split('-').map(Number)
  const count = db.invoices.filter((i) => i.competence === competence).length + 1
  const inv: Invoice = {
    id: uid(),
    number: `FAT-${competence.replace('-', '')}-${String(count).padStart(3, '0')}`,
    partnerId,
    competence,
    lines: vs.map((v) => ({
      voucherId: v.id, code: v.code, osNumber: v.osNumber, attendedAt: v.attendedAt, packageName: v.packageName, status: v.status,
      done: v.items.filter((i) => i.status === 'realizado').length, total: v.items.length, amount: v.billedAmount ?? 0,
    })),
    total: Math.round(vs.reduce((s, v) => s + (v.billedAmount ?? 0), 0) * 100) / 100,
    issuedAt: nowIso(),
    dueDate: new Date(y, m, db.settings.dueDay, 18).toISOString(),
    status: 'aberta',
  }
  db.invoices.unshift(inv)
  for (const v of vs) {
    log(db, { actor, voucherId: v.id, partnerId, from: v.status, to: 'faturado', note: `Fatura ${inv.number}` })
    v.status = 'faturado'
    v.invoiceId = inv.id
  }
  return ok(inv)
}

export function markInvoicePaid(db: DB, id: string, actor: string): Result {
  const inv = db.invoices.find((i) => i.id === id)
  if (!inv || inv.status === 'paga') return fail('Fatura já está paga.')
  inv.status = 'paga'
  inv.paidAt = nowIso()
  log(db, { actor, partnerId: inv.partnerId, to: 'fatura_paga', note: `Fatura ${inv.number} baixada` })
  return ok(undefined)
}

export function addCredits(db: DB, partnerId: string, amount: number, actor: string): Result {
  const p = db.partners.find((x) => x.id === partnerId)
  if (!p || p.billingMode !== 'prepago') return fail('Parceiro não é pré-pago.')
  if (!(amount > 0)) return fail('Informe um valor maior que zero.')
  credit(db, p, amount, 'Compra de créditos via Pix')
  log(db, { actor, partnerId, to: 'credito_adicionado', note: `+ R$ ${amount.toFixed(2)}` })
  return ok(undefined)
}

export function updatePartner(db: DB, id: string, patch: Partial<Partner>, actor: string): Result {
  const p = db.partners.find((x) => x.id === id)
  if (!p) return fail('Parceiro não encontrado.')
  if (patch.billingMode && patch.billingMode !== p.billingMode) {
    const open = db.vouchers.some((v) => v.partnerId === id && [...OPEN, ...BILLABLE].includes(v.status))
    if (open) return fail('Há vouchers em aberto ou não faturados. Feche o ciclo antes de trocar o modo de cobrança.')
  }
  Object.assign(p, patch)
  log(db, { actor, partnerId: id, to: 'parceiro_atualizado', note: Object.keys(patch).join(', ') })
  return ok(undefined)
}

export function updatePackagePrice(db: DB, id: string, price: number, actor: string): Result {
  const p = db.packages.find((x) => x.id === id)
  if (!p) return fail('Pacote não encontrado.')
  if (!(price > 0)) return fail('Preço inválido.')
  const old = p.partnerPrice
  p.partnerPrice = price
  db.settings.tableVersion += 1
  log(db, { actor, to: 'tabela_atualizada', note: `${p.name}: R$ ${old.toFixed(2)} → R$ ${price.toFixed(2)} (tabela v${db.settings.tableVersion})` })
  return ok(undefined)
}
