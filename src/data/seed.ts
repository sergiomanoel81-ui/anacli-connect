import { addDays, competenceOf, token, uid } from '../lib/format'
import type { AuditEvent, DB, Invoice, LedgerEntry, Package, Partner, Voucher, VoucherStatus } from './types'

// Todos os dados abaixo são FICTÍCIOS, exceto a composição dos pacotes Check-up Fitness,
// copiada do site público do Anácli (preço de parceiro é fictício).

const PERFORMANCE = [
  'Hemograma completo', 'Ferritina', 'Glicose', 'Hemoglobina glicada (HbA1c)', 'TSH',
  'Colesterol total', 'HDL colesterol', 'LDL colesterol', 'Triglicerídeos', 'Ureia',
  'Creatinina', 'TGO (AST)', 'TGP (ALT)', 'Bilirrubinas', 'Sódio', 'Potássio', 'Cálcio',
  'Creatina Fosfoquinase (CPK)', 'Ácido lático', 'Proteínas totais e frações', 'Ácido úrico',
  'Urina Tipo I / Sumário de Urina',
]

const ESSENCIAL = [
  'Hemograma completo', 'Ferritina', 'Glicose', 'Hemoglobina glicada (HbA1c)', 'TSH',
  'Colesterol total', 'HDL colesterol', 'LDL colesterol', 'Triglicerídeos', 'Ureia',
  'Creatinina', 'TGO (AST)', 'TGP (ALT)', 'Sódio', 'Potássio', 'Ácido úrico',
  'Urina Tipo I / Sumário de Urina',
]

const PREP_JEJUM = 'Jejum de 8 horas (água liberada). Evitar atividade física intensa nas 24 h anteriores.'

export const seedPackages: Package[] = [
  {
    id: 'pkg-performance', name: 'Check-up Performance', subtitle: 'Pacote completo para quem busca alto desempenho',
    exams: PERFORMANCE, listPrice: 117, partnerPrice: 89, source: 'site', prep: PREP_JEJUM, active: true,
  },
  {
    id: 'pkg-essencial', name: 'Check-up Essencial', subtitle: 'Exames preventivos para começar com consciência',
    exams: ESSENCIAL, listPrice: 97, partnerPrice: 72, source: 'site', prep: PREP_JEJUM, active: true,
  },
  {
    id: 'pkg-nutri-basico', name: 'Nutri Básico', subtitle: 'Triagem metabólica para primeira consulta',
    exams: ['Hemograma completo', 'Glicose', 'Colesterol total', 'HDL colesterol', 'LDL colesterol', 'Triglicerídeos', 'TSH', 'Ferritina'],
    listPrice: 79, partnerPrice: 59, source: 'ficticio', prep: PREP_JEJUM, active: true,
  },
  {
    id: 'pkg-nutri-vitaminas', name: 'Nutri Vitaminas & Minerais', subtitle: 'Investigação de deficiências nutricionais',
    exams: ['Vitamina D (25-OH)', 'Vitamina B12', 'Ácido fólico', 'Ferritina', 'Ferro sérico', 'Zinco', 'Magnésio'],
    listPrice: 189, partnerPrice: 145, source: 'ficticio', prep: 'Jejum de 4 horas (água liberada).', active: true,
  },
]

export const seedPartners: Partner[] = [
  {
    id: 'p-nutrimais', name: 'Clínica Nutri+', kind: 'clinica', responsible: 'Dra. Ana Ribeiro', crn: 'CRN-5 00001',
    phone: '(75) 99999-0001', billingMode: 'pospago', creditLimit: 3000, balance: 0, active: true,
  },
  {
    id: 'p-carla', name: 'Carla Menezes Nutrição', kind: 'nutricionista', responsible: 'Carla Menezes', crn: 'CRN-5 00002',
    phone: '(75) 99999-0002', billingMode: 'prepago', creditLimit: 0, balance: 0, active: true,
  },
  {
    id: 'p-vida', name: 'Espaço Vida Saudável', kind: 'clinica', responsible: 'Dr. Paulo Freitas', crn: 'CRN-5 00003',
    phone: '(75) 99999-0003', billingMode: 'pospago', creditLimit: 1500, balance: 0, active: true,
  },
]

