import { Outlet } from 'react-router-dom'
import { UserRound } from 'lucide-react'
import { SubNav, isEmbedded } from '../../components/Layout'
import { Tag } from '../../components/ui'
import { useStore } from '../../data/store'

export function usePartner() {
  const { db, partnerId } = useStore()
  return db.partners.find((p) => p.id === partnerId) ?? db.partners[0]
}

export function PartnerLayout() {
  const { db, setPartnerId } = useStore()
  const partner = usePartner()
  return (
    <div className="mx-auto max-w-4xl">
      <div className={`no-print mb-4 flex-wrap items-center gap-3 rounded-2xl bg-white/60 px-4 py-2.5 text-sm ${isEmbedded() ? 'hidden' : 'flex'}`}>
        <UserRound className="size-4 text-gray-400" />
        <span className="text-gray-500">Logado como</span>
        <select
          value={partner.id}
          onChange={(e) => setPartnerId(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-2 py-1 font-semibold text-ink"
          aria-label="Escolher parceiro"
        >
          {db.partners.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <Tag tone={partner.billingMode === 'prepago' ? 'lime' : 'brand'}>{partner.billingMode === 'prepago' ? 'Pré-pago' : 'Pós-pago'}</Tag>
        <span className="ml-auto hidden text-xs text-gray-400 sm:inline">No sistema real, cada parceiro tem o próprio login.</span>
      </div>
      <SubNav
        items={[
          { to: '/parceiro', label: 'Painel', end: true },
          { to: '/parceiro/novo', label: 'Novo voucher' },
          { to: '/parceiro/vouchers', label: 'Vouchers' },
          { to: '/parceiro/financeiro', label: partner.billingMode === 'prepago' ? 'Créditos' : 'Faturas' },
        ]}
      />
      <Outlet />
    </div>
  )
}
