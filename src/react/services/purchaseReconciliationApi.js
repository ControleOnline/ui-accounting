import { api } from '@controleonline/ui-common/src/api';
import {
  PURCHASE_ORDER_APP,
  confirmBody,
  findPurchaseOrder,
  idOf,
  membersOf,
  totalOf,
} from '../domain/purchaseReconciliation';

const fetchAll = async (uri, params) => {
  const rows = [];
  for (let page = 1; ; page += 1) {
    const response = await api.fetch(uri, { params: { ...params, page, itemsPerPage: 200 } });
    const members = membersOf(response);
    rows.push(...members);
    if (members.length === 0 || rows.length >= totalOf(response, rows.length)) return rows;
  }
};

export const listCompanyItems = companyId =>
  fetchAll('/invoice_tax_items', { company: `/people/${companyId}` });

export const listInvoiceItems = async invoiceId => {
  const rows = await fetchAll('/invoice_tax_items', { invoiceTax: `/invoice_taxes/${invoiceId}` });
  return rows.sort((a, b) => a.itemNumber - b.itemNumber);
};

export const listInvoicesByIds = async ids => {
  if (ids.length === 0) return [];
  const rows = membersOf(await api.fetch('/invoice_taxes', { params: { id: ids, itemsPerPage: ids.length } }));
  return ids.map(id => rows.find(row => idOf(row) === id)).filter(Boolean);
};

export const getInvoice = id => api.fetch(`/invoice_taxes/${id}`);

export const listProductsByIds = async ids => {
  if (ids.length === 0) return [];
  return membersOf(await api.fetch('/products', { params: { id: ids, itemsPerPage: ids.length } }));
};

export const searchProducts = async (companyId, text) =>
  membersOf(await api.fetch('/products', {
    params: { company: `/people/${companyId}`, product: text, active: 1, itemsPerPage: 20 },
  }));

export const listCandidates = async itemId =>
  (await api.fetch(`/invoice_tax_items/${itemId}/candidates`))?.candidates || [];

export const confirmItem = (itemId, choice) =>
  api.fetch(`/invoice_tax_items/${itemId}/confirm`, { method: 'POST', body: confirmBody(choice) });

export const getPurchaseOrder = async (companyId, invoice) => {
  const orders = await fetchAll('/orders', {
    client: `/people/${companyId}`,
    provider: `/people/${idOf(invoice.provider)}`,
    orderType: 'purchase',
    app: PURCHASE_ORDER_APP,
  });
  return findPurchaseOrder(orders, invoice);
};
