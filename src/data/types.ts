// Modelo de dados do protótipo. Pensado para virar tabelas no MVP (Postgres/Supabase).

export type BillingMode = 'pospago' | 'prepago'

export type VoucherStatus =
  | 'emitido'
  | 'em_atendimento'
  | 'atendido'
  | 'atendido_parcial'
  | 'faturado'
  | 'expirado'
  | 'cancelado'

export type ItemStatus = 'pendente' | 'realizado' | 'nao_realizado'

export type Role = 'parceiro' | 'recepcao' | 'financeiro'

export interface Package {
  id: string
  name: string
  subtitle: string
  exams: string[]
  /** Preço de balcão ao paciente (referência do site). */
  listPrice: number
  /** Preço de tabela para o parceiro (o que o Anácli fatura). */
  partnerPrice: number
  source: 'site' | 'ficticio'
  prep: string
  active: boolean
}

export interface Partner {
  id: string
  name: string
  kind: 'clinica' | 'nutricionista'
  responsible: string
  crn: string
  phone: string
  billingMode: BillingMode
  /** Pós-pago: limite de exposição (vouchers em aberto + não faturados + faturas abertas). */
  creditLimit: number
  /** Pré-pago: saldo de créditos. */
  balance: number
  active: boolean
}

export interface VoucherItem {
  name: string
  status: ItemStatus
}

export interface Voucher {
  id: string
  code: string
  token: string
  partnerId: string
  patient: { name: string; cpf: string; phone: string }
  consentLgpd: boolean
  packageId: string
  packageName: string
  /** Preço congelado no momento da emissão. */
  price: number
  tableVersion: number
  asSolicitation: boolean
  requester?: { name: string; crn: string }
  items: VoucherItem[]
  status: VoucherStatus
  issuedAt: string
  expiresAt: string
  osNumber?: string
  attendedAt?: string
  billedAmount?: number
  invoiceId?: string
}

export interface AuditEvent {
  id: string
  at: string
  actor: string
  voucherId?: string
  partnerId?: string
  from?: string
  to: string
  note?: string
}

export interface InvoiceLine {
  voucherId: string
  code: string
  osNumber?: string
  attendedAt?: string
  packageName: string
  status: VoucherStatus
  done: number
  total: number
  amount: number
}

export interface Invoice {
  id: string
  number: string
  partnerId: string
  competence: string // AAAA-MM
  lines: InvoiceLine[]
  total: number
  issuedAt: string
  dueDate: string
  status: 'aberta' | 'paga'
  paidAt?: string
}

export interface LedgerEntry {
  id: string
  partnerId: string
  at: string
  amount: number // + crédito, - débito
  description: string
}

export interface Settings {
  validityDays: number
  dueDay: number
  partialRule: 'proporcional' | 'integral'
  tableVersion: number
}

export interface DB {
  packages: Package[]
  partners: Partner[]
  vouchers: Voucher[]
  events: AuditEvent[]
  invoices: Invoice[]
  ledger: LedgerEntry[]
  settings: Settings
  seq: number
}
