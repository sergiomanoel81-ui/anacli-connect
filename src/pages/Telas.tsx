import type { ReactNode } from 'react'
import { Building2, Laptop, MousePointerClick, Smartphone, Stethoscope, UserRound, Wallet, type LucideIcon } from 'lucide-react'
import { Monitor, Phone } from '../components/Devices'
import { Eyebrow } from '../components/ui'
import { useStore } from '../data/store'
import { fmtDate } from '../lib/format'

const SITE = 'connect.anacli.com.br'

/** Vitrine: a tela de cada profissional, com o protótipo real dentro de molduras de aparelho. */
export function Telas() {
  const { db, partnerId } = useStore()
  const partner = db.partners.find((p) => p.id === partnerId) ?? db.partners[0]
  const mine = db.vouchers.filter((v) => v.partnerId === partner.id)
  const followUp = mine.find((v) => v.attendedAt) ?? mine[0]
  const open = db.vouchers.find((v) => v.status === 'emitido')
  const used = db.vouchers.find((v) => ['atendido', 'atendido_parcial', 'faturado'].includes(v.status))
  const invoice = db.invoices[0]
  const openPartner = open && db.partners.find((p) => p.id === open.partnerId)

  return (
    <div className="space-y-14">
      <header className="max-w-3xl">
        <Eyebrow>Anácli Connect · telas por profissional</Eyebrow>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
          Quem usa, <span className="text-brand">onde e como</span>
        </h1>
        <p className="mt-4 text-gray-600">
          Quatro pessoas, quatro telas. A nutricionista e o paciente usam o <b>celular</b>. A recepção e o financeiro usam o <b>computador</b>.
        </p>
        <p className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-gray-500">
          <MousePointerClick className="size-4 text-brand" /> As telas abaixo são o protótipo funcionando: clique em uma tela para usar e navegar dentro dela.
        </p>
      </header>

      <Persona
        n={1}
        icon={Stethoscope}
        who="Nutricionista ou clínica parceira"
        example={`${partner.responsible} · ${partner.name}`}
        device="Celular"
        deviceIcon={Smartphone}
        tasks={['Escolhe o pacote e emite o voucher no consultório', 'Envia o link ao paciente pelo WhatsApp', 'Acompanha quem já fez os exames', partner.billingMode === 'prepago' ? 'Compra créditos e vê o extrato' : 'Recebe a fatura do mês']}
      >
        <Shot n="1.1" title="Painel" text="Resumo do mês e vouchers recentes"><Phone path="/parceiro" title="Painel do parceiro" /></Shot>
        <Shot n="1.2" title="Novo voucher" text="Escolhe o pacote fechado"><Phone path="/parceiro/novo?exemplo=1" title="Novo voucher" /></Shot>
        {followUp && <Shot n="1.3" title="Acompanhamento" text="Status, exames feitos e histórico"><Phone path={`/parceiro/vouchers/${followUp.id}`} title="Detalhe do voucher" /></Shot>}
        <Shot n="1.4" title={partner.billingMode === 'prepago' ? 'Créditos' : 'Faturas'} text={partner.billingMode === 'prepago' ? 'Saldo e extrato' : 'Faturas mensais'}><Phone path="/parceiro/financeiro" title="Financeiro do parceiro" /></Shot>
      </Persona>

      <Persona
        n={2}
        icon={UserRound}
        who="Paciente"
        example={open ? open.patient.name : 'Paciente'}
        device="Celular, sem app e sem login"
        deviceIcon={Smartphone}
        tasks={['Recebe o voucher pelo WhatsApp', 'Vê os exames, o preparo e o endereço', 'Agenda e apresenta o QR na recepção']}
      >
        {open && (
          <>
            <Shot n="2.1" title="Mensagem no WhatsApp" text="Enviada pela nutricionista"><WhatsAppPhone name={open.patient.name.split(' ')[0]} pkg={open.packageName} until={fmtDate(open.expiresAt)} partner={openPartner?.name ?? partner.name} /></Shot>
            <Shot n="2.2" title="Voucher" text="QR, exames e preparo"><Phone path={`/v/${open.token}`} title="Voucher do paciente" /></Shot>
          </>
        )}
      </Persona>

      <Persona
        n={3}
        icon={Building2}
        who="Recepção do Anácli"
        example="Recepcionista no balcão"
        device="Computador com leitor de QR"
        deviceIcon={Laptop}
        tasks={['Lê o QR ou digita o código', 'Confere o documento e reserva o voucher', 'Marca os exames feitos e informa a OS do Smart', 'Vê o bloqueio se o voucher já foi usado, cancelado ou expirou']}
        wide
      >
        {open && <Shot n="3.1" title="Voucher válido" text="Conferência e início do atendimento" wide><Monitor path={`/recepcao?codigo=${open.code}`} title="Recepção: voucher válido" url={`${SITE}/recepcao`} /></Shot>}
        {used && <Shot n="3.2" title="Voucher já utilizado" text="Bloqueio contra uso duplicado" wide><Monitor path={`/recepcao?codigo=${used.code}`} title="Recepção: voucher bloqueado" url={`${SITE}/recepcao`} /></Shot>}
      </Persona>

      <Persona
        n={4}
        icon={Wallet}
        who="Financeiro e gestão"
        example="Equipe administrativa do Anácli"
        device="Computador"
        deviceIcon={Laptop}
        tasks={['Acompanha emissão, atendimento e conversão', 'Fecha o mês e emite a fatura de cada parceiro', 'Configura pré-pago ou pós-pago e o limite de cada parceiro', 'Mantém a tabela de pacotes e consulta a auditoria']}
        wide
      >
        <Shot n="4.1" title="Visão geral" text="Indicadores do mês" wide><Monitor path="/financeiro" title="Financeiro: visão geral" url={`${SITE}/financeiro`} /></Shot>
        <Shot n="4.2" title="Fechamento mensal" text="Só entra o que foi atendido" wide><Monitor path="/financeiro/fechamento" title="Financeiro: fechamento" url={`${SITE}/financeiro/fechamento`} /></Shot>
        {invoice && <Shot n="4.3" title="Fatura" text="PDF e Excel para o parceiro" wide><Monitor path={`/fatura/${invoice.id}`} title="Fatura" url={`${SITE}/fatura/${invoice.number}`} /></Shot>}
        <Shot n="4.4" title="Parceiros" text="Modo de cobrança e limites" wide><Monitor path="/financeiro/parceiros" title="Financeiro: parceiros" url={`${SITE}/financeiro/parceiros`} /></Shot>
      </Persona>
    </div>
  )
}

