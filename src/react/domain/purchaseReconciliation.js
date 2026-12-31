// Purchase NF-e reconciliation (ui-accounting#17): pure rules, covered by node --test.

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

/** Query of GET /invoice_taxes/purchases. "confirmed" means every item of the NF-e; the others, any item. */
export const purchaseFilters = (companyId, { status = 'all', supplierId = 0 } = {}) => ({
  client: `/people/${companyId}`,
  ...(supplierId ? { provider: `/people/${supplierId}` } : {}),
  ...(status === 'confirmed' ? { reconciliationStatus: status } : {}),
  ...(status === 'pending' || status === 'suggested' ? { matchStatus: status } : {}),
});

/** Progress of a NF-e from the reconciliation counters sent by the API. */
export const progressOf = invoice => {
  const { total = 0, confirmed: linked = 0, supply = 0, status = 'pending' } = invoice?.reconciliation || {};
  // A supply needs no product: it counts as reconciled.
  const confirmed = linked + supply;
  return { total, confirmed, open: total - confirmed, status };
};

/** dd/mm/yyyy of the NF-e issue date, read from the text so the time zone does not move the day. */
export const invoiceDate = invoice => {
  const match = String(invoice?.issuedAt || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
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
export const confirmBody = ({ productId = 0, createProduct = false, received = false, supply = false }) => (supply
  ? { supply: true }
  : {
    ...(createProduct ? { createProduct: true } : { product: productId }),
    ...(received ? { received: true } : {}),
  });

/** Linked to a product or marked as a company supply: nothing left to reconcile. */
export const isResolved = item => item?.matchStatus === 'confirmed' || item?.matchStatus === 'supply';

/** "Received" closes the order (stock in) only when this confirmation is the last one of the NF-e. */
export const isLastOpenItem = (items, item) =>
  !isResolved(item) && items.filter(row => !isResolved(row)).length === 1;
