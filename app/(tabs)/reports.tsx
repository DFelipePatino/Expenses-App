import { Entry, Participant, getEntries, getParticipants, getPendingEntries, initDb } from '@/src/services/db';
import { useLanguage } from '@/src/services/LanguageContext';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const GAS_URL = 'https://script.google.com/macros/s/AKfycbwVxe1kAV5LtmNjq5HITXevjxgmRkLHyjcsEi1hDfNdqxpHg6NbiFbY-taNgpjwl2d5AA/exec';

export default function SummaryScreen() {
  const { t, language } = useLanguage();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);


  const loadData = async () => {
    await initDb();
    const data = await getEntries();
    const parts = await getParticipants();
    setEntries(data);
    setParticipants(parts);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const { totalRent, totalShared, totalIndividual, individualDeductions, internalTransfers } = useMemo(() => {
    let tr = 0;
    let ts = 0;
    let ti = 0;
    let inv: Record<string, number> = {};
    let intTrans: Record<string, number> = {};

    entries.forEach(entry => {
      if (entry.type === 'Ingresos') {
        tr += entry.amount;
      } else if (entry.type === 'Gastos') {
        if (entry.split === 'Compartido') {
          ts += entry.amount;
        } else {
          ti += entry.amount;
          inv[entry.split] = (inv[entry.split] || 0) + entry.amount;
        }
      } else if (entry.type === 'Transferencia') {
        intTrans[entry.paidBy] = (intTrans[entry.paidBy] || 0) + entry.amount;
        intTrans[entry.split] = (intTrans[entry.split] || 0) - entry.amount;
      }
    });

    return { totalRent: tr, totalShared: ts, totalIndividual: ti, individualDeductions: inv, internalTransfers: intTrans };
  }, [entries]);

  const netBalance = totalRent - totalShared;

  const handleSync = () => {
    Alert.alert(t('areYouSure'), t('syncWarning'), [
      { text: t('cancel'), style: 'cancel' },
      { 
        text: t('syncToSheets'), 
        style: 'default', 
        onPress: async () => {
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
            const activeStakeholders = participants.filter(p => p.isStakeholder === 1);

            const dashboardMetrics = {
              totalIncome: totalRent,
              totalSharedOutcome: totalShared,
              totalIndividualOutcome: totalIndividual,
              netBalance: netBalance,
              breakdown: activeStakeholders.map(p => {
                const baseShare = netBalance * (p.share / 100);
                const indiv = individualDeductions[p.name] || 0;
                const intAdj = internalTransfers[p.name] || 0;
                const finalCut = baseShare - indiv - intAdj;

                return {
                  name: p.name,
                  sharePercentage: p.share,
                  baseShare: baseShare,
                  individualDeductions: indiv,
                  internalAdjustments: intAdj,
                  finalCut: finalCut
                };
              })
            };

            const response = await fetch(GAS_URL, {
              method: 'POST',
              headers: {
                'Content-Type': 'text/plain', // GAS handles text/plain better without preflight CORS issues
              },
              body: JSON.stringify({
                language: language,
                entries: pending,
                participants: activeStakeholders,
                metrics: dashboardMetrics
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
              // await markAsSynced(ids);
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
        }
      }
    ]);
  };



  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.pageTitle}>{t('summary')}</Text>
          <TouchableOpacity style={styles.syncButton} onPress={handleSync} disabled={isSyncing}>
            <Text style={styles.syncButtonText}>{isSyncing ? t('syncing') : t('syncToSheets')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>{t('monthlySummary')}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>{t('totalRent')}</Text>
            <Text style={styles.valIncome}>+${totalRent}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>{t('totalShared')}</Text>
            <Text style={styles.valOutcome}>-${totalShared}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <Text style={styles.labelNet}>{t('netBalance')}</Text>
            <Text style={[styles.valNet, { color: netBalance >= 0 ? '#10B981' : '#EF4444' }]}>
              ${netBalance}
            </Text>
          </View>
        </View>

        <View style={styles.breakdownCard}>
          <Text style={styles.summaryTitle}>{t('distribution')}</Text>
          {participants.length === 0 ? (
            <Text style={styles.emptyText}>{t('noDataYet')}</Text>
          ) : (
            participants.filter(p => p.isStakeholder === 1).map(p => {
              const baseShare = netBalance * (p.share / 100);
              const indiv = individualDeductions[p.name] || 0;
              const intAdj = internalTransfers[p.name] || 0;
              const finalCut = baseShare - indiv - intAdj;

              return (
                <View key={p.id} style={styles.personBlock}>
                  <View style={styles.personHeader}>
                    <Text style={styles.personName}>{p.name} ({p.share}%)</Text>
                    <Text style={styles.personBase}>${baseShare}</Text>
                  </View>
                  {indiv > 0 && (
                    <View style={styles.personSubRow}>
                      <Text style={styles.personSubLabel}>- {t('indiv')}:</Text>
                      <Text style={styles.personSubVal}>${indiv}</Text>
                    </View>
                  )}
                  {intAdj !== 0 && (
                    entries
                      .filter(e => e.type === 'Transferencia' && (e.paidBy === p.name || e.split === p.name))
                      .map(item => {
                        const amountForPerson = item.paidBy === p.name ? item.amount : -item.amount;
                        return (
                          <View key={item.id} style={styles.personSubRow}>
                            <Text style={[styles.personSubLabel, { color: amountForPerson > 0 ? '#EF4444' : '#10B981' }]}>
                              {amountForPerson > 0 ? '-' : '+'} {item.description}:
                            </Text>
                            <Text style={[styles.personSubVal, { color: amountForPerson > 0 ? '#EF4444' : '#10B981' }]}>
                              ${Math.abs(amountForPerson)}
                            </Text>
                          </View>
                        );
                      })
                  )}
                  <View style={styles.personSubRow}>
                    <Text style={styles.personFinalLabel}>{t('finalPayment')}:</Text>
                    <Text style={[styles.personFinalVal, { color: finalCut >= 0 ? '#10B981' : '#EF4444' }]}>
                      ${finalCut}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollContent: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  syncButton: { backgroundColor: '#10B981', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, marginTop: 4 },
  syncButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  summaryCard: {
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    elevation: 8,
  },
  summaryHeader: {
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#94A3B8',
  },
  labelNet: {
    fontSize: 16,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  valIncome: {
    fontSize: 16,
    fontWeight: '700',
    color: '#10B981',
  },
  valOutcome: {
    fontSize: 16,
    fontWeight: '700',
    color: '#EF4444',
  },
  valOutcomeDim: {
    fontSize: 16,
    fontWeight: '600',
    color: '#F59E0B',
  },
  valNet: {
    fontSize: 22,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 16,
  },
  breakdownCard: {
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 24,
    elevation: 8,
  },
  personBlock: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  personHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  personName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#94A3B8',
  },
  personBase: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  personSubRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 2,
    alignItems: 'center',
    gap: 8,
  },
  personSubLabel: {
    fontSize: 13,
    color: '#F59E0B',
  },
  personSubVal: {
    fontSize: 13,
    color: '#F59E0B',
    fontWeight: '600',
  },
  personFinalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  personFinalVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyText: {
    textAlign: 'center',
    color: '#94A3B8',
    marginTop: 16,
    fontSize: 14,
  }
});
