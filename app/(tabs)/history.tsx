import React, { useCallback, useState } from 'react';
import { StyleSheet, View, Text, FlatList, SafeAreaView, Alert, TouchableOpacity } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Entry, getEntries, initDb, deleteEntry, resetDatabase } from '@/src/services/db';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useLanguage } from '@/src/services/LanguageContext';

export default function HistoryScreen() {
  const { t } = useLanguage();
  const [entries, setEntries] = useState<Entry[]>([]);

  const loadData = async () => {
    await initDb();
    const data = await getEntries();
    setEntries(data);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleDelete = async (id: number) => {
    try {
      await deleteEntry(id);
      loadData();
    } catch (e) {
      console.error(e);
      Alert.alert(t('error'));
    }
  };

  const handleReset = () => {
    Alert.alert(
      t('areYouSure'),
      t('resetWarning'),
      [
        { text: t('cancel'), style: 'cancel' },
        { 
          text: t('deleteAll'), 
          style: 'destructive',
          onPress: async () => {
            try {
              await resetDatabase();
              setEntries([]);
              Alert.alert(t('success'), t('dataErased'));
            } catch (e) {
              console.error(e);
              Alert.alert(t('error'));
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('recentEntries')}</Text>
      </View>
      
      <View style={styles.listContainer}>
        <FlatList
          data={entries}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <View style={styles.transactionItem}>
              <View style={styles.txLeft}>
                <View style={[styles.txIcon, { backgroundColor: item.type === 'Ingresos' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)' }]}>
                  <IconSymbol name={item.type === 'Ingresos' ? 'house.fill' : 'paperplane.fill'} size={20} color={item.type === 'Ingresos' ? '#10B981' : '#EF4444'} />
                </View>
                <View>
                  <Text style={styles.txDesc}>{t(item.category.toLowerCase()) || item.category} - {item.description}</Text>
                  <Text style={styles.txDate}>{item.date} • {item.split}</Text>
                </View>
              </View>
              <View style={styles.txRight}>
                <Text style={[styles.txAmount, { color: item.type === 'Ingresos' ? '#10B981' : item.type === 'Transferencia' ? '#3B82F6' : '#EF4444' }]}>
                  {item.type === 'Ingresos' ? '+' : item.type === 'Transferencia' ? '±' : '-'}${item.amount.toFixed(2)}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }}>
                  <Text style={[styles.statusTag, { color: item.status === 'synced' ? '#10B981' : '#F59E0B', marginTop: 0 }]}>
                    {t(item.status)}
                  </Text>
                  <TouchableOpacity onPress={() => handleDelete(item.id)}>
                    <IconSymbol name="trash.fill" size={16} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>{t('noLocalEntries')}</Text>}
          showsVerticalScrollIndicator={false}
        />
        
        <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
          <IconSymbol name="trash.fill" size={20} color="#FFFFFF" />
          <Text style={styles.resetButtonText}>{t('resetData')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  header: { padding: 24, paddingTop: 60, paddingBottom: 16 },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#F8FAFC' },
  listContainer: { flex: 1, paddingHorizontal: 20 },
  transactionItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#1E293B' },
  txLeft: { flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1 },
  txIcon: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  txDesc: { fontSize: 16, fontWeight: '700', color: '#F8FAFC', marginBottom: 4 },
  txDate: { fontSize: 13, fontWeight: '500', color: '#94A3B8' },
  txRight: { alignItems: 'flex-end', marginLeft: 8 },
  txAmount: { fontSize: 18, fontWeight: '800' },
  statusTag: { fontSize: 12, fontWeight: '700' },
  emptyText: { textAlign: 'center', color: '#94A3B8', marginTop: 24, fontSize: 16 },
  resetButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#EF4444', padding: 16, borderRadius: 12, marginTop: 16, marginBottom: 24, gap: 8 },
  resetButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 }
});
