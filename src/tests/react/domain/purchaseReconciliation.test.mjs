import assert from 'node:assert/strict';
import test from 'node:test';
import {
  confirmBody,
  formatMoney,
  idOf,
  invoiceDate,
  isLastOpenItem,
  suggestedProduct,
  progressOf,
  purchaseFilters,
} from '../../../react/domain/purchaseReconciliation.js';
import { purchaseText } from '../../../react/domain/purchaseTexts.js';

const item = (invoice, matchStatus) => ({ invoiceTax: `/invoice_taxes/${invoice}`, matchStatus });

test('ids come from IRIs, objects and numbers', () => {
  assert.equal(idOf('/people/12'), 12);
  assert.equal(idOf({ '@id': '/products/3' }), 3);
  assert.equal(idOf(5), 5);
  assert.equal(idOf(null), 0);
});

test('the list is filtered by the API', () => {
  assert.deepEqual(purchaseFilters(3), { client: '/people/3' });
  assert.deepEqual(purchaseFilters(3, { status: 'confirmed', supplierId: 9 }),
    { client: '/people/3', provider: '/people/9', reconciliationStatus: 'confirmed' });
  assert.deepEqual(purchaseFilters(3, { status: 'pending' }), { client: '/people/3', matchStatus: 'pending' });
  assert.deepEqual(progressOf({ reconciliation: { total: 2, confirmed: 1, status: 'partial' } }),
    { total: 2, confirmed: 1, open: 1, status: 'partial' });
  assert.equal(progressOf(null).status, 'pending');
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

test('a supply item is reconciled without a product', () => {
  assert.deepEqual(confirmBody({ supply: true, received: true }), { supply: true });
  const rows = [item(1, 'supply'), item(1, 'pending')];
  assert.equal(isLastOpenItem(rows, rows[1]), true);
  assert.equal(isLastOpenItem(rows, rows[0]), false);
  assert.deepEqual(progressOf({ reconciliation: { total: 2, confirmed: 1, supply: 1, status: 'confirmed' } }),
    { total: 2, confirmed: 2, open: 0, status: 'confirmed' });
});

test('values and texts are readable without translation rows', () => {
  assert.equal(formatMoney('1234.5'), 'R$ 1.234,50');
  assert.equal(formatMoney(null), '—');
  assert.equal(invoiceDate({ issuedAt: '2026-12-01T23:30:00-03:00' }), '01/12/2026');
  assert.equal(purchaseText('progress', { confirmed: 1, total: 2 }), '1 de 2 itens conciliados');
});
