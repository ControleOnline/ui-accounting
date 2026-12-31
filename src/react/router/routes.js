import PurchaseInvoicesPage from '@controleonline/ui-accounting/src/react/pages/PurchaseInvoicesPage';
import PurchaseInvoiceItemsPage from '@controleonline/ui-accounting/src/react/pages/PurchaseInvoiceItemsPage';
import { purchaseText } from '@controleonline/ui-accounting/src/react/domain/purchaseTexts';

const accountingRoutes = [
  {
    name: 'PurchaseInvoicesPage',
    component: PurchaseInvoicesPage,
    options: () => ({
      headerShown: true,
      headerBackVisible: true,
      title: purchaseText('invoicesTitle'),
      showCompanyFilter: true,
      companyFilterMode: 'icon',
    }),
  },
  {
    name: 'PurchaseInvoiceItemsPage',
    component: PurchaseInvoiceItemsPage,
    options: () => ({
      headerShown: true,
      headerBackVisible: true,
      title: purchaseText('itemsTitle'),
    }),
  },
];

export default accountingRoutes;
