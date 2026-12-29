import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BadgeCheck, Ban, CircleCheck, CircleX, IdCard, ScanLine, Search } from 'lucide-react'
import { isEmbedded } from '../../components/Layout'
import { VoucherCard } from '../../components/VoucherCard'
import { Alert, Button, Card, Empty, PageHeader, StatusBadge, Tag, cx } from '../../components/ui'
import { billedAmountFor, blockReason, confirmAttendance, releaseAttendance, startAttendance } from '../../data/rules'
import { useStore } from '../../data/store'
import type { ItemStatus, Voucher } from '../../data/types'
import { brl, firstName, fmtDate, fmtDateTime, onlyDigits } from '../../lib/format'
import { Info, Term } from '../../components/Info'

const ACTOR = 'Recepção · Juliana'

export function Reception() {
  const { db } = useStore()
  const [params] = useSearchParams()
  const initial = db.vouchers.find((v) => v.code === params.get('codigo'))
  const [query, setQuery] = useState(initial?.code ?? '')
  const [selectedId, setSelectedId] = useState<string | null>(initial?.id ?? null)
  const [searched, setSearched] = useState(false)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const digits = onlyDigits(q)
    return db.vouchers.filter((v) =>
      v.code.toLowerCase().includes(q) ||
      q.includes(v.token) ||
      (digits.length >= 5 && (v.code.replace(/\D/g, '').endsWith(digits) || onlyDigits(v.patient.cpf) === digits)),
    )
  }, [db.vouchers, query])

  const selected = db.vouchers.find((v) => v.id === selectedId) ?? null
  const panelRef = useRef<HTMLDivElement>(null)
  // Em telas estreitas o painel fica abaixo da busca: rola até ele ao selecionar.
  useEffect(() => {
    if (selectedId && window.innerWidth < 1024) panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [selectedId])
  const scannable = db.vouchers.filter((v) => v.status === 'emitido' || v.status === 'em_atendimento').slice(0, 4)
  const usedExample = db.vouchers.find((v) => v.status === 'atendido' || v.status === 'faturado')

  const search = () => {
    setSearched(true)
    if (results.length === 1) setSelectedId(results[0].id)
    else setSelectedId(null)
  }

  return (
    <>
      <PageHeader eyebrow="Unidade Kalilândia" title="Recepção" highlight="Anácli" subtitle="Leia o QR ou digite o código. Confira o documento, reserve o voucher e vincule à OS do Smart."
        info="Tela do balcão do Anácli. A recepcionista lê o QR do paciente, confere o documento, marca os exames feitos e digita o número da OS do Smart. Um voucher usado não passa de novo." />
      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <div className="space-y-4">
          <Card>
            <label htmlFor="q" className="text-sm font-bold text-ink"><Term label="Código, CPF ou leitura do QR" /></label>
            <div className="mt-2 flex gap-2">
              <input id="q" autoFocus={!isEmbedded()} value={query} onChange={(e) => { setQuery(e.target.value); setSearched(false) }}
                onKeyDown={(e) => e.key === 'Enter' && search()} placeholder="AC-2026-00482"
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 font-mono text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15" />
              <Button onClick={search} aria-label="Buscar"><Search className="size-4" /></Button>
            </div>
            {searched && results.length === 0 && <p className="mt-2 text-sm text-red-600">Nenhum voucher encontrado.</p>}
            {searched && results.length > 1 && (
              <ul className="mt-3 divide-y divide-gray-100 rounded-xl ring-1 ring-gray-100">
                {results.map((v) => (
                  <li key={v.id}>
                    <button onClick={() => setSelectedId(v.id)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50">
                      <span><b className="font-mono">{v.code}</b> · {firstName(v.patient.name)}</span>
                      <StatusBadge status={v.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <div className="flex items-center gap-2 text-sm font-bold text-ink"><ScanLine className="size-4 text-brand" /> <Term label="Simular leitura do QR" /></div>
            <p className="mt-1 text-xs text-gray-500">No balcão, o leitor (ou a câmera) preenche o campo sozinho.</p>
            <div className="mt-3 space-y-2">
              {scannable.map((v) => (
                <button key={v.id} onClick={() => { setQuery(v.code); setSelectedId(v.id); setSearched(true) }}
                  className={cx('flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm ring-1 transition', selectedId === v.id ? 'bg-brand-soft ring-brand/30' : 'ring-gray-100 hover:bg-gray-50')}>
                  <span><b className="font-mono text-xs">{v.code}</b><br /><span className="text-xs text-gray-500">{firstName(v.patient.name)} · {v.packageName}</span></span>
                  <StatusBadge status={v.status} />
                </button>
              ))}
              {usedExample && (
                <button onClick={() => { setQuery(usedExample.code); setSelectedId(usedExample.id); setSearched(true) }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-600 ring-1 ring-red-100 hover:bg-red-50">
                  <Ban className="size-4" /> Testar QR já utilizado ({usedExample.code})
                </button>
              )}
            </div>
          </Card>
        </div>

        <div ref={panelRef} className="scroll-mt-24">{selected ? <Attend key={selected.id} v={selected} onDone={() => { setSelectedId(null); setQuery(''); setSearched(false) }} /> : (
          <Card className="flex min-h-[420px] flex-col items-center justify-center text-center">
            <span className="flex size-16 items-center justify-center rounded-3xl bg-brand-soft text-brand"><ScanLine className="size-8" /></span>
            <h2 className="mt-4 text-lg font-bold text-ink">Aguardando leitura</h2>
            <p className="mt-1 max-w-sm text-sm text-gray-500">Meta: validar um voucher em menos de 30 segundos. Busca por CPF ajuda quando o paciente perdeu o link.</p>
          </Card>
        )}</div>
      </div>
    </>
  )
}

function Attend({ v, onDone }: { v: Voucher; onDone: () => void }) {
  const { db, run } = useStore()
  const partner = db.partners.find((p) => p.id === v.partnerId)!
  const [docOk, setDocOk] = useState(false)
  const [statuses, setStatuses] = useState<ItemStatus[]>(v.items.map((i) => (i.status === 'pendente' ? 'realizado' : i.status)))
  const [os, setOs] = useState('')
  const [error, setError] = useState('')
  const [finished, setFinished] = useState<Voucher | null>(null)
  const block = blockReason(v)
  const done = statuses.filter((s) => s === 'realizado').length
  const preview = billedAmountFor(db, v, statuses)

  if (finished) {
    return (
      <Card className="text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-lime-soft text-lime-dark"><CircleCheck className="size-9" /></span>
        <h2 className="mt-4 text-xl font-extrabold text-ink">Atendimento confirmado</h2>
        <p className="mt-1 text-sm text-gray-500">
          {finished.code} vinculado à OS <b>{finished.osNumber}</b> · {done}/{finished.items.length} exames · {brl(finished.billedAmount ?? 0)} para a fatura do mês.
        </p>
        <p className="mt-1 text-xs text-gray-400">O voucher foi consumido e não pode ser usado de novo.</p>
        <Button className="mt-5" onClick={onDone}>Próximo paciente</Button>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {block && v.status !== 'em_atendimento' && (
        <div role="alert" className="flex items-center gap-3 rounded-2xl bg-red-600 p-4 text-white">
          <CircleX className="size-7 shrink-0" />
          <div>
            <div className="font-bold">Não atender por este voucher</div>
            <div className="text-sm text-white/90">{block}{v.attendedAt && ` Atendido em ${fmtDateTime(v.attendedAt)}.`}</div>
          </div>
        </div>
      )}
      {!block && v.status === 'emitido' && (
        <div className="flex items-center gap-3 rounded-2xl bg-lime p-4 text-white">
          <BadgeCheck className="size-7 shrink-0" />
          <div>
            <div className="font-bold">Voucher válido</div>
            <div className="text-sm text-white/90">Emitido por {partner.name} em {fmtDate(v.issuedAt)} · válido até {fmtDate(v.expiresAt)}</div>
          </div>
        </div>
      )}

      <VoucherCard v={v} partnerName={partner.name} />
      {error && <Alert onClose={() => setError('')}>{error}</Alert>}

      {v.status === 'emitido' && !block && (
        <Card>
          <h3 className="flex items-center gap-2 font-bold text-ink"><IdCard className="size-5 text-brand" /> <Term label="Conferência de identidade" /></h3>
          <label className="mt-3 flex items-start gap-3 rounded-2xl border border-gray-200 p-3.5 text-sm">
            <input type="checkbox" checked={docOk} onChange={(e) => setDocOk(e.target.checked)} className="mt-0.5 size-4 accent-[#ff006a]" />
            <span>Conferi documento com foto de <b>{v.patient.name}</b>, CPF <b>{v.patient.cpf}</b>.</span>
          </label>
          <div className="mt-4 flex justify-end">
            <Button disabled={!docOk} onClick={() => { const r = run((d) => startAttendance(d, v.id, ACTOR)); if (!r.ok) setError(r.error) }}>
              Iniciar atendimento
            </Button>
          </div>
          <p className="mt-2 text-right text-xs text-gray-400">Ao iniciar, o voucher fica reservado e não pode ser usado em outro balcão.</p>
        </Card>
      )}

      {v.status === 'em_atendimento' && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-ink"><Term label="Exames realizados" /></h3>
            <span className="inline-flex items-center"><Tag tone="amber">voucher reservado</Tag><Info label="Voucher reservado" text="Enquanto o atendimento está aberto, o voucher fica preso a este balcão: ninguém mais consegue usá-lo. Se o paciente desistir, clique em Liberar reserva." /></span>
          </div>
          <p className="mt-1 text-xs text-gray-500">Desmarque o que não foi feito hoje (ex.: falta de jejum, recoleta). Cobrança {db.settings.partialRule === 'proporcional' ? 'proporcional aos itens realizados' : 'integral'}: regra a definir em contrato.</p>
          <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {v.items.map((it, i) => (
              <li key={it.name}>
                <button onClick={() => setStatuses((s) => s.map((x, j) => (j === i ? (x === 'realizado' ? 'nao_realizado' : 'realizado') : x)))}
                  className={cx('flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm ring-1 transition',
                    statuses[i] === 'realizado' ? 'bg-lime-soft ring-lime/30' : 'bg-gray-50 text-gray-400 line-through ring-gray-100')}>
                  {statuses[i] === 'realizado' ? <CircleCheck className="size-4 shrink-0 text-lime-dark" /> : <CircleX className="size-4 shrink-0" />}
                  {it.name}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid gap-4 rounded-2xl bg-gray-50 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-gray-700"><Term label="Nº da OS no Smart" /></span>
              <input value={os} onChange={(e) => setOs(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="Ex.: 10912"
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 font-mono text-sm outline-none focus:border-brand" />
            </label>
            <div className="text-right text-sm">
              <div className="text-gray-500">{done}/{v.items.length} exames</div>
              <div className="text-lg font-extrabold text-ink">{brl(preview)}</div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-2">
            <Button variant="ghost" onClick={() => { const r = run((d) => releaseAttendance(d, v.id, ACTOR)); if (!r.ok) setError(r.error) }}>Liberar reserva</Button>
            <Button onClick={() => {
              const r = run((d) => confirmAttendance(d, v.id, ACTOR, os, statuses))
              if (r.ok) setFinished(r.value)
              else setError(r.error)
            }}>Confirmar e consumir voucher</Button>
          </div>
        </Card>
      )}

      {block && v.status !== 'em_atendimento' && <Empty>Oriente o paciente a falar com o parceiro ({partner.name} · {partner.phone}) ou siga o atendimento particular normal.</Empty>}
    </div>
  )
}
