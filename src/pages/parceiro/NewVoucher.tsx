import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, ChevronDown, Copy, ExternalLink, MessageCircle, ShieldCheck } from 'lucide-react'
import { VoucherCard } from '../../components/VoucherCard'
import { Alert, Button, Card, Field, Modal, PageHeader, Tag, cx } from '../../components/ui'
import { availableToIssue, issueVoucher } from '../../data/rules'
import { useStore } from '../../data/store'
import type { Voucher } from '../../data/types'
import { brl, fmtDate, formatCpf, formatPhone, onlyDigits, voucherUrl } from '../../lib/format'
import { usePartner } from './PartnerLayout'
import { Info, Term } from '../../components/Info'
import { explain as explainTerm } from '../../components/glossary'

const STEPS = ['Paciente', 'Pacote', 'Revisão']
const EXAMPLE = { name: 'Larissa Campos Ferreira', cpf: '135.792.468-00', phone: '(75) 98123-4567' }

export function NewVoucher() {
  const { db, run } = useStore()
  const partner = usePartner()
  const [params] = useSearchParams()
  const example = params.get('exemplo') === '1'
  const [step, setStep] = useState(example ? 1 : 0)
  const [patient, setPatient] = useState(example ? EXAMPLE : { name: '', cpf: '', phone: '' })
  const [consent, setConsent] = useState(example)
  const [touched, setTouched] = useState(false)
  const [packageId, setPackageId] = useState<string>('')
  const [asSolicitation, setAsSolicitation] = useState(true)
  const [error, setError] = useState('')
  const [created, setCreated] = useState<Voucher | null>(null)

  const pkgs = db.packages.filter((p) => p.active)
  const pkg = pkgs.find((p) => p.id === packageId)
  const available = availableToIssue(db, partner)

  const errors = {
    name: patient.name.trim().split(/\s+/).length < 2 ? 'Informe nome e sobrenome.' : '',
    cpf: onlyDigits(patient.cpf).length !== 11 ? 'CPF com 11 dígitos.' : '',
    phone: onlyDigits(patient.phone).length < 10 ? 'Celular com DDD.' : '',
    consent: consent ? '' : 'Registre o consentimento do paciente.',
  }
  const step1Valid = !errors.name && !errors.cpf && !errors.phone && !errors.consent

  const fill = () => {
    setPatient(EXAMPLE)
    setConsent(true)
  }

  const submit = () => {
    const r = run((d) => issueVoucher(d, { partnerId: partner.id, patient, packageId, asSolicitation, consentLgpd: consent }))
    if (r.ok) setCreated(r.value)
    else setError(r.error)
  }

  if (created) return <Created v={created} partnerName={partner.name} onNew={() => {
    setCreated(null); setStep(0); setPatient({ name: '', cpf: '', phone: '' }); setConsent(false); setPackageId(''); setTouched(false)
  }} />

  return (
    <>
      <PageHeader title="Novo" highlight="voucher" subtitle="Três passos. O preço fica congelado no voucher na hora da emissão."
        info="Aqui a nutricionista gera o voucher do paciente em 3 passos: dados do paciente, escolha do pacote e revisão. No fim, manda o link pelo WhatsApp." />

      <ol className="mb-5 flex items-center gap-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={cx('flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
              i < step ? 'bg-lime text-white' : i === step ? 'bg-brand text-white' : 'bg-white text-gray-400')}>
              {i < step ? <Check className="size-4" /> : i + 1}
            </span>
            <span className={cx('text-sm font-semibold', i === step ? 'text-ink' : 'text-gray-400')}>{s}</span>
            {i < STEPS.length - 1 && <span className="mx-1 h-px flex-1 bg-gray-300" />}
          </li>
        ))}
      </ol>

      <Card>
        {step === 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-ink">Dados do paciente</h2>
              <button onClick={fill} className="text-xs font-semibold text-brand hover:underline">Preencher exemplo</button>
            </div>
            <p className="text-sm text-gray-500">Só o necessário para a recepção identificar o paciente (minimização de dados, LGPD).</p>
            <Field label="Nome completo" value={patient.name} onChange={(e) => setPatient({ ...patient, name: e.target.value })} error={touched ? errors.name : ''} placeholder="Ex.: Maria Souza Andrade" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="CPF" inputMode="numeric" value={patient.cpf} onChange={(e) => setPatient({ ...patient, cpf: formatCpf(e.target.value) })} error={touched ? errors.cpf : ''} hint="Conferido com documento na recepção" placeholder="000.000.000-00" />
              <Field label="Celular (WhatsApp)" inputMode="tel" value={patient.phone} onChange={(e) => setPatient({ ...patient, phone: formatPhone(e.target.value) })} error={touched ? errors.phone : ''} placeholder="(75) 90000-0000" />
            </div>
            <label className={cx('flex items-start gap-3 rounded-2xl border p-3.5 text-sm', touched && errors.consent ? 'border-red-300 bg-red-50' : 'border-gray-200')}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-[#ff006a]" />
              <span>
                <span className="flex items-center gap-1.5 font-semibold text-ink"><ShieldCheck className="size-4 text-lime-dark" /> Consentimento do paciente</span>
                <span className="text-gray-500">O paciente autoriza o compartilhamento dos dados com o Laboratório Anácli para realização dos exames e, futuramente, o acesso do parceiro ao status do atendimento.</span>
              </span>
            </label>
            <div className="flex justify-end">
              <Button onClick={() => { setTouched(true); if (step1Valid) setStep(1) }}>Continuar</Button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-ink">Escolha o pacote</h2>
              <span className="text-xs text-gray-500">
                <Term label="Limite disponível" />: <b className="text-ink">{brl(available)}</b>
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {pkgs.map((p) => (
                <PackageOption key={p.id} p={p} selected={p.id === packageId} disabled={p.partnerPrice > available} onSelect={() => setPackageId(p.id)} />
              ))}
            </div>
            <label className="flex items-start gap-3 rounded-2xl border border-lime/40 bg-lime-soft p-3.5 text-sm">
              <input type="checkbox" checked={asSolicitation} onChange={(e) => setAsSolicitation(e.target.checked)} className="mt-0.5 size-4 accent-[#acc125]" />
              <span>
                <span className="flex flex-wrap items-center gap-2 font-semibold text-ink">Usar o voucher como solicitação de exames <Info label="Solicitação de exames" text={explainTerm('Solicitação de exames')!} /> <Tag tone="amber">a validar</Tag></span>
                <span className="text-gray-600">Inclui "Solicitado por {partner.responsible} · {partner.crn}". Depende de validação jurídica e ética antes do uso real.</span>
              </span>
            </label>
            <div className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(0)}>Voltar</Button>
              <Button disabled={!pkg} onClick={() => setStep(2)}>Continuar</Button>
            </div>
          </div>
        )}

        {step === 2 && pkg && (
          <div className="space-y-4">
            <h2 className="font-bold text-ink">Revise antes de emitir</h2>
            <dl className="grid gap-x-6 gap-y-2 rounded-2xl bg-gray-50 p-4 text-sm sm:grid-cols-2">
              <Row k="Paciente" v={patient.name} />
              <Row k="CPF" v={patient.cpf} />
              <Row k="Celular" v={patient.phone} />
              <Row k="Pacote" v={`${pkg.name} (${pkg.exams.length} exames)`} />
              <Row k="Valor de tabela (cobrado do parceiro)" v={brl(pkg.partnerPrice)} />
              <Row k="Validade" v={`${db.settings.validityDays} dias`} />
              <Row k="Solicitação com CRN" v={asSolicitation ? 'Sim' : 'Não'} />
              <Row k="Cobrança" v="Entra na fatura do mês só se for atendido" />
            </dl>
            {error && <Alert onClose={() => setError('')}>{error}</Alert>}
            <div className="flex justify-between">
              <Button variant="ghost" onClick={() => setStep(1)}>Voltar</Button>
              <Button onClick={submit}>Gerar voucher</Button>
            </div>
          </div>
        )}
      </Card>
    </>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs text-gray-400"><Term label={k} /></dt>
      <dd className="font-semibold text-ink">{v}</dd>
    </div>
  )
}

