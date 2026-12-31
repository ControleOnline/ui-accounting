import React, { useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useStore } from '@store';
import { Button, ListState, styles, usePurchasePalette } from '../components/purchases/PurchaseUi';
import {
  INVOICES_PAGE_SIZE,
  STATUS_FILTERS,
  filterInvoiceIds,
  formatMoney,
  groupByInvoice,
  idOf,
  invoiceDate,
  invoiceTotal,
  pageOf,
  summarizeItems,
  supplierName,
} from '../domain/purchaseReconciliation';
import { purchaseText as tt } from '../domain/purchaseTexts';
import { listCompanyItems, listInvoicesByIds } from '../services/purchaseReconciliationApi';

const capitalize = value => value.charAt(0).toUpperCase() + value.slice(1);

/** Purchase NF-e of the current company with their reconciliation status (ui-accounting#17). */
export default function PurchaseInvoicesPage() {
  const navigation = useNavigation();
  const palette = usePurchasePalette();
  useStore('translate');
  const { currentCompany } = useStore('people').getters;
  const companyId = idOf(currentCompany);

  const [status, setStatus] = useState('all');
  const [supplier, setSupplier] = useState(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ invoices: [], groups: {}, count: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(0);

  const load = useCallback(async () => {
    const current = ++request.current;
    if (!companyId) return;
    setLoading(true);
    setError('');
    try {
      const items = await listCompanyItems(companyId);
      const ids = filterInvoiceIds(items, { status, supplierId: supplier?.id });
      // Confirmations can empty the last page of a filter.
      const last = Math.max(1, Math.ceil(ids.length / INVOICES_PAGE_SIZE));
      if (page > last) { setPage(last); return; }
      const invoices = await listInvoicesByIds(pageOf(ids, page));
      if (current === request.current) setData({ invoices, groups: groupByInvoice(items), count: ids.length });
    } catch (failure) {
      if (current === request.current) setError(failure?.message || String(failure));
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, [companyId, status, supplier?.id, page]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const pages = Math.max(1, Math.ceil(data.count / INVOICES_PAGE_SIZE));
  const muted = { color: palette.textSecondary };

  const renderInvoice = ({ item: invoice }) => {
    const summary = summarizeItems(data.groups[idOf(invoice)] || []);
    const name = supplierName(invoice) || tt('unknownSupplier');
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('PurchaseInvoiceItemsPage', { invoiceId: idOf(invoice) })}
        style={[styles.card, { borderColor: palette.border, backgroundColor: palette.surface }]}
      >
        <View style={[styles.row, styles.between]}>
          <Text style={[styles.title, { color: palette.text }]}>{name}</Text>
          <Text style={[styles.title, { color: palette.text }]}>{formatMoney(invoiceTotal(invoice))}</Text>
        </View>
        <Text style={muted}>{[tt('invoiceNumber', { number: invoice.invoiceNumber }), invoiceDate(invoice)].filter(Boolean).join(' · ')}</Text>
        <Text style={{ color: summary.status === 'confirmed' ? palette.success : palette.warning }}>
          {`${tt(`invoice${capitalize(summary.status)}`)} · ${tt('progress', summary)}`}
        </Text>
        {!supplier && idOf(invoice.provider) > 0 && (
          <View style={styles.row}>
            <Button label={tt('onlySupplier')} palette={palette} onPress={() => { setSupplier({ id: idOf(invoice.provider), name }); setPage(1); }} />
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: palette.background }]} edges={['bottom']}>
      <View style={[styles.content, styles.row]}>
        {STATUS_FILTERS.map(value => (
          <Button key={value} label={tt(`status${capitalize(value)}`)} primary={status === value} palette={palette}
            onPress={() => { setStatus(value); setPage(1); }} />
        ))}
        {!!supplier && <Button label={tt('clearSupplier', { name: supplier.name })} palette={palette} onPress={() => { setSupplier(null); setPage(1); }} />}
      </View>
      {!companyId ? <Text style={[styles.state, muted]}>{tt('noCompany')}</Text> : (
        <FlatList
          data={loading || error ? [] : data.invoices}
          keyExtractor={invoice => String(idOf(invoice))}
          renderItem={renderInvoice}
          contentContainerStyle={styles.content}
          ListEmptyComponent={<ListState loading={loading} error={error} empty={tt('emptyInvoices')} onRetry={load} palette={palette} />}
          ListFooterComponent={pages > 1 ? (
            <View style={[styles.row, styles.between]}>
              <Button label={tt('previous')} disabled={page <= 1} palette={palette} onPress={() => setPage(page - 1)} />
              <Text style={muted}>{tt('page', { page, pages })}</Text>
              <Button label={tt('next')} disabled={page >= pages} palette={palette} onPress={() => setPage(page + 1)} />
            </View>
          ) : null}
        />
      )}
    </SafeAreaView>
  );
}
