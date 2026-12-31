import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Button, styles } from './PurchaseUi';
import { formatMoney, formatQuantity, suggestedProduct } from '../../domain/purchaseReconciliation';
import { purchaseText as tt } from '../../domain/purchaseTexts';
import { listCandidates, searchProducts } from '../../services/purchaseReconciliationApi';

/** One NF-e item: suggested product, one-click confirm, another product or a new one. */
export default function PurchaseItemCard({ item, companyId, palette, busy, onConfirm }) {
  const [mode, setMode] = useState('');
  const [text, setText] = useState('');
  const [options, setOptions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const suggestion = suggestedProduct(item);
  const confirmed = item.matchStatus === 'confirmed';
  const supply = item.matchStatus === 'supply';
  const open = !confirmed && !supply;
  const muted = { color: palette.textSecondary };
  const statusKey = confirmed ? 'itemConfirmed' : supply ? 'itemSupply' : item.matchStatus === 'suggested' ? 'itemSuggested' : 'itemPending';

  const loadOptions = async loader => {
    setSearching(true);
    setError('');
    try {
      setOptions(await loader());
    } catch (failure) {
      setError(failure?.message || String(failure));
    } finally {
      setSearching(false);
    }
  };

  const openPicker = () => {
    setMode('pick');
    loadOptions(() => listCandidates(item.id));
  };

  const search = () => {
    if (!text.trim()) return;
    loadOptions(async () => (await searchProducts(companyId, text.trim()))
      .map(product => ({ id: product.id, name: product.product })));
  };

  return (
    <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.surface }]}>
      <View style={[styles.row, styles.between]}>
        <Text style={[styles.title, { color: palette.text, flexShrink: 1 }]}>{item.description}</Text>
        <Text style={{ color: open ? palette.warning : palette.success }}>{tt(statusKey)}</Text>
      </View>
      <Text style={muted}>
        {[tt('code', { code: item.supplierCode }), item.ean && tt('ean', { ean: item.ean }), item.ncm && tt('ncm', { ncm: item.ncm })].filter(Boolean).join(' · ')}
      </Text>
      <Text style={{ color: palette.text }}>
        {tt('quantity', { quantity: formatQuantity(item.quantity), unit: item.unit || '', price: formatMoney(item.unitPrice), total: formatMoney(item.total) })}
      </Text>
      <Text style={muted}>{tt(confirmed ? 'appliedCost' : 'paidCost', { cost: formatMoney(item.unitCost) })}</Text>

      {confirmed && !!item.productName && <Text style={{ color: palette.text }}>{tt('linkedProduct', { name: item.productName })}</Text>}
      {!!suggestion && (
        <Text style={{ color: palette.text }}>
          {`${tt('suggestion', { name: suggestion.name })} (${tt(suggestion.source === 'ean' ? 'sourceEan' : 'sourceName')})`}
        </Text>
      )}

      {!open && mode === '' && (
        <View style={styles.row}>
          <Button label={tt('changeProduct')} disabled={busy} palette={palette} onPress={openPicker} />
        </View>
      )}

      {open && mode === '' && (
        <View style={styles.row}>
          {!!suggestion && <Button label={tt('confirm')} primary disabled={busy} palette={palette} onPress={() => onConfirm(item, { productId: suggestion.id })} />}
          <Button label={tt('chooseOther')} disabled={busy} palette={palette} onPress={openPicker} />
          <Button label={tt('createProduct')} disabled={busy} palette={palette} onPress={() => setMode('create')} />
          <Button label={tt('markSupply')} disabled={busy} palette={palette} onPress={() => setMode('supply')} />
        </View>
      )}

      {open && mode === 'supply' && (
        <View style={styles.row}>
          <Text style={{ color: palette.text }}>{tt('supplyConfirm', { name: item.description })}</Text>
          <Button label={tt('markSupply')} primary disabled={busy} palette={palette} onPress={() => { setMode(''); onConfirm(item, { supply: true }); }} />
          <Button label={tt('cancel')} palette={palette} onPress={() => setMode('')} />
        </View>
      )}

      {open && mode === 'create' && (
        <View style={styles.row}>
          <Text style={{ color: palette.text }}>{tt('createConfirm', { name: item.description })}</Text>
          <Button label={tt('createProduct')} primary disabled={busy} palette={palette} onPress={() => onConfirm(item, { createProduct: true })} />
          <Button label={tt('cancel')} palette={palette} onPress={() => setMode('')} />
        </View>
      )}

      {mode === 'pick' && (
        <View style={{ gap: 6 }}>
          <View style={styles.row}>
            <TextInput value={text} onChangeText={setText} onSubmitEditing={search} placeholder={tt('searchPlaceholder')}
              placeholderTextColor={palette.textSecondary} accessibilityLabel={tt('searchPlaceholder')}
              style={[styles.input, { borderColor: palette.border, color: palette.text }]} />
            <Button label={tt('search')} palette={palette} onPress={search} />
            <Button label={tt('cancel')} palette={palette} onPress={() => setMode('')} />
          </View>
          {!!error && <Text style={{ color: palette.error }}>{error}</Text>}
          {!searching && !error && options.length === 0 && <Text style={muted}>{tt('noProducts')}</Text>}
          {!searching && options.map(option => (
            <View key={option.id} style={[styles.row, styles.between]}>
              <Text style={{ color: palette.text, flexShrink: 1 }}>{option.name}</Text>
              <Button label={tt('confirm')} disabled={busy} palette={palette} onPress={() => { setMode(''); onConfirm(item, { productId: option.id }); }} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
