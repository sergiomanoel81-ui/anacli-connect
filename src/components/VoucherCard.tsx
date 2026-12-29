import { QRCodeSVG } from 'qrcode.react'
import type { Voucher } from '../data/types'
import { firstName, fmtDate, maskCpf, voucherUrl } from '../lib/format'
import { StatusBadge, Tag, cx } from './ui'
import { Info, Term } from './Info'
import { explain as explainTerm } from './glossary'

/** O "cheque" do parceiro: o mesmo cartão aparece para parceiro, paciente e recepção. */
export function VoucherCard({ v, partnerName, showPrice, price, compact }: {
  v: Voucher; partnerName: string; showPrice?: boolean; price?: string; compact?: boolean
}) {
  const usable = v.status === 'emitido' || v.status === 'em_atendimento'
  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_40px_-15px_rgba(0,0,0,.25)] ring-1 ring-black/5">
      <div className="flex items-center justify-between bg-brand px-5 py-3 text-white">
        <span className="text-sm font-bold">Anácli Connect · Voucher de exames</span>
        <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">{partnerName}</span>
      </div>
      <div className={cx('grid gap-5 p-5', !compact && 'sm:grid-cols-[1fr_auto]')}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xl font-extrabold tracking-tight text-ink">{v.code}</span>
            <StatusBadge status={v.status} />
            <Info label="Situação" text={explainTerm('Situação')!} />
          </div>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-gray-400"><Term label="Paciente" /></dt>
            <dd className="font-semibold text-ink">{firstName(v.patient.name)} · <span className="font-normal text-gray-500">{maskCpf(v.patient.cpf)}</span></dd>
            <dt className="text-gray-400"><Term label="Pacote" /></dt>
            <dd className="font-semibold text-ink">{v.packageName} <span className="font-normal text-gray-500">({v.items.length} exames)</span></dd>
            <dt className="text-gray-400"><Term label="Emissão" /></dt>
            <dd>{fmtDate(v.issuedAt)}</dd>
            <dt className="text-gray-400"><Term label="Validade" /></dt>
            <dd>{fmtDate(v.expiresAt)}</dd>
            {showPrice && (
              <>
                <dt className="text-gray-400"><Term label="Valor" /></dt>
                <dd className="font-semibold">{price}</dd>
              </>
            )}
          </dl>
          {v.asSolicitation && v.requester && (
            <div className="mt-4 rounded-2xl border border-lime/40 bg-lime-soft p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wide text-lime-dark"><Term label="Solicitação de exames" /></span>
                <Tag tone="amber">a validar</Tag>
              </div>
              <div className="mt-1 font-semibold text-ink">{v.requester.name}</div>
              <div className="text-xs text-gray-600">Nutricionista · {v.requester.crn}</div>
            </div>
          )}
        </div>
        <div className={cx('flex flex-col items-center justify-center gap-2', compact && 'order-first')}>
          <div className={cx('rounded-2xl p-3 ring-1 ring-gray-200', !usable && 'opacity-25 grayscale')}>
            <QRCodeSVG value={voucherUrl(v.token)} size={compact ? 150 : 132} fgColor="#111827" level="M" />
          </div>
          <span className="text-[11px] text-gray-400">{usable ? 'Apresente na recepção' : 'QR inativo'}</span>
        </div>
      </div>
    </div>
  )
}
