# Anácli Connect · protótipo

Protótipo navegável do **Anácli Connect**, um sistema de vouchers digitais que conecta nutricionistas e clínicas de nutrição ao Laboratório Anácli (Feira de Santana – BA).

O parceiro vende pacotes de exames ao paciente e emite um voucher. O paciente apresenta o voucher na recepção do Anácli, que valida, atende e vincula o voucher à OS do Smart. O laboratório cobra o parceiro só pelo que foi realmente atendido.

**Demo online:** https://sergiomanoel81-ui.github.io/anacli-connect/ (publicada pelo GitHub Pages a cada push na `main`).

> **Protótipo para validar o fluxo e as telas com o cliente.** Os dados são fictícios e ficam salvos no navegador (localStorage). Não há backend, login real, integração com o Smart nem envio de WhatsApp.

## Como rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera a pasta dist/ (site estático)
```

O botão **Reiniciar demo**, na barra superior, restaura os dados de exemplo.

## Roteiro de demonstração

1. **Parceiro › Novo voucher**: emita um voucher em 3 passos (paciente → pacote → revisão).
2. **Abrir como paciente**: veja a página que o paciente recebe pelo WhatsApp, com QR, exames, preparo e solicitação com CRN.
3. **Recepção**: use "Simular leitura do QR", confira o documento, inicie o atendimento, desmarque um exame não realizado e informe a OS.
4. Tente usar o mesmo voucher de novo. A recepção bloqueia.
5. **Financeiro › Fechamento**: gere a fatura do mês, que pode ser impressa em PDF ou exportada em CSV/Excel.
6. Troque o parceiro para **Carla Menezes Nutrição** (pré-paga) e veja o saldo sendo debitado e estornado.

## Decisões refletidas no protótipo

| Tema | Como está |
|---|---|
| Catálogo | Só **pacotes fechados**: os dois Check-up Fitness do site (composição real, preço de parceiro fictício) e dois pacotes fictícios |
| Cobrança | **Configurável por parceiro**. Pós-pago tem fatura mensal com limite de crédito e bloqueio se houver fatura vencida. Pré-pago tem créditos via Pix, debitados na emissão e estornados se o voucher não for usado |
| Solicitação | O voucher pode trazer "Solicitado por Nome · CRN", marcado como **a validar** (jurídico e ética) |
| Estados do voucher | emitido → em atendimento (reservado) → atendido / atendido parcial → faturado; também expirado e cancelado |
| Atendimento parcial | Status por exame. Cobrança **proporcional** aos itens realizados (parâmetro: proporcional ou integral) |
| Preço | Congelado no voucher. Mudar a tabela gera nova versão e não altera vouchers já emitidos |
| Antifraude | Voucher nominal com CPF conferido, código e QR com token opaco, reserva durante o atendimento, OS única por voucher |
| Auditoria | Cada mudança registra usuário, data, status anterior e novo, e justificativa |
| LGPD | Consentimento na emissão, CPF mascarado nas telas e fatura sem nome de paciente |
| Parâmetros | Validade de 30 dias e vencimento no dia 10 do mês seguinte |

## Estrutura

```
src/
  data/
    types.ts      modelo de dados (vira as tabelas do banco no MVP)
    rules.ts      regras de negócio puras: emissão, reserva, consumo, fatura, créditos
    seed.ts       dados fictícios de demonstração
    store.tsx     estado + persistência no navegador
  pages/
    parceiro/     painel, novo voucher, vouchers, faturas/créditos
    paciente/     página pública do voucher (link do WhatsApp)
    recepcao/     validação e vínculo à OS do Smart
    financeiro/   visão geral, fechamento, faturas, parceiros, pacotes, auditoria
    InvoiceView   fatura discriminada (imprimir/PDF e CSV)
  components/     layout, cartão do voucher, timeline, componentes de UI
```

Stack: Vite + React + TypeScript + Tailwind CSS. A identidade visual (magenta `#FF006A`, verde `#ACC125`, fonte Plus Jakarta Sans) foi extraída de anacli.com.br.

## Do protótipo ao MVP

- Trocar `store.tsx` por um backend (sugestão: Supabase/Postgres com controle de acesso por linha, ou API própria). As funções de `rules.ts` passam a rodar **no servidor**, que é quem valida o voucher.
- Login real por perfil (parceiro, recepção, financeiro) e por parceiro.
- Job agendado para expirar vouchers e marcar faturas vencidas.
- Envio pelo WhatsApp: botão "compartilhar" no MVP e API oficial na fase 3.
- Pix real (gateway) para os créditos pré-pagos.
- Integração com o Smart (fase 3), a avaliar com o fornecedor.

## Pendências de negócio (antes da operação)

Validação jurídica, fiscal e ética do modelo (margem do parceiro, nota fiscal, voucher como solicitação); regra de atendimento parcial, cancelamento e estorno; tabela comercial; identificação mínima do paciente; acesso ao Smart.
