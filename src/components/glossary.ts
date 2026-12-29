// Explicação em linguagem simples de cada termo que aparece nas telas.
// O ícone "i" (components/Info.tsx) procura aqui pelo texto do rótulo.

export const GLOSSARY: Record<string, string> = {
  // Voucher
  'Voucher': 'Código único (AC-ano-número) que o parceiro gera para o paciente. Vale uma vez só: depois de usado na recepção, não serve mais.',
  'Vouchers': 'Quantos vouchers atendidos entraram nesta fatura.',
  'Paciente': 'Quem vai fazer os exames. O nome completo e o CPF ficam guardados; na tela aparecem só o primeiro nome e o CPF mascarado.',
  'Pacote': 'Conjunto fechado de exames que o parceiro vende ao paciente, como o Check-up Performance. Não dá para montar exame avulso.',
  'Emissão': 'Data em que o parceiro gerou o voucher. Emitir não gera cobrança.',
  'Validade': 'Prazo para o paciente usar o voucher: 30 dias depois da emissão. Depois disso ele expira e não é cobrado.',
  'Valor': 'Quanto o Anácli vai cobrar do parceiro por este voucher. Se o paciente fez só parte dos exames, cobra a parte proporcional. Expirado ou cancelado é R$ 0.',
  'Situação': 'Em que etapa o voucher está: Emitido (paciente ainda não foi), Em atendimento (na recepção agora), Atendido, Atendido parcial (fez só parte dos exames), Faturado (já está numa fatura), Expirado ou Cancelado.',
  'Solicitação de exames': 'Opção de o voucher valer também como pedido de exames, com nome e CRN da nutricionista. Precisa ser validada com o laboratório antes do uso real.',
  'Solicitação com CRN': 'Se o voucher também vale como pedido de exames, com nome e CRN da nutricionista. Precisa ser validado com o laboratório antes do uso real.',
  'Preço parceiro': 'Quanto o Anácli cobra do parceiro por este pacote. O parceiro cobra do paciente o valor que quiser.',
  'Balcão': 'Preço do pacote para quem vai direto ao laboratório, sem voucher.',
  'Valor de tabela (cobrado do parceiro)': 'Preço que o Anácli cobra do parceiro. Fica fixo no voucher: se a tabela mudar depois, este voucher mantém o valor.',
  'Cobrança': 'Quando o parceiro paga: só no fechamento do mês, e só se o paciente for atendido.',
  'CPF': 'Documento do paciente. A recepção confere com um documento com foto antes de atender.',
  'Celular (WhatsApp)': 'Número para onde vai o link do voucher.',
  'Celular': 'Número para onde vai o link do voucher.',
  'Nome completo': 'Nome do paciente como no documento. A recepção confere na hora do atendimento.',

  // Parceiro e limite
  'Parceiro': 'Nutricionista ou clínica credenciada pelo Anácli para emitir vouchers.',
  'Contato': 'Telefone do parceiro.',
  'Em aberto': 'Vouchers que o paciente ainda não usou: emitidos e ainda não atendidos.',
  'Atendidos no mês': 'Vouchers que os pacientes usaram neste mês, ou seja, fizeram os exames no laboratório.',
  'Atendidos': 'Vouchers que os pacientes usaram neste mês. A conversão é quantos dos emitidos no mês já foram usados.',
  'Atendidos (mês)': 'Vouchers deste parceiro que os pacientes usaram neste mês.',
  'Vouchers emitidos': 'Quantos vouchers os parceiros geraram neste mês. Emitir não gera cobrança.',
  'A faturar': 'Valor dos vouchers já atendidos que ainda não entraram em nenhuma fatura. Entra na próxima fatura do mês.',
  'A faturar (mês atual)': 'Valor dos vouchers já atendidos que ainda não entraram em nenhuma fatura. Entra na próxima fatura do mês.',
  'Limite': 'Valor máximo que o parceiro pode ter em aberto com o Anácli ao mesmo tempo. É definido pelo financeiro.',
  'Limite de crédito': 'Valor máximo que o parceiro pode ter em aberto com o Anácli ao mesmo tempo: vouchers não usados, atendidos ainda sem fatura e faturas não pagas. É definido pelo financeiro.',
  'Limite de crédito (R$)': 'Valor máximo que o parceiro pode ter em aberto com o Anácli ao mesmo tempo. Quando chega no limite, ele não consegue emitir voucher novo até pagar.',
  'Comprometido': 'Quanto do limite já está em uso: vouchers não usados, atendidos ainda sem fatura e faturas não pagas.',
  'Disponível': 'Quanto o parceiro ainda pode emitir: o limite de crédito menos o que já está comprometido.',
  'Limite disponível': 'Quanto o parceiro ainda pode emitir: o limite de crédito menos o que já está comprometido. Se tiver fatura vencida, a emissão fica bloqueada.',

  // Recepção
  'OS Smart': 'Número da ordem de serviço no Smart, o sistema do laboratório. A recepção digita ao atender, e isso liga o voucher ao atendimento real. Uma OS só pode estar em um voucher.',
  'Nº da OS no Smart': 'Número da ordem de serviço que a recepção abriu no Smart para este paciente. Liga o voucher ao atendimento real e impede usar a mesma OS em dois vouchers.',
  'Atendimento': 'Data em que o paciente foi atendido na recepção.',
  'Data': 'Data em que o paciente foi atendido na recepção.',
  'Itens': 'Quantos exames do pacote o paciente fez, do total. Ex.: 21/22 quer dizer que faltou um exame.',
  'Conferência de identidade': 'A recepcionista confere o documento com foto do paciente antes de atender, para evitar que outra pessoa use o voucher.',
  'Exames realizados': 'Marque o que foi feito hoje. Se algum exame não foi feito (falta de jejum, por exemplo), desmarque: o parceiro paga só a parte feita.',
  'Código, CPF ou leitura do QR': 'Aponte o leitor para o QR do paciente ou digite o código do voucher (AC-...) ou o CPF.',
  'Simular leitura do QR': 'Só existe no protótipo: faz de conta que o leitor leu o QR de um destes vouchers.',

  // Financeiro
  'Fatura': 'Cobrança mensal enviada ao parceiro, só com os vouchers atendidos no mês. Número no formato FAT-anomês-sequência.',
  'Competência': 'O mês a que a fatura se refere: o mês em que os pacientes foram atendidos.',
  'Vencimento': 'Data limite para o parceiro pagar: dia 10 do mês seguinte. Se vencer sem pagamento, o parceiro não consegue emitir vouchers novos.',
  'Total': 'Soma dos valores dos vouchers da fatura.',
  'Pagamento': 'Situação da fatura: aberta (ainda não paga), paga ou vencida (passou do vencimento sem pagamento).',
  'Faturas em aberto': 'Faturas já enviadas que ainda não foram pagas.',
  'Prévia da fatura': 'Como a fatura vai ficar. Entram os vouchers atendidos no mês. Os não usados, expirados e cancelados aparecem com R$ 0, só para conferência.',
  'Tabela': 'Preço que o Anácli cobra do parceiro (preço parceiro).',
  'Lista': 'Preço do pacote para quem vai direto ao laboratório, sem voucher.',
}

export const explain = (label: string) => GLOSSARY[label] ?? GLOSSARY[label.charAt(0).toUpperCase() + label.slice(1).toLowerCase()]
