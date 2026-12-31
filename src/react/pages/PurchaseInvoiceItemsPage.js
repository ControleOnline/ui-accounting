import React, { useCallback, useRef, useState } from 'react';
import { FlatList, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useStore } from '@store';
import { Button, ListState, styles, usePurchasePalette } from '../components/purchases/PurchaseUi';
import PurchaseItemCard from '../components/purchases/PurchaseItemCard';
import {
  formatMoney,
  idOf,
  invoiceDate,
  isLastOpenItem,
  progressOf,
} from '../domain/purchaseReconciliation';
import { purchaseText as tt } from '../domain/purchaseTexts';
import {
  confirmItem,
  getPurchaseInvoice,
  listInvoiceItems,
} from '../services/purchaseReconciliationApi';

/** Items of one purchase NF-e and their reconciliation with ERP products (ui-accounting#17). */
export default function PurchaseInvoiceItemsPage() {
  const navigation = useNavigation();
  const invoiceId = idOf(useRoute().params?.invoiceId);
  const palette = usePurchasePalette();
  useStore('translate');
  const { currentCompany } = useStore('people').getters;
  const companyId = idOf(currentCompany);

  const [data, setData] = useState({ invoice: null, items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(null);
  const [received, setReceived] = useState(false);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [invoice, items] = await Promise.all([getPurchaseInvoice(invoiceId), listInvoiceItems(invoiceId)]);
      setData({ invoice, items });
    } catch (failure) {
      setError(failure?.message || String(failure));
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const confirm = async (item, choice) => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const result = await confirmItem(item.id, { ...choice, received: received && isLastOpenItem(data.items, item) });
      const order = idOf(result?.order);
      const done = choice.supply ? tt('supplyMarked') : order ? tt('orderCreated', { order }) : tt('confirmed');
      // The API confirms the item and tells when the barcode was left out (it belongs to another product).
      setMessage({ text: [done, result?.warning].filter(Boolean).join('. ') });
      await load(true);
    } catch (failure) {
      setMessage({ failed: true, text: failure?.message || String(failure) });
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const { invoice, items } = data;
  const orderId = idOf(invoice?.purchaseOrderId);
  const summary = progressOf(invoice);
  const muted = { color: palette.textSecondary };
  const ready = !loading && !error;

  const header = ready && invoice ? (
    <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.surface }]}>
      <Text style={[styles.title, { color: palette.text }]}>{invoice.supplierName || tt('unknownSupplier')}</Text>
      <Text style={muted}>
        {[tt('invoiceNumber', { number: invoice.invoiceNumber }), invoiceDate(invoice), formatMoney(invoice.invoiceTotal)].filter(Boolean).join(' · ')}
      </Text>
      <Text style={{ color: palette.text }}>{tt('progress', summary)}</Text>
      {summary.open > 0 && (
        <View style={styles.row}>
          <Switch value={received} onValueChange={setReceived} accessibilityLabel={tt('received')} />
          <Text style={{ color: palette.text, flexShrink: 1 }}>{tt('received')}</Text>
        </View>
      )}
      {orderId > 0 && (
        <View style={styles.row}>
          <Button label={tt('openOrder', { order: orderId })} palette={palette}
            onPress={() => navigation.navigate('OrderDetails', { id: orderId })} />
        </View>
      )}
    </View>
  ) : null;

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: palette.background }]} edges={['bottom']}>
      {!!message && (
        <Text accessibilityRole="alert" style={[styles.content, { color: message.failed ? palette.error : palette.success }]}>{message.text}</Text>
      )}
      <FlatList
        data={ready ? items : []}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={header}
        ListEmptyComponent={<ListState loading={loading} error={error} onRetry={() => load()} palette={palette} />}
        renderItem={({ item }) => (
          <PurchaseItemCard item={item} companyId={idOf(item.company) || companyId}
            palette={palette} busy={busy} onConfirm={confirm} />
        )}
      />
    </SafeAreaView>
  );
}
