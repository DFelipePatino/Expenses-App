import { StyleSheet, View, Text, SafeAreaView, ScrollView, TouchableOpacity, Share } from 'react-native';
import { getEntries, getParticipants, Entry, Participant, initDb } from '@/src/services/db';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useState, useCallback, useMemo } from 'react';
import { useFocusEffect } from 'expo-router';
import { useLanguage } from '@/src/services/LanguageContext';

export default function SummaryScreen() {
  const { t } = useLanguage();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        await initDb();
        const data = await getEntries();
        const parts = await getParticipants();
        setEntries(data);
        setParticipants(parts);
      };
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

  const handleExport = async () => {
    let reportTxt = `--- ${t('monthlySummary')} ---\n`;
    reportTxt += `${t('totalRent')}: $${totalRent.toFixed(2)}\n`;
    reportTxt += `${t('totalShared')}: $${totalShared.toFixed(2)}\n`;
    reportTxt += `${t('netBalance')}: $${netBalance.toFixed(2)}\n\n`;
    
    reportTxt += `--- ${t('distribution')} ---\n`;
    
    participants.forEach(p => {
       const baseShare = netBalance * (p.share / 100);
       const indiv = individualDeductions[p.name] || 0;
       const intAdj = internalTransfers[p.name] || 0;
       const finalCut = baseShare - indiv - intAdj;
       
       let mathStr = `${t('finalPayment')} ${p.name.toUpperCase()}: $${baseShare.toFixed(2)} (Base)`;
       if (indiv > 0) mathStr += ` - $${indiv.toFixed(2)} (${t('indiv')})`;
       if (intAdj !== 0) mathStr += ` ${intAdj > 0 ? '-' : '+'} $${Math.abs(intAdj).toFixed(2)} (${t('internalAdj')})`;
       mathStr += ` = $${finalCut.toFixed(2)}`;

       reportTxt += `${mathStr}\n`;
    });

    try {
      await Share.share({
        message: reportTxt,
        title: t('summary')
      });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.pageTitle}>{t('summary')}</Text>
          <TouchableOpacity style={styles.exportButton} onPress={handleExport}>
            <IconSymbol name="square.and.arrow.up.fill" size={16} color="#FFFFFF" />
            <Text style={styles.exportButtonText}>{t('generateReport')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>{t('monthlySummary')}</Text>
          </View>
          
          <View style={styles.row}>
            <Text style={styles.label}>{t('totalRent')}</Text>
            <Text style={styles.valIncome}>+${totalRent.toFixed(2)}</Text>
          </View>
          
          <View style={styles.row}>
            <Text style={styles.label}>{t('totalShared')}</Text>
            <Text style={styles.valOutcome}>-${totalShared.toFixed(2)}</Text>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.row}>
            <Text style={styles.labelNet}>{t('netBalance')}</Text>
            <Text style={[styles.valNet, { color: netBalance >= 0 ? '#10B981' : '#EF4444' }]}>
              ${netBalance.toFixed(2)}
            </Text>
          </View>
        </View>

        <View style={styles.breakdownCard}>
          <Text style={styles.summaryTitle}>{t('distribution')}</Text>
          {participants.length === 0 ? (
            <Text style={styles.emptyText}>{t('noDataYet')}</Text>
          ) : (
            participants.map(p => {
              const baseShare = netBalance * (p.share / 100);
              const indiv = individualDeductions[p.name] || 0;
              const intAdj = internalTransfers[p.name] || 0;
              const finalCut = baseShare - indiv - intAdj;

              return (
                <View key={p.id} style={styles.personBlock}>
                  <View style={styles.personHeader}>
                    <Text style={styles.personName}>{p.name} ({p.share}%)</Text>
                    <Text style={styles.personBase}>${baseShare.toFixed(2)}</Text>
                  </View>
                  {indiv > 0 && (
                    <View style={styles.personSubRow}>
                      <Text style={styles.personSubLabel}>- {t('indiv')}:</Text>
                      <Text style={styles.personSubVal}>${indiv.toFixed(2)}</Text>
                    </View>
                  )}
                  {intAdj !== 0 && (
                    <View style={styles.personSubRow}>
                       <Text style={[styles.personSubLabel, { color: intAdj > 0 ? '#EF4444' : '#10B981' }]}>
                         {intAdj > 0 ? '-' : '+'} {t('internalAdj')}:
                       </Text>
                       <Text style={[styles.personSubVal, { color: intAdj > 0 ? '#EF4444' : '#10B981' }]}>
                         ${Math.abs(intAdj).toFixed(2)}
                       </Text>
                    </View>
                  )}
                  <View style={styles.personSubRow}>
                    <Text style={styles.personFinalLabel}>{t('finalPayment')}:</Text>
                    <Text style={[styles.personFinalVal, { color: finalCut >= 0 ? '#10B981' : '#EF4444' }]}>
                      ${finalCut.toFixed(2)}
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
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
  },
  exportButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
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