function PackageOption({ p, selected, disabled, onSelect }: {
  p: { name: string; subtitle: string; exams: string[]; partnerPrice: number; listPrice: number; source: string }
  selected: boolean; disabled: boolean; onSelect: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className={cx('rounded-2xl border-2 p-4 transition', selected ? 'border-brand bg-brand-soft/40' : 'border-gray-100 hover:border-gray-200', disabled && 'opacity-50')}>
      <button type="button" disabled={disabled} onClick={onSelect} className="w-full text-left disabled:cursor-not-allowed">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Tag tone={p.source === 'site' ? 'lime' : 'gray'}>{p.source === 'site' ? 'Pacote do site' : 'Fictício'}</Tag>
            <div className="mt-2 font-extrabold text-ink">{p.name}</div>
            <div className="text-xs text-gray-500">{p.subtitle}</div>
          </div>
          <span className={cx('flex size-5 shrink-0 items-center justify-center rounded-full border-2', selected ? 'border-brand bg-brand text-white' : 'border-gray-300')}>
            {selected && <Check className="size-3" />}
          </span>
        </div>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase text-gray-400"><Term label="Preço parceiro" /></div>
            <div className="text-xl font-extrabold text-brand">{brl(p.partnerPrice)}</div>
          </div>
          <div className="text-right text-xs text-gray-400"><Term label="Balcão" /> {brl(p.listPrice)}</div>
        </div>
        {disabled && <div className="mt-2 text-xs font-semibold text-red-600">Limite insuficiente</div>}
      </button>
      <button type="button" onClick={() => setOpen((o) => !o)} className="mt-2 flex items-center gap-1 text-xs font-semibold text-gray-600">
        {p.exams.length} exames <ChevronDown className={cx('size-3.5 transition', open && 'rotate-180')} />
      </button>
      {open && <ul className="mt-2 grid grid-cols-1 gap-0.5 text-xs text-gray-600">{p.exams.map((e) => <li key={e}>· {e}</li>)}</ul>}
    </div>
  )
}

