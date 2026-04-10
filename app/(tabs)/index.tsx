import { IconSymbol } from '@/components/ui/icon-symbol';
import { Entry, getEntries, getParticipants, getPendingEntries, initDb, markAsSynced, Participant } from '@/src/services/db';
import { useLanguage } from '@/src/services/LanguageContext';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const GAS_URL = 'https://script.google.com/macros/s/AKfycbw9xeHtsN31eWnKlqArIcgJPXanl5m1AVJu3m1PFQH9N_IqhWxcBa6DKrlCk9BiKvSANQ/exec';

export default function DashboardScreen() {
  const router = useRouter();
  const { t, language, toggleLanguage } = useLanguage();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [totalIncome, setTotalIncome] = useState(0);
  const [sharedOutcome, setSharedOutcome] = useState(0);
  const [totalOutcomeAll, setTotalOutcomeAll] = useState(0);
  const [individualExpenses, setIndividualExpenses] = useState<Record<string, number>>({});
  const [internalTransfers, setInternalTransfers] = useState<Record<string, number>>({});
  const [isSyncing, setIsSyncing] = useState(false);

  const loadData = async () => {
    await initDb();
    const data = await getEntries();
    const parts = await getParticipants();
    setEntries(data);
    setParticipants(parts);
    calculateStats(data);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const calculateStats = (data: Entry[]) => {
    let income = 0;
    let sharedOut = 0;
    let totalOut = 0;
    let indOut: Record<string, number> = {};
    let intTrans: Record<string, number> = {};

    data.forEach(entry => {
      if (entry.type === 'Ingresos') {
        income += entry.amount;
      } else if (entry.type === 'Gastos') {
        totalOut += entry.amount;
        if (entry.split === 'Compartido') {
          sharedOut += entry.amount;
        } else {
          indOut[entry.split] = (indOut[entry.split] || 0) + entry.amount;
        }
      } else if (entry.type === 'Transferencia') {
        // Payer (A) pays Receiver (B). 
        // User requested: Subtract from A's payout, Add to B's payout.
        intTrans[entry.paidBy] = (intTrans[entry.paidBy] || 0) + entry.amount; // Positive to subtract
        intTrans[entry.split] = (intTrans[entry.split] || 0) - entry.amount; // Negative to add
      }
    });

    setTotalIncome(income);
    setSharedOutcome(sharedOut);
    setTotalOutcomeAll(totalOut);
    setIndividualExpenses(indOut);
    setInternalTransfers(intTrans);
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const pending = await getPendingEntries();
      if (pending.length === 0) {
        Alert.alert(t('syncToSheets'), t('noDataYet'));
        setIsSyncing(false);
        return;
      }

      if (!GAS_URL) {
        Alert.alert(t('error'), "Please configure a valid Google Apps Script Web App URL.");
        setIsSyncing(false);
        return;
      }

      // Backend URL configured.
      const response = await fetch(GAS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain', // GAS handles text/plain better without preflight CORS issues
        },
        body: JSON.stringify({
          entries: pending,
          participants: participants
        })
      });

      const rawText = await response.text();

      let result;
      try {
        result = JSON.parse(rawText);
      } catch (jsonError) {
        console.error("Raw HTML Response from Google:", rawText);
        Alert.alert(t('error'), "Google returned an HTML page instead of data. Did you set 'Who has access: Anyone' on Apps Script?");
        setIsSyncing(false);
        return;
      }

      if (result.success) {
        const ids = pending.map(p => p.id);
        await markAsSynced(ids);
        await loadData();
        Alert.alert(t('success'), `${pending.length} entries synced!`);
      } else {
        Alert.alert(t('error'), result.error || "Unknown error");
      }
    } catch (error) {
      console.error(error);
      Alert.alert(t('error'), "Network or server error.");
    } finally {
      setIsSyncing(false);
    }
  };

  // 1. Property shared expenses subtracted from Gross
  const netAmount = totalIncome - sharedOutcome;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{t('dashboardTitle')}</Text>
          <TouchableOpacity onPress={toggleLanguage} style={styles.langToggle}>
            <Text style={styles.langToggleText}>Lang: {language.toUpperCase()}</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.syncButton} onPress={handleSync} disabled={isSyncing}>
          <Text style={styles.syncButtonText}>{isSyncing ? t('syncing') : t('syncToSheets')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.cardsContainer}>
        <TouchableOpacity
          style={[styles.card, styles.balanceCard]}
          activeOpacity={0.8}
          onPress={() => router.push('/add')}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={styles.cardLabel}>{t('monthlyBalanceNet')}</Text>
            <IconSymbol name="chevron.right.circle.fill" size={20} color="rgba(255,255,255,0.7)" />
          </View>
          <Text style={styles.balanceAmount}>${netAmount.toFixed(2)}</Text>
        </TouchableOpacity>
        <View style={styles.rowCards}>
          <View style={[styles.card, styles.incomeCard]}>
            <Text style={styles.cardLabelDark}>{t('income')}</Text>
            <Text style={styles.incomeAmount}>+${totalIncome.toFixed(2)}</Text>
          </View>
          <View style={[styles.card, styles.outcomeCard]}>
            <Text style={styles.cardLabelDark}>{t('outcome')} (Total)</Text>
            <Text style={styles.outcomeAmount}>-${totalOutcomeAll.toFixed(2)}</Text>
          </View>
        </View>
      </View>

      {/* Waterfall Split Logic Box */}
      <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
        <View style={styles.oweCard}>
          <Text style={styles.oweTitle}>{t('waterfallSplit')}</Text>
          {participants.length === 0 && <Text style={{ color: '#94A3B8' }}>{t('noDataYet')}</Text>}
          {participants.filter(p => p.isStakeholder === 1).map((person) => {
            const baseShare = netAmount * (person.share / 100);
            const individualDeductions = individualExpenses[person.name] || 0;
            const internalAdj = internalTransfers[person.name] || 0;
            const finalCut = baseShare - individualDeductions - internalAdj;

            return (
              <View key={person.id} style={styles.splitRowWrapper}>
                <View style={styles.splitRow}>
                  <Text style={styles.oweText}>{person.name} ({person.share}%)</Text>
                  <Text style={[styles.oweText, { fontWeight: 'bold' }]}>
                    ${baseShare.toFixed(2)}
                  </Text>
                </View>
                {individualDeductions > 0 && (
                  <View style={styles.splitSubRow}>
                    <Text style={styles.oweSubText}>- {t('individual')}: ${individualDeductions.toFixed(2)}</Text>
                  </View>
                )}
                {internalAdj !== 0 && (
                  <View style={styles.splitSubRow}>
                    <Text style={[styles.oweSubText, { color: internalAdj > 0 ? '#EF4444' : '#10B981' }]}>
                      {internalAdj > 0 ? '-' : '+'} {t('internalAdj')}: ${Math.abs(internalAdj).toFixed(2)}
                    </Text>
                  </View>
                )}
                <View style={styles.splitSubRow}>
                  <Text style={styles.oweSubTextFinal}>Le corresponde: </Text>
                  <Text style={[styles.oweText, { fontWeight: '800', color: finalCut >= 0 ? '#10B981' : '#EF4444' }]}>
                    ${finalCut.toFixed(2)}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  header: { padding: 24, paddingTop: 60, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#F8FAFC' },
  langToggle: { marginTop: 4, backgroundColor: '#1E293B', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start' },
  langToggleText: { color: '#94A3B8', fontSize: 12, fontWeight: 'bold' },
  syncButton: { backgroundColor: '#10B981', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, marginTop: 4 },
  syncButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  cardsContainer: { paddingHorizontal: 20, gap: 16 },
  card: { padding: 24, borderRadius: 24, elevation: 8 },
  balanceCard: { backgroundColor: '#3B82F6' },
  cardLabel: { fontSize: 14, fontWeight: '600', color: '#E0E7FF', marginBottom: 8 },
  cardLabelDark: { fontSize: 14, fontWeight: '600', color: '#94A3B8', marginBottom: 8 },
  balanceAmount: { fontSize: 40, fontWeight: '800', color: '#FFFFFF' },
  rowCards: { flexDirection: 'row', gap: 16 },
  incomeCard: { flex: 1, backgroundColor: '#1E293B' },
  outcomeCard: { flex: 1, backgroundColor: '#1E293B' },
  incomeAmount: { fontSize: 24, fontWeight: '800', color: '#10B981' },
  outcomeAmount: { fontSize: 24, fontWeight: '800', color: '#EF4444' },
  oweCard: { backgroundColor: '#1E293B', padding: 16, borderRadius: 16 },
  oweTitle: { color: '#F8FAFC', fontWeight: '700', marginBottom: 12 },
  splitRowWrapper: { marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#334155', paddingBottom: 8 },
  splitRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  splitSubRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 2 },
  oweText: { color: '#94A3B8', fontSize: 14 },
  oweSubText: { color: '#EF4444', fontSize: 13, fontStyle: 'italic' },
  oweSubTextFinal: { color: '#F8FAFC', fontSize: 14, fontWeight: '700' }
});
