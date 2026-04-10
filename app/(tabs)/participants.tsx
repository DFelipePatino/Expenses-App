import { addParticipant, getParticipants, initDb, Participant, removeParticipant } from '@/src/services/db';
import { useLanguage } from '@/src/services/LanguageContext';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, SafeAreaView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function ParticipantsScreen() {
  const { t } = useLanguage();
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [name, setName] = useState('');
  const [share, setShare] = useState('');
  const [isStakeholder, setIsStakeholder] = useState(true);

  const loadData = async () => {
    await initDb();
    const data = await getParticipants();
    setParticipants(data);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleAdd = async () => {
    if (!name.trim()) {
      Alert.alert(t('error'), 'Please enter a name');
      return;
    }
    let numericShare = 0;
    if (isStakeholder) {
      numericShare = parseFloat(share.replace(',', '.'));
      if (isNaN(numericShare)) {
        Alert.alert(t('error'), 'Share must be a valid number');
        return;
      }
    }

    try {
      await addParticipant(name.trim(), numericShare, isStakeholder ? 1 : 0);
      setName('');
      setShare('');
      setIsStakeholder(true);
      loadData();
    } catch (e) {
      console.error(e);
      Alert.alert(t('error'), 'Failed to add participant');
    }
  };

  const handleRemove = async (id: number) => {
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
              await removeParticipant(id);
              loadData();
            } catch (e) {
              console.error(e);
              Alert.alert(t('error'), 'Failed to remove participant');
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Text style={styles.pageTitle}>{t('participantManagement')}</Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.sectionTitle}>{t('addParticipant')}</Text>
          <View style={styles.formGroup}>
            <TextInput
              style={[styles.input, { flex: 2, marginRight: 8 }]}
              placeholder={t('name')}
              placeholderTextColor="#64748B"
              value={name}
              onChangeText={setName}
            />
            {isStakeholder && (
              <TextInput
                style={[styles.input, { flex: 1, marginRight: 8 }]}
                placeholder={t('sharePercentage')}
                placeholderTextColor="#64748B"
                keyboardType="decimal-pad"
                value={share}
                onChangeText={setShare}
              />
            )}
            <TouchableOpacity style={styles.addButton} onPress={handleAdd}>
              <Text style={styles.addButtonText}>{t('add')}</Text>
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
            <Switch
              value={isStakeholder}
              onValueChange={setIsStakeholder}
              trackColor={{ false: '#334155', true: '#3B82F6' }}
            />
            <Text style={{ color: '#F8FAFC', marginLeft: 8, fontSize: 14 }}>{t('isStakeholder')}</Text>
          </View>
        </View>

        <View style={styles.listContainer}>
          <FlatList
            data={participants}
            keyExtractor={item => String(item.id)}
            renderItem={({ item }) => (
              <View style={styles.participantCard}>
                <View style={styles.participantInfo}>
                  <View>
                    <Text style={styles.participantName}>{item.name}</Text>
                    <Text style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>
                      {item.isStakeholder === 1 ? t('stakeholder') : t('loggedPayer')}
                    </Text>
                  </View>
                  {item.isStakeholder === 1 && (
                    <Text style={styles.participantShare}>{item.share}%</Text>
                  )}
                </View>
                <TouchableOpacity onPress={() => handleRemove(item.id)} style={styles.removeButton}>
                  <Text style={styles.removeButtonText}>{t('remove')}</Text>
                </TouchableOpacity>
              </View>
            )}
            ListEmptyComponent={<Text style={styles.emptyText}>{t('noDataYet')}</Text>}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  header: { padding: 24, paddingTop: 60 },
  pageTitle: { fontSize: 28, fontWeight: '800', color: '#F8FAFC' },
  formContainer: { paddingHorizontal: 24, marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#F8FAFC', marginBottom: 12 },
  formGroup: { flexDirection: 'row', alignItems: 'center' },
  input: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#F8FAFC',
  },
  addButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '800' },
  listContainer: { flex: 1, paddingHorizontal: 24 },
  participantCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },
  participantInfo: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  participantName: { fontSize: 18, fontWeight: '700', color: '#F8FAFC' },
  participantShare: { fontSize: 16, fontWeight: '600', color: '#10B981', marginTop: 4 },
  removeButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  removeButtonText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyText: { textAlign: 'center', color: '#94A3B8', marginTop: 24, fontSize: 16 }
});