function Created({ v, partnerName, onNew }: { v: Voucher; partnerName: string; onNew: () => void }) {
  const [copied, setCopied] = useState(false)
  const url = voucherUrl(v.token)
  const msg = `Olá, ${v.patient.name.split(' ')[0]}! Seu voucher de exames no Laboratório Anácli está pronto (${v.packageName}, válido até ${fmtDate(v.expiresAt)}). Apresente este QR na recepção: ${url}`
  const [preview, setPreview] = useState(false)
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Alert tone="success">Voucher <b>{v.code}</b> emitido. Agora envie ao paciente.</Alert>
      <VoucherCard v={v} partnerName={partnerName} showPrice price={brl(v.price)} />
      <div className="grid gap-3 sm:grid-cols-3">
        {/* No protótipo mostramos a mensagem em vez de abrir o WhatsApp (os números são fictícios). */}
        <button onClick={() => setPreview(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95">
          <MessageCircle className="size-4" /> Enviar no WhatsApp
        </button>
        <Button variant="secondary" onClick={() => { navigator.clipboard?.writeText(url); setCopied(true) }}>
          <Copy className="size-4" /> {copied ? 'Link copiado' : 'Copiar link'}
        </Button>
        <Link to={`/v/${v.token}`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50">
          <ExternalLink className="size-4" /> Abrir como paciente
        </Link>
      </div>
      <div className="flex justify-center gap-3">
        <Button variant="ghost" onClick={onNew}>Emitir outro</Button>
        <Link to="/recepcao" className="inline-flex items-center rounded-xl px-4 py-2.5 text-sm font-semibold text-brand hover:bg-brand-soft">Ir para a recepção →</Link>
      </div>
      <Modal open={preview} onClose={() => setPreview(false)} title={`WhatsApp para ${v.patient.phone}`}>
        <div className="rounded-2xl bg-[#e5ddd5] p-4">
          <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-[#dcf8c6] p-3 text-sm text-gray-800 shadow-sm">{msg}</div>
        </div>
        <p className="mt-3 text-xs text-gray-500">
          No MVP, o botão abre o WhatsApp do parceiro já com essa mensagem. Na fase 3, o envio pode ser automático pela API oficial do WhatsApp.
        </p>
      </Modal>
    </div>
  )
}
