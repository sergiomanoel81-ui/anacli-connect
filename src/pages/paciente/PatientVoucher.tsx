import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { ArrowLeft, CalendarClock, ChevronDown, Clock, MapPin, MessageCircle, ShieldCheck, Utensils } from 'lucide-react'
import { Logo, isEmbedded } from '../../components/Layout'
import { StatusBadge, Tag, cx } from '../../components/ui'
import { useStore } from '../../data/store'
import { fmtDate, voucherUrl } from '../../lib/format'


/** Página pública aberta pelo link do WhatsApp. Sem login e sem valores. */
export function PatientVoucher() {
  const { token } = useParams()
  const { db } = useStore()
  const [showExams, setShowExams] = useState(false)
  const [scheduleInfo, setScheduleInfo] = useState(false)
  const v = db.vouchers.find((x) => x.token === token)
  const partner = v && db.partners.find((p) => p.id === v.partnerId)
  const pkg = v && db.packages.find((p) => p.id === v.packageId)

  return (
    <div className="min-h-screen bg-page">
      {!isEmbedded() && <div className="bg-brand px-4 py-1.5 text-center text-[11px] text-white">Protótipo · simulação da página que o paciente recebe pelo WhatsApp</div>}
      <div className="mx-auto max-w-md px-4 pb-10 pt-4">
        <div className="mb-4 flex items-center justify-between">
          <Logo />
          {!isEmbedded() && <Link to="/" className="flex items-center gap-1 text-xs font-semibold text-gray-500"><ArrowLeft className="size-3.5" /> sair da simulação</Link>}
        </div>

        {!v || !partner ? (
          <div className="rounded-3xl bg-white p-8 text-center">
            <h1 className="text-lg font-bold text-ink">Voucher não encontrado</h1>
            <p className="mt-1 text-sm text-gray-500">Confira o link recebido ou fale com seu nutricionista.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-3xl bg-white p-6 text-center shadow-[0_10px_40px_-15px_rgba(0,0,0,.2)]">
              <p className="text-sm text-gray-500">Olá, <b className="text-ink">{v.patient.name.split(' ')[0]}</b>! Este é seu voucher de exames.</p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="font-mono text-lg font-extrabold text-ink">{v.code}</span>
                <StatusBadge status={v.status} />
              </div>
              <div className={cx('mx-auto mt-4 w-fit rounded-3xl p-4 ring-1 ring-gray-200', !['emitido', 'em_atendimento'].includes(v.status) && 'opacity-20 grayscale')}>
                <QRCodeSVG value={voucherUrl(v.token)} size={200} fgColor="#111827" level="M" />
              </div>
              {v.status === 'emitido' && <p className="mt-3 text-sm text-gray-600">Apresente este QR e um documento com foto na recepção.</p>}
              {['atendido', 'atendido_parcial', 'faturado'].includes(v.status) && <p className="mt-3 text-sm font-semibold text-lime-dark">Atendimento realizado em {fmtDate(v.attendedAt)}. Obrigado!</p>}
              {v.status === 'expirado' && <p className="mt-3 text-sm font-semibold text-gray-500">Este voucher expirou. Fale com seu nutricionista.</p>}
              {v.status === 'cancelado' && <p className="mt-3 text-sm font-semibold text-red-600">Este voucher foi cancelado.</p>}
              <div className="mt-4 grid grid-cols-2 gap-2 text-left text-xs">
                <div className="rounded-xl bg-gray-50 p-3"><div className="text-gray-400">Válido até</div><div className="font-bold text-ink">{fmtDate(v.expiresAt)}</div></div>
                <div className="rounded-xl bg-gray-50 p-3"><div className="text-gray-400">Encaminhado por</div><div className="font-bold text-ink">{partner.name}</div></div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-5">
              <Tag tone="lime">Check-up</Tag>
              <h2 className="mt-2 text-lg font-extrabold text-ink">{v.packageName}</h2>
              <button onClick={() => setShowExams((s) => !s)} className="mt-1 flex items-center gap-1 text-sm font-semibold text-brand">
                {v.items.length} exames incluídos <ChevronDown className={cx('size-4 transition', showExams && 'rotate-180')} />
              </button>
              {showExams && <ul className="mt-2 columns-1 text-sm text-gray-600 sm:columns-2">{v.items.map((i) => <li key={i.name}>· {i.name}</li>)}</ul>}
              {pkg && (
                <div className="mt-4 flex gap-3 rounded-2xl bg-amber-50 p-3.5 text-sm text-amber-900">
                  <Utensils className="mt-0.5 size-4 shrink-0" />
                  <div><b>Preparo:</b> {pkg.prep}</div>
                </div>
              )}
            </div>

            {v.asSolicitation && v.requester && (
              <div className="rounded-3xl border border-lime/40 bg-lime-soft p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-lime-dark">Solicitação de exames</span>
                  <Tag tone="amber">modelo a validar</Tag>
                </div>
                <div className="mt-2 font-bold text-ink">{v.requester.name}</div>
                <div className="text-sm text-gray-600">Nutricionista · {v.requester.crn}</div>
                <div className="mt-1 text-xs text-gray-500">Emitida em {fmtDate(v.issuedAt)} · {v.patient.name}</div>
              </div>
            )}

            <div className="rounded-3xl bg-white p-5 text-sm">
              <h2 className="font-bold text-ink">Onde fazer</h2>
              <div className="mt-3 space-y-2.5 text-gray-600">
                <div className="flex gap-2.5"><MapPin className="size-4 shrink-0 text-brand" /> Rua Aristides Novís, 288 – Kalilândia, Feira de Santana – BA</div>
                <div className="flex gap-2.5"><Clock className="size-4 shrink-0 text-brand" /> Seg a sex 6h30–18h · Sáb 7h–11h</div>
                <div className="flex gap-2.5"><CalendarClock className="size-4 shrink-0 text-brand" /> Coleta domiciliar sob agendamento</div>
              </div>
              {/* No protótipo não abrimos o WhatsApp real do laboratório, para não gerar mensagens de teste. */}
              <button onClick={() => setScheduleInfo(true)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-dark">
                <MessageCircle className="size-4" /> Agendar pelo WhatsApp
              </button>
              {scheduleInfo && (
                <p className="mt-2 rounded-xl bg-gray-50 p-3 text-xs text-gray-600">
                  No sistema real, abre o WhatsApp do Anácli com a mensagem: “Olá! Tenho o voucher {v.code} e quero agendar meus exames.”
                </p>
              )}
            </div>

            <p className="flex items-start gap-2 px-2 text-[11px] text-gray-400">
              <ShieldCheck className="size-3.5 shrink-0" /> Seus dados são usados só para o atendimento, conforme a LGPD. Os resultados ficam no portal de resultados do Anácli.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
