import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Building2, Laptop, MousePointerClick, Smartphone, Stethoscope, UserRound, Wallet, type LucideIcon } from 'lucide-react'
import { Monitor, Phone, WhatsAppPhone } from '../components/Devices'
import { Card, Tag, cx } from '../components/ui'
import { useStore } from '../data/store'
import { fmtDate } from '../lib/format'

const SITE = 'connect.anacli.com.br'

type Screen = { label: string; caption: string; path: string; url?: string }

/**
 * Página inicial: o fluxo em 4 passos, um por profissional, cada um com a tela real dele
 * dentro de uma moldura de celular ou de computador.
 */
export function Home() {
  const { db, partnerId } = useStore()
  const partner = db.partners.find((p) => p.id === partnerId) ?? db.partners[0]
  const mine = db.vouchers.filter((v) => v.partnerId === partner.id)
  const followUp = mine.find((v) => v.attendedAt) ?? mine[0]
  const open = db.vouchers.find((v) => v.status === 'emitido')
  const openPartner = open && db.partners.find((p) => p.id === open.partnerId)
  const used = db.vouchers.find((v) => ['atendido', 'atendido_parcial', 'faturado'].includes(v.status))
  const invoice = db.invoices[0]

  const partnerScreens: Screen[] = [
    { label: 'Emitir', caption: 'Escolhe o pacote de exames do paciente. Aparece o valor que o Anácli vai cobrar dela.', path: '/parceiro/novo?exemplo=1' },
    { label: 'Painel', caption: 'Resumo do mês: vouchers em aberto, atendidos, quanto vai ser faturado e o limite disponível.', path: '/parceiro' },
    ...(followUp ? [{ label: 'Acompanhar', caption: 'Mostra se o paciente já foi ao laboratório e quais exames fez.', path: `/parceiro/vouchers/${followUp.id}` }] : []),
    { label: 'Faturas', caption: 'As faturas mensais que o Anácli envia, só com o que foi atendido.', path: '/parceiro/financeiro' },
  ]
  const receptionScreens: Screen[] = [
    ...(open ? [{ label: 'Voucher válido', caption: 'Leu o QR: o voucher está válido. A recepcionista confere o documento e inicia o atendimento.', path: `/recepcao?codigo=${open.code}`, url: `${SITE}/recepcao` }] : []),
    ...(used ? [{ label: 'Voucher já usado', caption: 'O mesmo voucher apresentado de novo: aparece bloqueado em vermelho, com a OS em que já foi usado.', path: `/recepcao?codigo=${used.code}`, url: `${SITE}/recepcao` }] : []),
  ]
  const financeScreens: Screen[] = [
    { label: 'Fechamento do mês', caption: 'Junta os vouchers atendidos de cada parceiro. Expirados e cancelados aparecem com R$ 0.', path: '/financeiro/fechamento', url: `${SITE}/financeiro/fechamento` },
    ...(invoice ? [{ label: 'Fatura', caption: 'A fatura que vai para o parceiro: voucher, OS do Smart, situação e valor. Sai em PDF ou planilha.', path: `/fatura/${invoice.id}`, url: `${SITE}/fatura/${invoice.number}` }] : []),
    { label: 'Visão geral', caption: 'Quantos vouchers foram emitidos e atendidos no mês, e quanto falta faturar.', path: '/financeiro', url: `${SITE}/financeiro` },
    { label: 'Parceiros', caption: 'Limite de crédito de cada parceiro e quanto ele já tem comprometido.', path: '/financeiro/parceiros', url: `${SITE}/financeiro/parceiros` },
  ]

  return (
    <div className="space-y-16">
      <section className="text-center">
        <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">
          Anácli <span className="text-brand">Connect</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-gray-600">
          A nutricionista vende os exames no consultório e gera um <b className="text-ink">voucher digital</b>. O paciente faz os exames no Anácli.
          No fim do mês, o Anácli cobra da nutricionista <b className="text-ink">só o que foi atendido</b>.
        </p>

        <ol className="mx-auto mt-10 grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FlowCard n={1} target="passo-1" icon={Stethoscope} who="Nutricionista" what="emite o voucher" device="celular" />
          <FlowCard n={2} target="passo-2" icon={UserRound} who="Paciente" what="recebe no WhatsApp" device="celular" />
          <FlowCard n={3} target="passo-3" icon={Building2} who="Recepção" what="confere e atende" device="computador" />
          <FlowCard n={4} target="passo-4" icon={Wallet} who="Financeiro" what="fatura o mês" device="computador" last />
        </ol>

        <p className="mx-auto mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-gray-500">
          <MousePointerClick className="size-4 text-brand" /> As telas abaixo são o protótipo funcionando: clique numa tela para mexer nela.
        </p>
      </section>

      <Step
        n={1}
        icon={Stethoscope}
        who="Nutricionista ou clínica parceira"
        device="Celular"
        deviceIcon={Smartphone}
        intro="No fim da consulta, em vez de um pedido em papel, ela gera o voucher do paciente pelo celular."
        does={[
          'Cadastra o paciente e registra a autorização de uso dos dados (LGPD)',
          'Escolhe o pacote de exames',
          'Envia o link do voucher ao paciente pelo WhatsApp',
          'Acompanha se o paciente já fez os exames',
          'Recebe a fatura do mês com o que foi atendido',
        ]}
        open="/parceiro"
      >
        <PhoneTabs screens={partnerScreens} />
      </Step>

      <Step
        n={2}
        icon={UserRound}
        who="Paciente"
        device="Celular, sem app e sem login"
        deviceIcon={Smartphone}
        intro="Recebe uma mensagem com um link. O link abre o voucher com tudo o que ele precisa saber."
        does={['Recebe o link pelo WhatsApp', 'Vê o QR, os exames, o preparo (jejum) e o endereço', 'Mostra o QR na recepção do Anácli']}
        open={open ? `/v/${open.token}` : undefined}
      >
        {open && (
          <div className="flex flex-wrap justify-center gap-6">
            <figure>
              <WhatsAppPhone width={300} name={open.patient.name.split(' ')[0]} pkg={open.packageName} until={fmtDate(open.expiresAt)} partner={openPartner?.name ?? partner.name} />
              <Caption>Mensagem que chega no WhatsApp</Caption>
            </figure>
            <figure>
              <Phone width={300} path={`/v/${open.token}`} title="Voucher do paciente" />
              <Caption>Página do voucher</Caption>
            </figure>
          </div>
        )}
      </Step>

      <Step
        n={3}
        icon={Building2}
        who="Recepção do Anácli"
        device="Computador com leitor de QR"
        deviceIcon={Laptop}
        intro="O paciente chega com o QR. A recepcionista confere e liga o voucher à OS do Smart."
        does={[
          'Lê o QR ou digita o código do voucher',
          'Confere o documento do paciente',
          'Inicia o atendimento: o voucher fica reservado e ninguém mais usa',
          'Marca os exames feitos e digita o número da OS do Smart',
          'Se o voucher já foi usado, venceu ou foi cancelado, ele aparece bloqueado',
        ]}
        open="/recepcao"
        wide
      >
        <MonitorTabs screens={receptionScreens} />
      </Step>

      <Step
        n={4}
        icon={Wallet}
        who="Financeiro do Anácli"
        device="Computador"
        deviceIcon={Laptop}
        intro="No fim do mês, gera a fatura de cada parceiro só com os vouchers que foram atendidos."
        does={[
          'Fecha o mês e emite a fatura de cada parceiro, com vencimento no dia 10',
          'Dá baixa quando o parceiro paga',
          'Define o limite de crédito de cada parceiro',
          'Mantém os preços dos pacotes',
          'Consulta o histórico de tudo o que aconteceu',
        ]}
        open="/financeiro"
        wide
      >
        <MonitorTabs screens={financeScreens} />
      </Step>

      <Card>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold text-ink">
            A vida de um <span className="text-brand">voucher</span>
          </h2>
          <Tag tone="brand">Emitir não é faturar</Tag>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Status name="Emitido" text="A nutricionista gerou e o paciente ainda não foi." />
          <Status name="Em atendimento" text="O paciente está na recepção. O voucher fica reservado." />
          <Status name="Atendido" text="Fez os exames e entra na fatura do mês. Se fez só parte, fica como atendido parcial." tone="lime" />
          <Status name="Faturado" text="Já está numa fatura enviada ao parceiro." tone="lime" />
          <Status name="Expirado" text="Passou de 30 dias e o paciente não foi. Não é cobrado." tone="gray" />
          <Status name="Cancelado" text="A nutricionista cancelou antes do uso. Não é cobrado." tone="gray" />
        </div>
      </Card>
    </div>
  )
}

