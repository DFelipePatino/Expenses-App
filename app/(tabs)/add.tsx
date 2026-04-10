import { addEntry, getParticipants, initDb, Participant } from '@/src/services/db';
import { useLanguage } from '@/src/services/LanguageContext';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const PREDEFINED_CATEGORIES1 = ['Renta'];
const PREDEFINED_CATEGORIES2 = ['Transferencia'];
const PREDEFINED_CATEGORIES3 = ['Luz', 'Agua', 'Gas', 'Limpieza', 'Mantenimiento', 'Otros'];

export default function AddTransactionScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(PREDEFINED_CATEGORIES1[0]);
  const [type, setType] = useState('Gastos');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [dateObj, setDateObj] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [paidBy, setPaidBy] = useState('');

  // Assignment Type: Shared vs Individual
  const [assignmentType, setAssignmentType] = useState<'Compartido' | 'Individual'>('Compartido');
  const [selectedIndividual, setSelectedIndividual] = useState<string>('');

  const [participants, setParticipants] = useState<Participant[]>([]);

  useFocusEffect(
    useCallback(() => {
      const loadParts = async () => {
        await initDb();
        const parts = await getParticipants();
        setParticipants(parts);
        if (parts.length > 0) {
          setSelectedIndividual(parts[0].name);
        }
      };
      loadParts();
    }, [])
  );

  React.useEffect(() => {
    if (category === 'Renta') {
      setType('Ingresos');
    } else if (category !== 'Transferencia' && category !== 'Renta') {
      setType('Gastos');
    }
  }, [category]);


  const handleSave = async () => {
    if (!amount || !paidBy || !category) {
      Alert.alert(t('error'), 'Please fill all required fields.');
      return;
    }

    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (isNaN(numericAmount)) {
      Alert.alert(t('error'), 'Amount must be a valid number.');
      return;
    }

    if (assignmentType === 'Individual' && !selectedIndividual) {
      Alert.alert(t('error'), 'Please select an individual to assign this expense.');
      return;
    }

    let finalType = type;
    let finalSplit = assignmentType === 'Compartido' ? 'Compartido' : selectedIndividual;
    let finalCategory = category;

    if (category === 'Transferencia') {
      finalType = 'Transferencia';
      finalSplit = selectedIndividual;
      finalCategory = 'Transferencia_Interna';
      if (!selectedIndividual || !paidBy) {
        Alert.alert(t('error'), 'Please select both Payer and Receiver.');
        return;
      }
      if (selectedIndividual === paidBy) {
        Alert.alert(t('error'), 'Payer and Receiver cannot be the same person.');
        return;
      }
    }

    try {
      await addEntry({
        date,
        type: finalType,
        category: finalCategory,
        description: description || 'Transferencia',
        amount: numericAmount,
        paidBy,
        split: finalSplit,
      });

      setDescription('');
      setAmount('');
      setPaidBy('');
      setAssignmentType('Compartido');
      router.replace('/');
    } catch (e) {
      Alert.alert(t('error'), 'Failed to save transaction locally');
      console.error(e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.pageTitle}>{t('newExpenseForm')}</Text>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('type')}</Text>
            <View style={styles.typeToggle}>
              {category === 'Transferencia' ? (
                <TouchableOpacity
                  style={[styles.typeButton, styles.typeButtonActiveTransfer]}
                >
                  <Text style={[styles.typeButtonText, styles.typeButtonTextActive]}>{t('transfer')}</Text>
                </TouchableOpacity>
              ) : category === 'Renta' ? (
                <TouchableOpacity
                  style={[styles.typeButton, type === 'Ingresos' && styles.typeButtonActiveIncome]}
                  onPress={() => setType('Ingresos')}
                >
                  <Text style={[styles.typeButtonText, type === 'Ingresos' && styles.typeButtonTextActive]}>{t('income')}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.typeButton, type === 'Gastos' && styles.typeButtonActiveOutcome]}
                  onPress={() => setType('Gastos')}
                >
                  <Text style={[styles.typeButtonText, type === 'Gastos' && styles.typeButtonTextActive]}>{t('outcome')}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>



          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('selectCategory')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagsContainer}>
              {PREDEFINED_CATEGORIES1.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.tag, category === cat && styles.tagActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.tagText, category === cat && styles.tagTextActive]}>{t(cat)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagsContainer}>
              {PREDEFINED_CATEGORIES3.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.tag, category === cat && styles.tagActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.tagText, category === cat && styles.tagTextActive]}>{t(cat)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagsContainer}>
              {PREDEFINED_CATEGORIES2.map(cat => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.tag, category === cat && styles.tagActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text style={[styles.tagText, category === cat && styles.tagTextActive]}>{t(cat)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('amount')}</Text>
            <View style={styles.amountInputWrapper}>
              <Text style={styles.currencySymbol}>$</Text>
              <TextInput
                style={styles.inputLarge}
                placeholder="0.00"
                placeholderTextColor="#64748B"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>{t('description')}</Text>
            <TextInput
              style={styles.input}
              placeholder="..."
              placeholderTextColor="#64748B"
              value={description}
              onChangeText={setDescription}
            />
          </View>

          {category === 'Transferencia' ? (
            <View style={styles.formGroup}>
              <Text style={styles.label}>{t('payer')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagsContainer}>
                {participants.map(p => (
                  <TouchableOpacity
                    key={`payer-${p.id}`}
                    style={[styles.tag, paidBy === p.name && styles.tagActiveLight]}
                    onPress={() => setPaidBy(p.name)}
                  >
                    <Text style={[styles.tagText, paidBy === p.name && styles.tagTextActive]}>{p.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          ) : (
            <View style={styles.formRow}>
              <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.label}>{t('paidBy')}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagsContainer}>
                  {participants.map(p => (
                    <TouchableOpacity
                      key={`payer-${p.id}`}
                      style={[styles.tag, paidBy === p.name && styles.tagActiveLight]}
                      onPress={() => setPaidBy(p.name)}
                    >
                      <Text style={[styles.tagText, paidBy === p.name && styles.tagTextActive]}>{p.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.label}>{t('date')}</Text>
                <TouchableOpacity
                  style={[styles.input, { justifyContent: 'center' }]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={{ color: '#F8FAFC', fontSize: 16 }}>{date}</Text>
                </TouchableOpacity>
                {showDatePicker && (
                  <DateTimePicker
                    value={dateObj}
                    mode="date"
                    display="default"
                    onChange={(event, selectedDate) => {
                      if (Platform.OS === 'android') {
                        setShowDatePicker(false);
                      }
                      if (selectedDate) {
                        setDateObj(selectedDate);
                        setDate(selectedDate.toISOString().split('T')[0]);
                      }
                    }}
                  />
                )}
              </View>
            </View>
          )}

          {category === 'Transferencia' && (
            <View style={styles.formGroup}>
              <Text style={styles.label}>{t('receiver')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagsContainer}>
                {participants.map(p => (
                  <TouchableOpacity
                    key={`recv-${p.id}`}
                    style={[styles.tag, selectedIndividual === p.name && styles.tagActiveLight]}
                    onPress={() => setSelectedIndividual(p.name)}
                  >
                    <Text style={[styles.tagText, selectedIndividual === p.name && styles.tagTextActive]}>{p.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {type === 'Gastos' && category !== 'Transferencia' && (
            <View style={styles.formGroup}>
              <Text style={styles.label}>{t('splitLogic')}</Text>
              <View style={styles.typeToggle}>
                <TouchableOpacity
                  style={[styles.typeButton, assignmentType === 'Compartido' && styles.typeButtonActiveNeutral]}
                  onPress={() => setAssignmentType('Compartido')}
                >
                  <Text style={[styles.typeButtonText, assignmentType === 'Compartido' && styles.typeButtonTextActive]}>{t('shared')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeButton, assignmentType === 'Individual' && styles.typeButtonActiveNeutral]}
                  onPress={() => setAssignmentType('Individual')}
                >
                  <Text style={[styles.typeButtonText, assignmentType === 'Individual' && styles.typeButtonTextActive]}>{t('individual')}</Text>
                </TouchableOpacity>
              </View>

              {assignmentType === 'Individual' && (
                <View style={{ marginTop: 12 }}>
                  {participants.length === 0 ? (
                    <Text style={{ color: '#EF4444', fontSize: 13 }}>No participants available. Add them in People tab.</Text>
                  ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tagsContainer}>
                      {participants.map(p => (
                        <TouchableOpacity
                          key={p.id}
                          style={[styles.tag, selectedIndividual === p.name && styles.tagActiveLight]}
                          onPress={() => setSelectedIndividual(p.name)}
                        >
                          <Text style={[styles.tagText, selectedIndividual === p.name && styles.tagTextActive]}>{p.name}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  )}
                </View>
              )}
            </View>
          )}

          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveButtonText}>{t('save')}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  scrollContent: { padding: 24, paddingTop: 60, paddingBottom: 100 },
  pageTitle: { fontSize: 28, fontWeight: '800', color: '#F8FAFC', marginBottom: 32 },
  formGroup: { marginBottom: 24 },
  formRow: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: 13, fontWeight: '700', color: '#94A3B8', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#F8FAFC',
    fontWeight: '500',
  },
  amountInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 16,
    paddingHorizontal: 20,
  },
  currencySymbol: { fontSize: 32, fontWeight: '800', color: '#F8FAFC', marginRight: 8 },
  inputLarge: { flex: 1, fontSize: 36, fontWeight: '800', color: '#F8FAFC', paddingVertical: 20 },
  typeToggle: { flexDirection: 'row', backgroundColor: '#1E293B', borderRadius: 12, padding: 4 },
  typeButton: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  typeButtonActiveOutcome: { backgroundColor: '#EF4444' },
  typeButtonActiveIncome: { backgroundColor: '#10B981' },
  typeButtonActiveTransfer: { backgroundColor: '#3B82F6' },
  typeButtonActiveNeutral: { backgroundColor: '#334155' },
  typeButtonText: { fontSize: 16, fontWeight: '600', color: '#94A3B8' },
  typeButtonTextActive: { color: '#F8FAFC', fontWeight: '800' },
  saveButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 16,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  },
  saveButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  tagsContainer: { flexDirection: 'row', gap: 8, marginBottom: 8, marginTop: 8 },
  tag: { backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#334155', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  tagActive: { backgroundColor: '#3B82F6', borderColor: '#3B82F6' },
  tagActiveLight: { backgroundColor: '#6366F1', borderColor: '#6366F1' },
  tagText: { color: '#94A3B8', fontSize: 14, fontWeight: '600' },
  tagTextActive: { color: '#FFFFFF' }
});
