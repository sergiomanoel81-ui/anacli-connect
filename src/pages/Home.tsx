import { Link } from 'react-router-dom'
import { ArrowRight, Building2, FileText, QrCode, ReceiptText, Smartphone, Stethoscope, Wallet, type LucideIcon } from 'lucide-react'
import { Card, Eyebrow, Tag } from '../components/ui'
import { useStore } from '../data/store'

const STEPS = [
  { icon: Stethoscope, who: 'Parceiro', title: 'Escolhe o pacote', text: 'O nutricionista seleciona um pacote fechado e cobra o paciente como preferir.' },
  { icon: FileText, who: 'Parceiro', title: 'Emite o voucher', text: 'Voucher nominal, com preço congelado e, opcionalmente, a solicitação com CRN.' },
  { icon: Smartphone, who: 'Paciente', title: 'Recebe no WhatsApp', text: 'Um link com QR, exames, preparo e endereço. Sem app e sem login.' },
  { icon: QrCode, who: 'Recepção', title: 'Valida e atende', text: 'Lê o QR, confere o documento, reserva o voucher e marca os exames feitos.' },
  { icon: Building2, who: 'Recepção', title: 'Vincula a OS', text: 'Informa a OS do Smart. O voucher é consumido e não pode ser usado de novo.' },
  { icon: ReceiptText, who: 'Financeiro', title: 'Fecha o mês', text: 'Fatura só o que foi atendido (pós-pago) ou debita do saldo (pré-pago).' },
]

export function Home() {
  const { db } = useStore()
  const demo = db.vouchers.find((v) => v.status === 'emitido')

  return (
    <div className="space-y-8">
      <section className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <Eyebrow>Projeto de parcerias laboratoriais</Eyebrow>
          <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">
            Anácli Connect
            <br />
            <span className="text-brand">vouchers digitais</span>
          </h1>
          <div className="mt-5 h-1 w-16 rounded-full bg-brand" />
          <p className="mt-5 max-w-xl text-lg text-gray-600">
            Conecta nutricionistas e clínicas ao laboratório. O parceiro vende os exames, o Anácli realiza a coleta e o voucher comprova a
            origem e o aceite para a cobrança.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/parceiro/novo" className="inline-flex items-center gap-2 rounded-2xl bg-brand px-5 py-3 font-semibold text-white shadow-[0_8px_20px_-8px_rgba(255,0,106,.6)] hover:bg-brand-dark">
              Emitir um voucher <ArrowRight className="size-4" />
            </Link>
            {demo && (
              <Link to={`/v/${demo.token}`} className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 font-semibold text-brand ring-1 ring-brand/30 hover:bg-brand-soft">
                Ver como paciente
              </Link>
            )}
            <Link to="/telas" className="inline-flex items-center gap-2 rounded-2xl bg-ink px-5 py-3 font-semibold text-white hover:bg-black">
              Ver telas de cada profissional
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <AreaCard to="/parceiro" icon={Stethoscope} title="Portal do parceiro" text="Celular · emite e acompanha" />
          <AreaCard to={demo ? `/v/${demo.token}` : '/'} icon={Smartphone} title="Página do paciente" text="Link do WhatsApp" />
          <AreaCard to="/recepcao" icon={Building2} title="Recepção Anácli" text="Valida em segundos" />
          <AreaCard to="/financeiro" icon={Wallet} title="Financeiro" text="Fechamento e gestão" />
        </div>
      </section>

      <Card>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold text-ink">
            Como <span className="text-brand">funciona</span>
          </h2>
          <Tag tone="brand">Emitir não é faturar</Tag>
        </div>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3 rounded-2xl bg-gray-50 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                <s.icon className="size-5" />
              </span>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-lime-dark">
                  {i + 1} · {s.who}
                </div>
                <div className="font-bold text-ink">{s.title}</div>
                <p className="mt-0.5 text-sm text-gray-500">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <Card className="bg-ink text-white">
        <h2 className="text-lg font-bold">Roteiro sugerido para a demonstração</h2>
        <ol className="mt-3 grid gap-2 text-sm text-white/80 sm:grid-cols-2">
          <li><b className="text-white">1.</b> Em <Link className="text-brand underline" to="/parceiro/novo">Parceiro › Novo voucher</Link>, emita um voucher para um paciente.</li>
          <li><b className="text-white">2.</b> Abra o link do paciente e veja o QR, o preparo e a solicitação.</li>
          <li><b className="text-white">3.</b> Em <Link className="text-brand underline" to="/recepcao">Recepção</Link>, busque o código, confira o documento e confirme com uma OS.</li>
          <li><b className="text-white">4.</b> Em <Link className="text-brand underline" to="/financeiro/fechamento">Financeiro › Fechamento</Link>, gere a fatura do mês.</li>
          <li><b className="text-white">5.</b> Tente usar o mesmo voucher de novo: a recepção bloqueia.</li>
          <li><b className="text-white">6.</b> Troque para a parceira pré-paga e veja o saldo sendo debitado e estornado.</li>
        </ol>
      </Card>
    </div>
  )
}

function AreaCard({ to, icon: Icon, title, text }: { to: string; icon: LucideIcon; title: string; text: string }) {
  return (
    <Link to={to} className="group rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.05)] transition hover:-translate-y-0.5 hover:shadow-lg">
      <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white">
        <Icon className="size-5" />
      </span>
      <div className="mt-4 font-bold text-ink">{title}</div>
      <div className="text-sm text-gray-500">{text}</div>
    </Link>
  )
}