function FlowCard({ n, target, icon: Icon, who, what, device, last }: {
  n: number; target: string; icon: LucideIcon; who: string; what: string; device: string; last?: boolean
}) {
  return (
    <li className="relative">
      <button
        onClick={() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        className="flex h-full w-full items-center gap-3 rounded-3xl bg-white p-4 text-left shadow-[0_1px_2px_rgba(0,0,0,.05)] transition hover:-translate-y-0.5 hover:shadow-lg"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-white">
          <Icon className="size-6" />
        </span>
        <span>
          <span className="block text-[11px] font-bold uppercase tracking-wide text-lime-dark">Passo {n} · {device}</span>
          <span className="block font-extrabold text-ink">{who}</span>
          <span className="block text-sm text-gray-500">{what}</span>
        </span>
      </button>
      {!last && <ArrowRight className="absolute -right-3 top-1/2 z-10 hidden size-5 -translate-y-1/2 text-brand lg:block" />}
    </li>
  )
}

function Step({ n, icon: Icon, who, device, deviceIcon: DeviceIcon, intro, does, open, wide, children }: {
  n: number; icon: LucideIcon; who: string; device: string; deviceIcon: LucideIcon; intro: string; does: string[]; open?: string; wide?: boolean; children: ReactNode
}) {
  const text = (
    <div>
      <div className="flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-brand text-white">
          <Icon className="size-6" />
        </span>
        <div>
          <div className="text-xs font-bold uppercase tracking-wide text-lime-dark">Passo {n}</div>
          <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">{who}</h2>
        </div>
      </div>
      <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-lime-soft px-3 py-1.5 text-sm font-semibold text-lime-dark">
        <DeviceIcon className="size-4" /> {device}
      </span>
      <p className="mt-4 text-lg text-gray-700">{intro}</p>
      <ol className={cx('mt-4 grid gap-2', wide && 'sm:grid-cols-2')}>
        {does.map((t, i) => (
          <li key={t} className="flex gap-3 text-gray-600">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">{i + 1}</span>
            {t}
          </li>
        ))}
      </ol>
      {open && (
        <Link to={open} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">
          Abrir em tela cheia <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  )

  return (
    <section id={`passo-${n}`} className="scroll-mt-24 rounded-[2rem] bg-white/60 p-5 sm:p-8">
      {wide ? (
        <div className="space-y-8">
          {text}
          {children}
        </div>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_auto]">
          {text}
          {children}
        </div>
      )}
    </section>
  )
}

function Tabs({ screens, active, onChange }: { screens: Screen[]; active: number; onChange: (i: number) => void }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {screens.map((s, i) => (
        <button
          key={s.label}
          onClick={() => onChange(i)}
          className={cx(
            'rounded-full px-4 py-2 text-sm font-semibold transition',
            i === active ? 'bg-brand text-white shadow-[0_8px_20px_-10px_rgba(255,0,106,.7)]' : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:text-brand',
          )}
        >
          {s.label}
        </button>
      ))}
    </div>
  )
}

function PhoneTabs({ screens }: { screens: Screen[] }) {
  const [i, setI] = useState(0)
  const s = screens[i]
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col items-center gap-4 lg:w-[400px]">
      <Tabs screens={screens} active={i} onChange={setI} />
      <p className="min-h-10 text-center text-sm text-gray-500">{s.caption}</p>
      <Phone width={320} path={s.path} title={s.label} />
    </div>
  )
}

function MonitorTabs({ screens }: { screens: Screen[] }) {
  const [i, setI] = useState(0)
  const s = screens[i]
  if (!s) return null
  return (
    <div className="space-y-4">
      <Tabs screens={screens} active={i} onChange={setI} />
      <p className="text-center text-sm text-gray-500">{s.caption}</p>
      <Monitor path={s.path} title={s.label} url={s.url ?? SITE} />
    </div>
  )
}

function Caption({ children }: { children: ReactNode }) {
  return <figcaption className="mt-3 text-center text-sm font-semibold text-ink">{children}</figcaption>
}

function Status({ name, text, tone = 'brand' }: { name: string; text: string; tone?: 'brand' | 'lime' | 'gray' }) {
  const dot = { brand: 'bg-brand', lime: 'bg-lime', gray: 'bg-gray-300' }[tone]
  return (
    <div className="rounded-2xl bg-gray-50 p-4">
      <div className="flex items-center gap-2 font-bold text-ink">
        <span className={cx('size-2.5 rounded-full', dot)} /> {name}
      </div>
      <p className="mt-1 text-sm text-gray-500">{text}</p>
    </div>
  )
}
