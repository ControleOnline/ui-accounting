// Purchase NF-e reconciliation (ui-accounting#17): pure rules, covered by node --test.

export const PURCHASE_ORDER_APP = 'PurchaseInvoice';
export const INVOICES_PAGE_SIZE = 20;
export const STATUS_FILTERS = ['all', 'pending', 'suggested', 'confirmed'];

/** Numeric id of an IRI ("/people/12"), an object ({id} / {"@id"}) or a number; 0 when unknown. */
export const idOf = value => {
  if (value && typeof value === 'object') return idOf(value.id || value['@id']);
  const match = String(value ?? '').match(/(\d+)\/?$/);
  return match ? Number(match[1]) : 0;
};

export const membersOf = response => {
  if (Array.isArray(response)) return response;
  return response?.member || response?.['hydra:member'] || [];
};

export const totalOf = (response, fallback) =>
  Number(response?.totalItems ?? response?.['hydra:totalItems'] ?? fallback) || 0;

/** pending: nothing confirmed; partial: some; confirmed: every item has its product. */
export const summarizeItems = items => {
  const total = items.length;
  const confirmed = items.filter(item => item.matchStatus === 'confirmed').length;
  const status = total > 0 && confirmed === total ? 'confirmed' : confirmed > 0 ? 'partial' : 'pending';
  return { total, confirmed, open: total - confirmed, status };
};

export const groupByInvoice = items => items.reduce((groups, item) => {
  const id = idOf(item.invoiceTax);
  if (id) (groups[id] = groups[id] || []).push(item);
  return groups;
}, {});

/** Invoice ids holding an item that passes the filters, newest first (the API has no order filter). */
export const filterInvoiceIds = (items, { status = 'all', supplierId = 0 } = {}) =>
  Object.entries(groupByInvoice(items))
    .filter(([, rows]) => status === 'all' || rows.some(row => row.matchStatus === status))
    .filter(([, rows]) => !supplierId || rows.some(row => idOf(row.supplier) === supplierId))
    .map(([id]) => Number(id))
    .sort((a, b) => b - a);

export const pageOf = (ids, page, size = INVOICES_PAGE_SIZE) => ids.slice((page - 1) * size, page * size);

export const supplierName = invoice =>
  invoice?.provider?.alias || invoice?.provider?.name || '';

export const invoiceTotal = invoice => invoice?.invoiceTotal ?? invoice?.fiscalDocument?.total ?? null;

/** dd/mm/yyyy of the NF-e issue date, read from the text so the time zone does not move the day. */
export const invoiceDate = invoice => {
  const match = String(invoice?.fiscalDocument?.issuedAt || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
};

export const formatMoney = value => {
  if (value === null || value === undefined || value === '' || Number.isNaN(Number(value))) return '—';
  const [integer, decimals] = Math.abs(Number(value)).toFixed(2).split('.');
  return `${Number(value) < 0 ? '-' : ''}R$ ${integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${decimals}`;
};

export const formatQuantity = value => String(Number(value || 0)).replace('.', ',');

/** The match offered for one-click confirmation: the API sends the best candidate first (EAN, then name). */
export const suggestedProduct = item =>
  (item?.matchStatus === 'suggested' && item?.suggestions?.[0]) || null;

/** Body of POST /invoice_tax_items/{id}/confirm. */
export const confirmBody = ({ productId = 0, createProduct = false, received = false }) => ({
  ...(createProduct ? { createProduct: true } : { product: productId }),
  ...(received ? { received: true } : {}),
});

/** "Received" closes the order (stock in) only when this confirmation is the last one of the NF-e. */
export const isLastOpenItem = (items, item) =>
  item?.matchStatus !== 'confirmed' && items.filter(row => row.matchStatus !== 'confirmed').length === 1;

/** The purchase order of the NF-e among the supplier's orders (order_invoice_tax has no search filter). */
export const findPurchaseOrder = (orders, invoice) => orders.find(order => {
  let info = order?.otherInformations;
  if (typeof info === 'string') {
    try { info = JSON.parse(info); } catch { info = null; }
  }
  if (idOf(info?.purchase_invoice?.invoice_tax_id) === idOf(invoice)) return true;
  return !!invoice?.invoiceKey && String(order?.comments || '').includes(invoice.invoiceKey);
}) || null;
