import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { StoreProvider } from './data/store'
import { Home } from './pages/Home'
import { InvoiceView } from './pages/InvoiceView'
import { AuditPage, Closing, FinanceLayout, FinanceOverview, InvoicesPage, PackagesPage, PartnersPage } from './pages/financeiro/Finance'
import { PatientVoucher } from './pages/paciente/PatientVoucher'
import { NewVoucher } from './pages/parceiro/NewVoucher'
import { PartnerDashboard } from './pages/parceiro/PartnerDashboard'
import { PartnerFinance } from './pages/parceiro/PartnerFinance'
import { PartnerLayout } from './pages/parceiro/PartnerLayout'
import { PartnerVoucherDetail, PartnerVouchers } from './pages/parceiro/PartnerVouchers'
import { Reception } from './pages/recepcao/Reception'
import { Telas } from './pages/Telas'

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route path="/v/:token" element={<PatientVoucher />} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="telas" element={<Telas />} />
            <Route path="parceiro" element={<PartnerLayout />}>
              <Route index element={<PartnerDashboard />} />
              <Route path="novo" element={<NewVoucher />} />
              <Route path="vouchers" element={<PartnerVouchers />} />
              <Route path="vouchers/:id" element={<PartnerVoucherDetail />} />
              <Route path="financeiro" element={<PartnerFinance />} />
            </Route>
            <Route path="recepcao" element={<Reception />} />
            <Route path="financeiro" element={<FinanceLayout />}>
              <Route index element={<FinanceOverview />} />
              <Route path="fechamento" element={<Closing />} />
              <Route path="faturas" element={<InvoicesPage />} />
              <Route path="parceiros" element={<PartnersPage />} />
              <Route path="pacotes" element={<PackagesPage />} />
              <Route path="auditoria" element={<AuditPage />} />
            </Route>
            <Route path="fatura/:id" element={<InvoiceView />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </StoreProvider>
  )
}
