import { IconSymbol } from '@/components/ui/icon-symbol';
import { Entry, Participant, getEntries, getParticipants, getPendingEntries, initDb } from '@/src/services/db';
import { useLanguage } from '@/src/services/LanguageContext';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Modal, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const GAS_URL = 'https://script.google.com/macros/s/AKfycbwVxe1kAV5LtmNjq5HITXevjxgmRkLHyjcsEi1hDfNdqxpHg6NbiFbY-taNgpjwl2d5AA/exec';

export default function SummaryScreen() {
  const { t, language } = useLanguage();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');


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

  const handleAuthSubmit = () => {
    const expectedUsername = process.env.EXPO_PUBLIC_SYNC_USERNAME;
    const expectedPassword = process.env.EXPO_PUBLIC_SYNC_PASSWORD;

    if (!expectedUsername || !expectedPassword) {
      Alert.alert(t('error'), 'Environment credentials are not configured properly.');
      return;
    }

    if (usernameInput === expectedUsername && passwordInput === expectedPassword) {
      setAuthModalVisible(false);
      setUsernameInput('');
      setPasswordInput('');
      handleSync();
    } else {
      Alert.alert(t('error'), 'Invalid username or password');
    }
  };



  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.pageTitle}>{t('summary')}</Text>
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
      <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
        <TouchableOpacity style={[styles.syncButton, { marginTop: 0, marginBottom: 0 }]} onPress={() => setAuthModalVisible(true)} disabled={isSyncing}>
          <Text style={styles.syncButtonText}>{isSyncing ? t('syncing') : t('syncToSheets')}</Text>
          <IconSymbol name="tablecells.fill" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <Modal
        visible={authModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setAuthModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Authentication Required</Text>
            <Text style={styles.modalSubtitle}>Please enter credentials to sync data</Text>

            <TextInput
              style={styles.input}
              placeholder="Username"
              placeholderTextColor="#94A3B8"
              value={usernameInput}
              onChangeText={setUsernameInput}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#94A3B8"
              value={passwordInput}
              onChangeText={setPasswordInput}
              secureTextEntry
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setAuthModalVisible(false);
                  setUsernameInput('');
                  setPasswordInput('');
                }}
              >
                <Text style={styles.cancelButtonText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={handleAuthSubmit}
              >
                <Text style={styles.submitButtonText}>Submit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  syncButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#10B981', padding: 16, borderRadius: 12, marginTop: 16, marginBottom: 24, gap: 8 },
  syncButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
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
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    padding: 12,
    color: '#F8FAFC',
    fontSize: 16,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#334155',
  },
  submitButton: {
    backgroundColor: '#10B981',
  },
  cancelButtonText: {
    color: '#94A3B8',
    fontWeight: '600',
    fontSize: 16,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  }
});
