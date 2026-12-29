import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Building2, FlaskConical, Home, LayoutTemplate, Menu, RotateCcw, Stethoscope, Wallet, X } from 'lucide-react'
import { useStore } from '../data/store'
import { cx } from './ui'

export function Logo({ className }: { className?: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className={cx('flex items-center gap-2', className)}>
      {failed ? (
        <span className="text-xl font-extrabold text-brand">Anácli</span>
      ) : (
        // Logo oficial servido pelo próprio site do cliente.
        <img src="https://www.anacli.com.br/assets/logo.svg" alt="Anácli" className="h-9 w-auto" onError={() => setFailed(true)} />
      )}
      <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">Connect</span>
    </span>
  )
}

const MAIN = [
  { to: '/', label: 'Início', icon: Home, end: true },
  { to: '/telas', label: 'Telas', icon: LayoutTemplate },
  { to: '/parceiro', label: 'Parceiro', icon: Stethoscope },
  { to: '/recepcao', label: 'Recepção', icon: Building2 },
  { to: '/financeiro', label: 'Financeiro', icon: Wallet },
]

/** Dentro das molduras da página "Telas", o app aparece como cada profissional veria: sem menus da demo. */
export const isEmbedded = () => window.name === 'anacli-tela'

const ROLE_TITLE: Record<string, string> = {
  parceiro: 'Portal do parceiro',
  recepcao: 'Recepção',
  financeiro: 'Financeiro',
  fatura: 'Financeiro',
}

export function Layout() {
  const { reset } = useStore()
  const [open, setOpen] = useState(false)
  const loc = useLocation()

  if (isEmbedded()) {
    const area = loc.pathname.split('/')[1]
    return (
      <div className="min-h-screen">
        <header className="sticky top-0 z-40 px-2">
          <nav className="mx-auto flex max-w-6xl items-center justify-between rounded-b-[20px] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,.05)]">
            <Logo />
            <span className="rounded-xl bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand">{ROLE_TITLE[area] ?? 'Anácli'}</span>
          </nav>
        </header>
        <main key={area} className="mx-auto max-w-6xl px-4 py-5">
          <Outlet />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="no-print bg-brand text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5 text-xs">
          <span className="flex items-center gap-1.5">
            <FlaskConical className="size-3.5" /> Protótipo navegável · dados fictícios · sem integração com o Smart
          </span>
          <button
            onClick={() => {
              if (confirm('Restaurar os dados de demonstração? As alterações feitas serão perdidas.')) reset()
            }}
            className="flex items-center gap-1 rounded-md px-2 py-0.5 hover:bg-white/15"
          >
            <RotateCcw className="size-3.5" /> Reiniciar demo
          </button>
        </div>
      </div>

      <header className="no-print sticky top-0 z-40 px-2">
        <nav className="mx-auto flex max-w-6xl items-center justify-between rounded-b-[20px] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(0,0,0,.05)]">
          <NavLink to="/" onClick={() => setOpen(false)}>
            <Logo />
          </NavLink>
          <div className="hidden items-center gap-1 md:flex">
            {MAIN.map((m) => (
              <NavItem key={m.to} {...m} />
            ))}
          </div>
          <button className="rounded-lg p-2 md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </nav>
        {open && (
          <div className="mx-auto mt-2 max-w-6xl rounded-2xl bg-white p-2 shadow-lg md:hidden">
            {MAIN.map((m) => (
              <NavItem key={m.to} {...m} onClick={() => setOpen(false)} />
            ))}
          </div>
        )}
      </header>

      <main key={loc.pathname.split('/')[1]} className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="no-print mx-auto max-w-6xl px-4 pb-10 pt-4 text-center text-xs text-gray-400">
        Anácli Connect · protótipo para validação do fluxo de vouchers com parceiros · Laboratório Anácli, Feira de Santana – BA
      </footer>
    </div>
  )
}

function NavItem({ to, label, icon: Icon, end, onClick }: { to: string; label: string; icon: typeof Home; end?: boolean; onClick?: () => void }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cx(
          'flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition',
          isActive ? 'bg-brand text-white' : 'text-gray-700 hover:bg-gray-100',
        )
      }
    >
      <Icon className="size-4" /> {label}
    </NavLink>
  )
}

/** Sub-navegação de cada área (abas). */
export function SubNav({ items }: { items: { to: string; label: string; end?: boolean; badge?: ReactNode }[] }) {
  return (
    <div className="no-print mb-6 flex gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,.05)]">
      {items.map((i) => (
        <NavLink
          key={i.to}
          to={i.to}
          end={i.end}
          className={({ isActive }) =>
            cx(
              'flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition',
              isActive ? 'bg-brand-soft text-brand' : 'text-gray-600 hover:bg-gray-50',
            )
          }
        >
          {i.label}
          {i.badge}
        </NavLink>
      ))}
    </div>
  )
}
