import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = path => fs.readFileSync(new URL(`../../../react/${path}`, import.meta.url), 'utf8');

test('both purchase screens are registered routes', () => {
  const routes = read('router/routes.js');
  assert.match(routes, /name: 'PurchaseInvoicesPage'/);
  assert.match(routes, /name: 'PurchaseInvoiceItemsPage'/);
});

test('the screens use the reconciliation endpoints of api-platform-accounting', () => {
  const service = read('services/purchaseReconciliationApi.js');
  assert.match(service, /'\/invoice_tax_items'/);
  assert.match(service, /'\/invoice_taxes\/purchases'/);
  assert.match(service, /\/invoice_tax_items\/\$\{itemId\}\/candidates/);
  assert.match(service, /\/invoice_tax_items\/\$\{itemId\}\/confirm/);
  const card = read('components/purchases/PurchaseItemCard.js');
  assert.match(card, /createProduct: true/);
});

test('every text key used by the screens has a default', () => {
  const texts = read('domain/purchaseTexts.js');
  const sources = ['pages/PurchaseInvoicesPage.js', 'pages/PurchaseInvoiceItemsPage.js', 'components/purchases/PurchaseItemCard.js', 'components/purchases/PurchaseUi.js', 'router/routes.js']
    .map(read).join('\n');
  for (const [, key] of sources.matchAll(/(?:tt|purchaseText)\('(\w+)'/g)) {
    assert.match(texts, new RegExp(`\\b${key}:`), key);
  }
});