export function buildSeed(): DB {
  const now = new Date()
  now.setHours(10, 0, 0, 0)
  const T = now.toISOString()
  const day = (n: number, h = 9) => {
    const d = new Date(addDays(T, n))
    d.setHours(h, 15, 0, 0)
    return d.toISOString()
  }

  const packages = structuredClone(seedPackages)
  const partners = structuredClone(seedPartners)
  const pkg = (id: string) => packages.find((p) => p.id === id)!
  const partner = (id: string) => partners.find((p) => p.id === id)!

  const vouchers: Voucher[] = []
  const events: AuditEvent[] = []
  const ledger: LedgerEntry[] = []
  const invoices: Invoice[] = []

  const ev = (at: string, actor: string, v: Voucher, to: string, from?: string, note?: string) =>
    events.push({ id: uid(), at, actor, voucherId: v.id, partnerId: v.partnerId, from, to, note })

  const make = (o: {
    n: number; partnerId: string; pkgId: string; patient: string; cpf: string; issued: number
    status: VoucherStatus; attended?: number; os?: string; missing?: string[]; solicitation?: boolean
  }): Voucher => {
    const p = pkg(o.pkgId)
    const pa = partner(o.partnerId)
    const issuedAt = day(o.issued, 8)
    const v: Voucher = {
      id: uid(), code: `AC-${new Date(issuedAt).getFullYear()}-${String(o.n).padStart(5, '0')}`, token: token(),
      partnerId: o.partnerId,
      patient: { name: o.patient, cpf: o.cpf, phone: '(75) 98888-0000' },
      consentLgpd: true, packageId: p.id, packageName: p.name, price: p.partnerPrice, tableVersion: 1,
      asSolicitation: o.solicitation ?? true,
      requester: { name: pa.responsible, crn: pa.crn },
      items: p.exams.map((name) => ({ name, status: 'pendente' })),
      status: 'emitido', issuedAt, expiresAt: addDays(issuedAt, 30),
    }
    ev(issuedAt, pa.responsible, v, 'emitido', undefined, `Pacote ${p.name} · ${pa.name}`)
    if (pa.billingMode === 'prepago') {
      ledger.push({ id: uid(), partnerId: pa.id, at: issuedAt, amount: -v.price, description: `Voucher ${v.code} emitido` })
    }
    if (o.attended !== undefined) {
      const at = day(o.attended, 7)
      v.items = v.items.map((it) => ({ ...it, status: o.missing?.includes(it.name) ? 'nao_realizado' : 'realizado' }))
      const done = v.items.filter((i) => i.status === 'realizado').length
      v.osNumber = o.os
      v.attendedAt = at
      v.billedAmount = Math.round((v.price * done) / v.items.length * 100) / 100
      v.status = done === v.items.length ? 'atendido' : 'atendido_parcial'
      ev(at, 'Recepção · Juliana', v, 'em_atendimento', 'emitido', 'Documento conferido')
      ev(at, 'Recepção · Juliana', v, v.status, 'em_atendimento', `Vínculo à OS Smart ${o.os} · ${done}/${v.items.length} itens`)
      if (pa.billingMode === 'prepago' && v.billedAmount < v.price) {
        ledger.push({ id: uid(), partnerId: pa.id, at, amount: v.price - v.billedAmount, description: `Estorno parcial ${v.code}` })
      }
    }
    if (o.status === 'expirado') {
      v.status = 'expirado'
      v.expiresAt = day(o.issued + 30, 23)
      ev(v.expiresAt, 'Sistema', v, 'expirado', 'emitido', 'Validade de 30 dias encerrada')
    }
    if (o.status === 'cancelado') {
      v.status = 'cancelado'
      ev(day(o.issued + 1, 11), pa.responsible, v, 'cancelado', 'emitido', 'Paciente desistiu da consulta')
    }
    vouchers.push(v)
    return v
  }

  // Crédito inicial da nutricionista pré-paga
  ledger.push({ id: uid(), partnerId: 'p-carla', at: day(-35, 14), amount: 500, description: 'Compra de créditos via Pix' })

  // Mês anterior: já faturado e pago
  const old1 = make({ n: 451, partnerId: 'p-nutrimais', pkgId: 'pkg-essencial', patient: 'Roberto Almeida Santos', cpf: '111.222.333-44', issued: -52, status: 'atendido', attended: -47, os: '10411' })
  const old2 = make({ n: 455, partnerId: 'p-nutrimais', pkgId: 'pkg-nutri-basico', patient: 'Fernanda Costa Lima', cpf: '222.333.444-55', issued: -49, status: 'atendido', attended: -45, os: '10448' })
  {
    const attended = [old1, old2]
    const comp = competenceOf(old1.attendedAt!)
    const [y, m] = comp.split('-').map(Number)
    const inv: Invoice = {
      id: uid(), number: `FAT-${comp.replace('-', '')}-001`, partnerId: 'p-nutrimais', competence: comp,
      lines: attended.map((v) => ({
        voucherId: v.id, code: v.code, osNumber: v.osNumber, attendedAt: v.attendedAt, packageName: v.packageName,
        status: v.status, done: v.items.filter((i) => i.status === 'realizado').length, total: v.items.length, amount: v.billedAmount!,
      })),
      total: attended.reduce((s, v) => s + (v.billedAmount ?? 0), 0),
      issuedAt: new Date(y, m, 1, 9).toISOString(),
      dueDate: new Date(y, m, 10, 18).toISOString(),
      status: 'paga', paidAt: new Date(y, m, 8, 15).toISOString(),
    }
    invoices.push(inv)
    for (const v of attended) {
      ev(inv.issuedAt, 'Financeiro · Marcos', v, 'faturado', v.status, `Fatura ${inv.number}`)
      v.status = 'faturado'
      v.invoiceId = inv.id
    }
  }

  // Mês corrente
  make({ n: 465, partnerId: 'p-nutrimais', pkgId: 'pkg-essencial', patient: 'Lucas Oliveira Prado', cpf: '333.444.555-66', issued: -40, status: 'expirado' })
  make({ n: 470, partnerId: 'p-vida', pkgId: 'pkg-essencial', patient: 'Patrícia Gomes Rocha', cpf: '444.555.666-77', issued: -20, status: 'atendido', attended: -16, os: '10776' })
  make({ n: 471, partnerId: 'p-nutrimais', pkgId: 'pkg-essencial', patient: 'Beatriz Nunes Carvalho', cpf: '555.666.777-88', issued: -19, status: 'atendido', attended: -15, os: '10790' })
  make({ n: 476, partnerId: 'p-nutrimais', pkgId: 'pkg-performance', patient: 'Rafael Teixeira Melo', cpf: '666.777.888-99', issued: -12, status: 'atendido', attended: -10, os: '10852', missing: ['Ácido lático'] })
  make({ n: 478, partnerId: 'p-carla', pkgId: 'pkg-nutri-basico', patient: 'Juliana Martins Reis', cpf: '777.888.999-00', issued: -9, status: 'atendido', attended: -8, os: '10871' })
  make({ n: 479, partnerId: 'p-vida', pkgId: 'pkg-nutri-basico', patient: 'André Luiz Barbosa', cpf: '888.999.000-11', issued: -6, status: 'cancelado' })
  make({ n: 480, partnerId: 'p-nutrimais', pkgId: 'pkg-performance', patient: 'João Pereira Silva', cpf: '999.000.111-22', issued: -3, status: 'emitido' })
  make({ n: 481, partnerId: 'p-carla', pkgId: 'pkg-nutri-vitaminas', patient: 'Camila Duarte Souza', cpf: '123.123.123-12', issued: -2, status: 'emitido' })
  make({ n: 482, partnerId: 'p-nutrimais', pkgId: 'pkg-performance', patient: 'Maria Souza Andrade', cpf: '321.456.789-10', issued: -1, status: 'emitido' })

  // Saldo pré-pago = soma do extrato
  for (const p of partners) {
    if (p.billingMode === 'prepago') {
      p.balance = ledger.filter((l) => l.partnerId === p.id).reduce((s, l) => s + l.amount, 0)
    }
  }

  vouchers.sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
  events.sort((a, b) => b.at.localeCompare(a.at))
  ledger.sort((a, b) => b.at.localeCompare(a.at))

  return {
    packages, partners, vouchers, events, invoices, ledger,
    settings: { validityDays: 30, dueDay: 10, partialRule: 'proporcional', tableVersion: 1 },
    seq: 483,
  }
}
