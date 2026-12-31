import { api } from '@controleonline/ui-common/src/api';
import {
  INVOICES_PAGE_SIZE,
  confirmBody,
  membersOf,
  purchaseFilters,
  totalOf,
} from '../domain/purchaseReconciliation';

/** NF-e of the company with their reconciliation status, filtered and paged by the API. */
export const listPurchaseInvoices = async (companyId, { status, supplierId, page }) => {
  const response = await api.fetch('/invoice_taxes/purchases', {
    params: { ...purchaseFilters(companyId, { status, supplierId }), page, itemsPerPage: INVOICES_PAGE_SIZE },
  });
  const invoices = membersOf(response);
  return { invoices, count: totalOf(response, invoices.length) };
};

export const getPurchaseInvoice = async id =>
  membersOf(await api.fetch('/invoice_taxes/purchases', { params: { id } }))[0] || null;

export const listInvoiceItems = async invoiceId => {
  const rows = [];
  for (let page = 1; ; page += 1) {
    const response = await api.fetch('/invoice_tax_items', {
      params: { invoiceTax: `/invoice_taxes/${invoiceId}`, 'order[itemNumber]': 'asc', page, itemsPerPage: 200 },
    });
    const members = membersOf(response);
    rows.push(...members);
    if (members.length === 0 || rows.length >= totalOf(response, rows.length)) return rows;
  }
};

export const searchProducts = async (companyId, text) =>
  membersOf(await api.fetch('/products', {
    params: { company: `/people/${companyId}`, product: text, active: 1, itemsPerPage: 20 },
  }));

export const listCandidates = async itemId =>
  (await api.fetch(`/invoice_tax_items/${itemId}/candidates`))?.candidates || [];

export const confirmItem = (itemId, choice) =>
  api.fetch(`/invoice_tax_items/${itemId}/confirm`, { method: 'POST', body: confirmBody(choice) });

