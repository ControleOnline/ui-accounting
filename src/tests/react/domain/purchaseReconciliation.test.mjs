import assert from 'node:assert/strict';
import test from 'node:test';
import {
  confirmBody,
  filterInvoiceIds,
  findPurchaseOrder,
  formatMoney,
  idOf,
  invoiceDate,
  isLastOpenItem,
  suggestedProduct,
  summarizeItems,
} from '../../../react/domain/purchaseReconciliation.js';
import { purchaseText } from '../../../react/domain/purchaseTexts.js';

const item = (invoice, matchStatus, supplier = 7) => ({
  invoiceTax: `/invoice_taxes/${invoice}`, matchStatus, supplier: `/people/${supplier}`,
});

test('ids come from IRIs, objects and numbers', () => {
  assert.equal(idOf('/people/12'), 12);
  assert.equal(idOf({ '@id': '/products/3' }), 3);
  assert.equal(idOf(5), 5);
  assert.equal(idOf(null), 0);
});

test('invoices are filtered by item status and supplier, newest first', () => {
  const items = [item(1, 'confirmed'), item(2, 'pending', 9), item(3, 'suggested'), item(3, 'confirmed')];
  assert.deepEqual(filterInvoiceIds(items), [3, 2, 1]);
  assert.deepEqual(filterInvoiceIds(items, { status: 'confirmed' }), [3, 1]);
  assert.deepEqual(filterInvoiceIds(items, { supplierId: 9 }), [2]);
  assert.equal(summarizeItems(items.slice(2)).status, 'partial');
  assert.equal(summarizeItems([items[0]]).status, 'confirmed');
  assert.equal(summarizeItems([items[1]]).status, 'pending');
});

test('confirmation body and the last open item', () => {
  assert.deepEqual(confirmBody({ productId: 4 }), { product: 4 });
  assert.deepEqual(confirmBody({ createProduct: true, received: true }), { createProduct: true, received: true });
  const rows = [item(1, 'confirmed'), item(1, 'pending')];
  assert.equal(isLastOpenItem(rows, rows[1]), true);
  assert.equal(isLastOpenItem(rows, rows[0]), false);
  assert.equal(suggestedProduct({ matchStatus: 'suggested', suggestions: [{ id: 2 }] }).id, 2);
  assert.equal(suggestedProduct({ matchStatus: 'pending', suggestions: [] }), null);
});

test('the purchase order is found by invoice id or access key', () => {
  const invoice = { id: 8, invoiceKey: '351' };
  assert.equal(findPurchaseOrder([{ id: 1, otherInformations: { purchase_invoice: { invoice_tax_id: 8 } } }], invoice).id, 1);
  assert.equal(findPurchaseOrder([{ id: 2, comments: 'Compra pela NF-e 1 (chave 351).' }], invoice).id, 2);
  assert.equal(findPurchaseOrder([{ id: 3 }], invoice), null);
});

test('values and texts are readable without translation rows', () => {
  assert.equal(formatMoney('1234.5'), 'R$ 1.234,50');
  assert.equal(formatMoney(null), '—');
  assert.equal(invoiceDate({ fiscalDocument: { issuedAt: '2026-12-01T23:30:00-03:00' } }), '01/12/2026');
  assert.equal(purchaseText('progress', { confirmed: 1, total: 2 }), '1 de 2 itens conciliados');
});