function Persona({ n, icon: Icon, who, example, device, deviceIcon: DeviceIcon, tasks, wide, children }: {
  n: number; icon: LucideIcon; who: string; example: string; device: string; deviceIcon: LucideIcon; tasks: string[]; wide?: boolean; children: ReactNode
}) {
  return (
    <section>
      <div className="mb-6 grid gap-4 rounded-3xl bg-white p-6 sm:grid-cols-[auto_1fr_auto] sm:items-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-brand text-white">
          <Icon className="size-7" />
        </span>
        <div>
          <div className="text-xs font-bold uppercase tracking-wide text-lime-dark">Profissional {n}</div>
          <h2 className="text-2xl font-extrabold text-ink">{who}</h2>
          <div className="text-sm text-gray-500">{example}</div>
        </div>
        <span className="inline-flex items-center gap-2 self-start rounded-xl bg-lime-soft px-3 py-2 text-sm font-semibold text-lime-dark sm:self-center">
          <DeviceIcon className="size-4" /> {device}
        </span>
        <ul className="grid gap-2 text-sm text-gray-600 sm:col-span-3 sm:grid-cols-2">
          {tasks.map((t) => (
            <li key={t} className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand" />
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div className={wide ? 'mx-auto grid max-w-5xl gap-12' : 'flex gap-6 overflow-x-auto pb-4 xl:justify-center'}>{children}</div>
    </section>
  )
}

function Shot({ n, title, text, wide, children }: { n: string; title: string; text: string; wide?: boolean; children: ReactNode }) {
  return (
    <figure className={wide ? 'min-w-0' : 'shrink-0'}>
      {children}
      <figcaption className="mt-4 text-center">
        <span className="mr-2 rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-bold text-white">{n}</span>
        <span className="font-bold text-ink">{title}</span>
        <div className="text-xs text-gray-500">{text}</div>
      </figcaption>
    </figure>
  )
}

function WhatsAppPhone({ name, pkg, until, partner }: { name: string; pkg: string; until: string; partner: string }) {
  return (
    <div className="w-[260px] shrink-0 rounded-[2.6rem] bg-ink p-2.5 shadow-[0_25px_50px_-20px_rgba(0,0,0,.5)]">
      <div className="relative flex h-[504px] flex-col overflow-hidden rounded-[2.1rem] bg-[#efeae2]">
        <div className="absolute left-1/2 top-1.5 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-ink" />
        <div className="flex items-center gap-2 bg-[#075e54] px-3 pb-2.5 pt-7 text-white">
          <span className="flex size-8 items-center justify-center rounded-full bg-white/20 text-xs font-bold">{partner.charAt(0)}</span>
          <div>
            <div className="text-sm font-semibold leading-tight">{partner}</div>
            <div className="text-[10px] text-white/70">online</div>
          </div>
        </div>
        <div className="flex-1 space-y-2 p-3 text-[12px]">
          <div className="max-w-[85%] rounded-lg rounded-tl-none bg-white p-2 shadow-sm">Oi! Como combinamos na consulta, já deixei seus exames encaminhados.</div>
          <div className="max-w-[90%] rounded-lg rounded-tl-none bg-white p-2 shadow-sm">
            Olá, {name}! Seu voucher de exames no Laboratório Anácli está pronto ({pkg}, válido até {until}). Apresente o QR na recepção:
            <div className="mt-1.5 overflow-hidden rounded-md bg-gray-50 ring-1 ring-gray-200">
              <div className="h-1.5 bg-brand" />
              <div className="p-2">
                <div className="font-bold text-ink">Anácli Connect · seu voucher</div>
                <div className="text-[10px] text-gray-500">connect.anacli.com.br</div>
              </div>
            </div>
            <div className="mt-1 text-right text-[9px] text-gray-400">09:41</div>
          </div>
          <div className="ml-auto max-w-[70%] rounded-lg rounded-tr-none bg-[#d9fdd3] p-2 shadow-sm">Recebi, obrigada! Vou amanhã cedo 🙏<div className="text-right text-[9px] text-gray-400">09:43</div></div>
        </div>
        <div className="m-2 rounded-full bg-white px-4 py-2 text-[11px] text-gray-400">Mensagem</div>
      </div>
    </div>
  )
}
