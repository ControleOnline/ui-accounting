// Texts come from translations (store `accounting`, type `purchases`); the pt-BR text below is used while the
// backend has no row for the key, so a raw key never reaches the screen.

export const PURCHASE_TEXTS = {
  invoicesTitle: 'NF-e de compra',
  itemsTitle: 'Itens da NF-e',
  statusAll: 'Todas',
  statusPending: 'Sem vínculo',
  statusSuggested: 'Com sugestão',
  statusConfirmed: 'Conciliadas',
  invoicePending: 'A conciliar',
  invoicePartial: 'Parcial',
  invoiceConfirmed: 'Conciliada',
  itemPending: 'Sem vínculo',
  itemSuggested: 'Sugestão',
  itemConfirmed: 'Conciliado',
  itemSupply: 'Insumo',
  markSupply: 'Marcar como insumo',
  supplyConfirm: 'Marcar "{name}" como insumo/despesa da empresa? Não vira produto nem entra no estoque.',
  supplyMarked: 'Item marcado como insumo',
  progress: '{confirmed} de {total} itens conciliados',
  invoiceNumber: 'NF-e {number}',
  unknownSupplier: 'Fornecedor não informado',
  onlySupplier: 'Só este fornecedor',
  clearSupplier: 'Fornecedor: {name} ✕',
  emptyInvoices: 'Nenhuma NF-e de compra neste filtro',
  noCompany: 'Selecione uma empresa',
  loadError: 'Não foi possível carregar',
  retry: 'Tentar de novo',
  previous: 'Anterior',
  next: 'Próxima',
  page: 'Página {page} de {pages}',
  code: 'Código {code}',
  ean: 'EAN {ean}',
  ncm: 'NCM {ncm}',
  quantity: '{quantity} {unit} × {price} = {total}',
  suggestion: 'Sugestão: {name}',
  sourceEan: 'código de barras',
  sourceName: 'nome parecido',
  linkedProduct: 'Produto: {name}',
  appliedCost: 'Preço de compra aplicado: {cost}',
  paidCost: 'Custo pago por unidade: {cost}',
  confirm: 'Confirmar',
  chooseOther: 'Escolher outro produto',
  changeProduct: 'Trocar produto',
  createProduct: 'Criar produto',
  createConfirm: 'Criar o produto "{name}" a partir deste item?',
  cancel: 'Cancelar',
  searchPlaceholder: 'Buscar produto pelo nome',
  search: 'Buscar',
  candidates: 'Candidatos',
  noProducts: 'Nenhum produto encontrado',
  received: 'Mercadoria recebida (dar entrada no estoque ao confirmar o último item)',
  confirmed: 'Item conciliado',
  orderCreated: 'Item conciliado. Pedido de compra #{order}',
  openOrder: 'Ver pedido de compra #{order}',
};

export const purchaseText = (key, vars = null) => {
  const translator = global.t;
  const translated = translator?.t('accounting', 'purchases', key);
  const stored = translator?.getMessageFromBuckets?.('accounting', 'purchases', key);
  const text = String((translator?.getMessageFromBuckets ? stored && translated : null) || PURCHASE_TEXTS[key] || key);
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) => String(vars[name] ?? match));
};
